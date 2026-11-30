// 記録用紙の写真：通気管・注入管・戻り管・吸引管などを撮ると、黒板を入れてスマホの中（IndexedDB）にためる。
// 撮った所にはチェックが付き、「写真綴り」で A4 の PDF にまとめる。写真は外に送らない。
window.ANM_PHOTO = (function(){
  // 作業項目（いつもの写真の分け方）。2つ目は台帳の口径の欄：空なら最初から「この現場になし」
  var KINDS = [["気相部検査", null], ["液相部検査", null], ["吸引管検査", "d_suc"], ["戻り管検査", "d_ret"], ["点検済証", null], ["その他", null]];
  var DB = null;
  function db(){
    if(DB) return DB;
    DB = new Promise(function(res, rej){ var q = indexedDB.open("anm-photo", 1); q.onupgradeneeded = function(){ var s = q.result.createObjectStore("p", { keyPath: "id" }); s.createIndex("site", "site"); }; q.onsuccess = function(){ res(q.result); }; q.onerror = function(){ rej(q.error); }; });
    return DB;
  }
  function tx(mode){ return db().then(function(d){ return d.transaction("p", mode).objectStore("p"); }); }
  function all(siteId){ return tx("readonly").then(function(s){ return new Promise(function(res){ var out = [], q = s.index("site").openCursor(IDBKeyRange.only(siteId)); q.onsuccess = function(){ var c = q.result; if(c){ out.push(c.value); c.continue(); } else res(out.sort(function(a, b){ return a.at - b.at; })); }; q.onerror = function(){ res([]); }; }); }); }
  function putP(o){ return tx("readwrite").then(function(s){ return new Promise(function(res, rej){ var q = s.put(o); q.onsuccess = function(){ res(o); }; q.onerror = function(){ rej(q.error); }; }); }); }
  function del(id){ return tx("readwrite").then(function(s){ return new Promise(function(res){ var q = s.delete(id); q.onsuccess = q.onerror = function(){ res(); }; }); }); }
  var cache = {}; // siteId → 写真の一覧（中身なし）
  var NA = function(siteId){ try{ return JSON.parse(localStorage.getItem("anm-photo-na|" + siteId) || "{}"); }catch(e){ return {}; } };
  var empty = function(v){ v = String(v == null ? "" : v).trim(); return !v || /^[-－―ー]+$/.test(v); };
  function isNA(site, k){ var o = NA(site.id); if(o[k[0]] !== undefined) return !!o[k[0]]; return !!(k[1] && empty(site[k[1]])); }
  var setNA = function(siteId, o){ try{ localStorage.setItem("anm-photo-na|" + siteId, JSON.stringify(o)); }catch(e){} };
  function load(siteId){ return all(siteId).then(function(L){ cache[siteId] = L.map(function(p){ return { id: p.id, kind: p.kind, at: p.at }; }); return cache[siteId]; }).catch(function(){ cache[siteId] = []; return []; }); }

  // 黒板を描いた写真を作る
  function wrap(g, text, maxW){ var out = [], line = ""; Array.from(String(text)).forEach(function(ch){ if(g.measureText(line + ch).width > maxW && line){ out.push(line); line = ch; } else line += ch; }); if(line) out.push(line); return out; }
  function board(img, info){
    var max = 1600, sc = Math.min(1, max / Math.max(img.width, img.height));
    var W = Math.round(img.width * sc), H = Math.round(img.height * sc);
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    g.drawImage(img, 0, 0, W, H);
    var bw = Math.max(Math.round(W * 0.29), Math.min(W - 16, 300)), fs = Math.round(bw / 13), lh = Math.round(fs * 1.7), pad = Math.round(fs * 0.4);
    var F = function(sz, b){ return (b ? "bold " : "") + sz + "px 'Hiragino Sans','Yu Gothic','Meiryo',sans-serif"; };
    g.font = F(fs, true);
    var labW = Math.round(fs * 3.3), valW = bw - labW - pad * 3;
    var rows = [["工事名", "地下タンク漏洩検査"], ["現場名", info.site], ["作業項目", info.kind + (info.size ? "（" + info.size + "）" : "")]];
    var lines = rows.map(function(r){ return wrap(g, r[1], valW); });
    var memoH = Math.round(lh * 1.6), footH = Math.round(fs * 1.3);
    var bh = lines.reduce(function(a, l){ return a + Math.max(1, l.length) * lh; }, 0) + memoH + footH;
    var x = W - bw - 2, y = H - bh - 2;
    g.fillStyle = "#0B5E3A"; g.fillRect(x, y, bw, bh);
    g.strokeStyle = "#FFFFFF"; g.lineWidth = Math.max(1.5, fs / 12); g.strokeRect(x + 2, y + 2, bw - 4, bh - 4);
    var cy = y; g.textBaseline = "middle"; g.fillStyle = "#FFFFFF";
    rows.forEach(function(r, i){
      var n = Math.max(1, lines[i].length), rh = n * lh;
      g.beginPath(); g.moveTo(x + 2, cy + rh); g.lineTo(x + bw - 2, cy + rh); g.moveTo(x + labW + pad, cy); g.lineTo(x + labW + pad, cy + rh); g.stroke();
      g.font = F(i === 2 ? Math.round(fs * 0.82) : fs, true); g.fillText(r[0], x + pad, cy + rh / 2);
      g.font = F(fs, true); lines[i].forEach(function(l, k){ g.fillText(l, x + labW + pad * 2, cy + k * lh + lh / 2); });
      cy += rh;
    });
    cy += memoH;
    g.font = F(Math.round(fs * 0.6), false);
    g.textAlign = "left"; g.fillText("全日計株式会社" + (info.who ? "　" + info.who : ""), x + pad, cy + footH / 2);
    g.textAlign = "right"; g.fillText(info.date, x + bw - pad, cy + footH / 2); g.textAlign = "left";
    return c;
  }
  function loadImg(file){ return new Promise(function(res, rej){ var u = URL.createObjectURL(file), im = new Image(); im.onload = function(){ res(im); setTimeout(function(){ URL.revokeObjectURL(u); }, 1000); }; im.onerror = rej; im.src = u; }); }
  function toBlob(c, q){ return new Promise(function(res){ c.toBlob(res, "image/jpeg", q || 0.85); }); }
  async function addPhoto(siteId, kind, file, info){
    var img = await loadImg(file), c = board(img, Object.assign({ kind: kind }, info));
    var t = document.createElement("canvas"), ts = 240 / Math.max(c.width, c.height); t.width = Math.round(c.width * ts); t.height = Math.round(c.height * ts); t.getContext("2d").drawImage(c, 0, 0, t.width, t.height);
    var o = { id: siteId + "|" + kind + "|" + Date.now(), site: siteId, kind: kind, at: Date.now(), blob: await toBlob(c), thumb: t.toDataURL("image/jpeg", 0.7), w: c.width, h: c.height };
    await putP(o); await load(siteId); return o;
  }
  // 記録用紙の欄
  function html(site){
    var L = cache[site.id] || [];
    var cnt = function(k){ return L.filter(function(p){ return p.kind === k; }).length; };
    var left = KINDS.filter(function(k){ return k[0] !== "その他" && !cnt(k[0]) && !isNA(site, k); }).map(function(k){ return k[0]; });
    return '<div class="ph"><div class="ph-hd"><b>写真</b><span class="ph-left">' + (left.length ? "まだ：" + left.join("・") : "そろいました") + '</span></div>' +
      '<div class="ph-grid">' + KINDS.map(function(k){
        var n = cnt(k[0]), off = k[0] !== "その他" && isNA(site, k), size = k[1] && !empty(site[k[1]]) ? site[k[1]] : "";
        return '<div class="ph-item' + (n ? " ok" : "") + (off ? " na" : "") + '"><label class="ph-btn"><input type="file" accept="image/*" capture="environment" data-ph="' + k[0] + '" hidden>' +
          '<span class="ph-ic" aria-hidden="true">' + (n ? "✓" : "📷") + '</span><span class="ph-nm">' + k[0] + '</span><span class="ph-n">' + (n ? n + "枚" : off ? "なし" : (size ? size : "")) + '</span></label>' +
          (k[0] !== "その他" && !n ? '<button type="button" class="ph-na" data-phna="' + k[0] + '" aria-pressed="' + !!off + '">' + (off ? "ある" : "この現場になし") + '</button>' : '') + '</div>';
      }).join("") + '</div>' +
      (L.length ? '<div class="ph-thumbs">' + L.map(function(p){ return '<figure class="ph-th"><img data-phid="' + p.id + '" alt="' + p.kind + 'の写真"><figcaption>' + p.kind + '<button type="button" data-phdel="' + p.id + '" aria-label="' + p.kind + 'の写真を消す">×</button></figcaption></figure>'; }).join("") + '</div>' : '') +
      '<div class="ph-acts"><button type="button" data-phalbum="1"' + (L.length ? "" : " disabled") + '>写真綴りを作る（PDF）</button></div></div>';
  }
  function fillThumbs(root, siteId){ all(siteId).then(function(L){ L.forEach(function(p){ var im = root.querySelector('img[data-phid="' + CSS.escape(p.id) + '"]'); if(im) im.src = p.thumb; }); }); }
  function missing(site){ var L = cache[site.id] || []; return KINDS.filter(function(k){ return k[0] !== "その他" && !isNA(site, k) && !L.some(function(p){ return p.kind === k[0]; }); }).map(function(k){ return k[0]; }); }
  function toggleNA(site, kind){ var o = NA(site.id), k = KINDS.filter(function(x){ return x[0] === kind; })[0]; o[kind] = !isNA(site, k); setNA(site.id, o); }
  // 写真綴り：A4 に2枚ずつ。文字は画像に描くので、書体の心配がない
  async function album(site, info){
    var L = await all(site.id); if(!L.length) return null;
    var order = KINDS.map(function(k){ return k[0]; });
    L.sort(function(a, b){ return (order.indexOf(a.kind) - order.indexOf(b.kind)) || (a.at - b.at); });
    var PW = 1240, PH = 1754, M = 80, pages = [];
    for(var i = 0; i < L.length; i += 2){
      var c = document.createElement("canvas"); c.width = PW; c.height = PH; var g = c.getContext("2d");
      g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, PW, PH); g.fillStyle = "#1C2326"; g.textBaseline = "top";
      g.font = "bold 34px 'Hiragino Sans','Yu Gothic','Meiryo',sans-serif"; g.fillText("写真綴り　" + site.site + (site.fac ? " " + site.fac : ""), M, 50);
      g.font = "24px 'Hiragino Sans','Yu Gothic','Meiryo',sans-serif"; g.fillText("地下タンク等 漏洩検査　" + info.date + "　全日計株式会社", M, 98);
      g.fillRect(M, 140, PW - M * 2, 3);
      var slotH = (PH - 200 - 90) / 2;
      for(var k = 0; k < 2 && i + k < L.length; k++){
        var p = L[i + k], y0 = 170 + k * slotH, im = await loadImg(p.blob);
        var bw = PW - M * 2, bh = slotH - 70, sc = Math.min(bw / im.width, bh / im.height), w = im.width * sc, h = im.height * sc;
        g.drawImage(im, M + (bw - w) / 2, y0, w, h);
        g.strokeStyle = "#B4BCC0"; g.lineWidth = 2; g.strokeRect(M + (bw - w) / 2, y0, w, h);
        g.fillStyle = "#1C2326"; g.font = "bold 28px 'Hiragino Sans','Yu Gothic','Meiryo',sans-serif"; g.fillText((i + k + 1) + "．" + p.kind, M, y0 + h + 14);
      }
      g.font = "22px sans-serif"; g.fillStyle = "#475055"; g.fillText((pages.length + 1) + " / " + Math.ceil(L.length / 2), PW - M - 60, PH - 60);
      pages.push(c);
    }
    var pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    pages.forEach(function(c, n){ if(n) pdf.addPage(); pdf.addImage(c.toDataURL("image/jpeg", 0.82), "JPEG", 0, 0, 210, 297); });
    return pdf.output("blob");
  }
  async function share(blob, name){
    var f = new File([blob], name, { type: "application/pdf" });
    if(navigator.canShare && navigator.canShare({ files: [f] })){ try{ await navigator.share({ files: [f], title: name }); return "share"; }catch(e){ if(e && e.name === "AbortError") return "cancel"; } }
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return "download";
  }
  async function clear(siteId){ var L = await all(siteId); for(var i = 0; i < L.length; i++) await del(L[i].id); setNA(siteId, {}); await load(siteId); }
  return { KINDS: KINDS, load: load, html: html, fillThumbs: fillThumbs, addPhoto: addPhoto, del: function(id, siteId){ return del(id).then(function(){ return load(siteId); }); }, missing: missing, toggleNA: toggleNA, album: album, share: share, clear: clear };
})();
