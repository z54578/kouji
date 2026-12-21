// 地下タンク貯蔵所 定期点検記録（漏えい検査の記録画面の「定期点検」を押したときに出す）
// 入力は記録（r.tk）に入れる。設置許可などの現場ごとの情報と、自分の免状などは、この端末に覚えておく。
// 送信のときに、表紙・記録表・点検表の3枚をPDFにして、メールのアプリに渡す。
window.ANM_TEIKI = (function(){
  // [点検項目, 小項目, 点検内容, 点検方法, 最初の結果]
  var ITEMS = [
    ["上部スラブ","","亀裂、崩没、不等沈下の有無","目視","○"],
    ["タンク本体","","漏えいの有無","＊注１","○"],
    ["通気管等","通気管","固定状況の適否","目視","○"],
    ["通気管等","通気管","腐食、損傷の有無","目視","○"],
    ["通気管等","通気管","引火防止網の脱落、目づまり等の有無","目視","○"],
    ["通気管等","安全装置","腐食、損傷の有無","目視","－"],
    ["通気管等","安全装置","作動状況","取外し等による機能試験","－"],
    ["通気管等","可燃性蒸気回収弁","損傷の有無","目視","－"],
    ["計測装置","液量自動表示装置","損傷の有無","目視","○"],
    ["計測装置","液量自動表示装置","作動状況及び指示の適否","目視","○"],
    ["計測装置","圧力計","損傷の有無","目視","○"],
    ["計測装置","圧力計","取付部のゆるみ等の有無","目視","○"],
    ["計測装置","圧力計","指示状況","目視","○"],
    ["計測装置","計量口","蓋の閉鎖状況","目視","－"],
    ["計測装置","計量口","変形、損傷の有無","目視","－"],
    ["漏えい検査管","","変形、損傷、土砂等の堆積の有無","＊注２","○"],
    ["漏えい検知装置（二重殻タンク）","","損傷の有無","目視","－"],
    ["漏えい検知装置（二重殻タンク）","","警報装置の機能の適否","作動確認","－"],
    ["注入口","","変形、損傷の有無","目視","○"],
    ["注入口","","接地電極損傷の有無","目視","○"],
    ["注入口","","接地抵抗値の適否","接地抵抗計による測定","○"],
    ["注入口ピット","","亀裂、損傷、滞油、滞水、土砂等の堆積の有無","目視","－"],
    ["配管・バルブ等","配管","漏えいの有無","＊注１","○"],
    ["配管・バルブ等","配管","変形、損傷の有無","目視","○"],
    ["配管・バルブ等","配管","塗装状況及び腐食の有無","目視","○"],
    ["配管・バルブ等","配管","固定の適否","目視","○"],
    ["配管・バルブ等","点検ボックス","亀裂、損傷、滞油、滞水、土砂等の堆積の有無","目視","○"],
    ["配管・バルブ等","バルブ","漏えい、損傷等の有無","目視","○"],
    ["配管・バルブ等","バルブ","開閉機能の適否","目視","○"],
    ["配管・バルブ等","電気防食設備","端子箱の損傷、土砂等の堆積、端子のゆるみ等の有無","目視","－"],
    ["配管・バルブ等","電気防食設備","防食電位（電流）の適否","電位計による測定","－"],
    ["ポンプ設備","ポンプ","漏えいの有無","目視","○"],
    ["ポンプ設備","ポンプ","変形、損傷の有無","目視","○"],
    ["ポンプ設備","ポンプ","異音、異常振動、異常発熱の有無","目視","○"],
    ["ポンプ設備","ポンプ","塗装状況及び腐食の有無","目視","○"],
    ["ポンプ設備","ポンプ","固定ボルトの腐食及びゆるみ等の有無","目視等","○"],
    ["ポンプ設備","ポンプアース","断線の有無","目視","○"],
    ["ポンプ設備","ポンプアース","取付部のゆるみ等の有無","目視","○"],
    ["ポンプ設備","ポンプアース","接地抵抗値の適否","接地抵抗計による測定","○"],
    ["ポンプ設備","囲い、床、ためます、油分離装置","亀裂、損傷等の有無","目視","○"],
    ["ポンプ設備","囲い、床、ためます、油分離装置","滞油、滞水、土砂等の堆積の有無","目視","○"],
    ["ポンプ設備","建屋及び附属設備","屋根、壁、床、防火戸等の亀裂、損傷等の有無","目視","○"],
    ["ポンプ設備","建屋及び附属設備","換気・排出設備等の損傷の有無及び機能の適否","目視及び作動確認","○"],
    ["ポンプ設備","建屋及び附属設備","照明設備の損傷の有無","目視","○"],
    ["電気設備","","配線及び機器の損傷の有無","目視","○"],
    ["電気設備","","機能の適否","作動確認","○"],
    ["標識、掲示板","","取付状況、記載事項の適否及び損傷、汚損の有無","目視","○"],
    ["消火器","","位置、設置数、外観的機能の適否","目視","○"],
    ["警報設備","","損傷の有無","目視","○"],
    ["警報設備","","機能の適否","作動確認","○"]
  ];
  var NOTE1 = "注１　地下タンクのタンク本体及び地下埋設配管の漏えいの有無については、「地下貯蔵タンク等及び移動貯蔵タンクの漏れの点検に係る運用上の指針について」（平成１６年３月１８日消防危第３３号）により点検すること。";
  var NOTE2 = "注２　検査棒等により確認するとともに、併せて漏えい危険物の有無についても確認すること。";
  var NEXT = { "○":"×", "×":"－", "－":"○" };

  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }
  function ld(k){ try{ return JSON.parse(localStorage.getItem(k)) || {}; }catch(e){ return {}; } }
  function sv(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }

  // 油種 → 品名・指定数量（L）
  function cls(oil){
    var o = String(oil || "").normalize("NFKC");
    if(/レギュラ|ハイオク|ガソリン|プレミアム|^R$|^H$/i.test(o)) return ["第１石油類", "ガソリン", 200];
    if(/灯油|^K$/i.test(o)) return ["第２石油類", "灯油", 1000];
    if(/軽油|^D$/i.test(o)) return ["第２石油類", "軽油", 1000];
    if(/重油|^AFO?$|^A$/i.test(o)) return ["第３石油類", "重油", 2000];
    return null;
  }
  function auto(site){
    var by = {}, L = 0, bai = 0, unk = false;
    (site.tanks || []).forEach(function(t){
      var kl = parseFloat(String(t.kl || "").normalize("NFKC")) || 0, c = cls(t.oil);
      L += kl * 1000;
      if(c){ (by[c[0]] = by[c[0]] || {})[c[1]] = 1; bai += kl * 1000 / c[2]; } else unk = true;
    });
    var hin = Object.keys(by).sort().map(function(k){ return k + "（" + Object.keys(by[k]).join("・") + "）"; }).join("、");
    return { kind: "第４類", hin: hin, max: L ? (L / 1000) + "kL（" + L.toLocaleString() + "L）" : "", bai: bai && !unk ? (Math.round(bai * 100) / 100) + "" : "" };
  }
  function shellOf(site){ return /二重殻/.test(site.shell || ""); }
  function hasWells(site){ return (site.wellPos && site.wellPos.length) || +site.wells > 0 || (Array.isArray(site.wells) && site.wells.length); }

  // 記録（r.tk）を用意する。現場の情報・自分の情報は端末に覚えた値から
  function init(site, r){
    if(r.tk) return r.tk;
    var a = auto(site), ps = ld("teiki-site|" + site.id), me = ld("teiki-me");
    var res = ITEMS.map(function(it){ return it[4]; });
    var dbl = shellOf(site);
    res[15] = hasWells(site) ? "○" : "－"; // 漏えい検査管
    res[16] = res[17] = dbl ? "○" : "－";  // 漏えい検知装置（二重殻）
    r.tk = {
      res: res, fix: {}, other: "",
      kyoka: ps.kyoka || "", kyokaNo: ps.kyokaNo || "", kansei: ps.kansei || "",
      shisetsu: ps.shisetsu || (site.site + (site.fac ? " " + site.fac : "")),
      kind: ps.kind || a.kind, hin: ps.hin || a.hin, max: ps.max || a.max, maxUse: ps.maxUse || "", bai: ps.bai || a.bai,
      meSho: me.sho || "", meName: me.name || (function(){ try{ return localStorage.getItem("anm-name") || localStorage.getItem("leak-writer") || ""; }catch(e){ return ""; } })(), meKubun: me.kubun || "", meNo: me.no || "",
      hoSho: ps.hoSho || "", hoName: ps.hoName || "",
      exCo: "", exSho: "", exName: "",
      taSho: ps.taSho || "", taName: ps.taName || "", taKubun: ps.taKubun || "", taNo: ps.taNo || ""
    };
    return r.tk;
  }
  function remember(site, tk){
    sv("teiki-site|" + site.id, { kyoka: tk.kyoka, kyokaNo: tk.kyokaNo, kansei: tk.kansei, shisetsu: tk.shisetsu, kind: tk.kind, hin: tk.hin, max: tk.max, maxUse: tk.maxUse, bai: tk.bai, hoSho: tk.hoSho, hoName: tk.hoName, taSho: tk.taSho, taName: tk.taName, taKubun: tk.taKubun, taNo: tk.taNo });
    sv("teiki-me", { sho: tk.meSho, name: tk.meName, kubun: tk.meKubun, no: tk.meNo });
  }

  function fld(k, v, ph, w){ return '<label class="tkf"' + (w ? ' style="flex:' + w + '"' : '') + '><span>' + esc(ph) + '</span><input data-tkf="' + k + '" value="' + esc(v) + '" autocomplete="off"></label>'; }
  function html(site, r){
    var tk = init(site, r), h = '<div class="card tkcard"><h3 class="tkh">定期点検記録（地下タンク貯蔵所）</h3>';
    h += '<p class="tkhint">送信を押すと、表紙・記録表・点検表のPDFを作って、メールのアプリに渡します。設置許可や立会者は、この現場の次の点検のために覚えておきます。</p>';
    h += '<div class="tkrow">' + fld("kyoka", tk.kyoka, "設置許可年月日") + fld("kyokaNo", tk.kyokaNo, "設置許可番号") + fld("kansei", tk.kansei, "完成検査年月日") + '</div>';
    h += '<div class="tkrow">' + fld("shisetsu", tk.shisetsu, "施設名又は呼称番号", 2) + fld("kind", tk.kind, "危険物の種類") + '</div>';
    h += '<div class="tkrow">' + fld("hin", tk.hin, "品名（品目）", 2) + fld("max", tk.max, "最大貯蔵量") + fld("maxUse", tk.maxUse, "最大取扱量") + fld("bai", tk.bai, "倍数") + '</div>';
    h += '<div class="tksub">点検実施者（危険物取扱者）</div><div class="tkrow">' + fld("meSho", tk.meSho, "所属") + fld("meName", tk.meName, "氏名") + fld("meKubun", tk.meKubun, "免状区分") + fld("meNo", tk.meNo, "免状番号") + '</div>';
    h += '<div class="tksub">危険物施設保安員</div><div class="tkrow">' + fld("hoSho", tk.hoSho, "所属") + fld("hoName", tk.hoName, "氏名") + '</div>';
    h += '<div class="tksub">上記以外の者</div><div class="tkrow">' + fld("exCo", tk.exCo, "会社名") + fld("exSho", tk.exSho, "所属") + fld("exName", tk.exName, "氏名") + '</div>';
    h += '<div class="tksub">立会 危険物取扱者</div><div class="tkrow">' + fld("taSho", tk.taSho, "所属") + fld("taName", tk.taName, "氏名") + fld("taKubun", tk.taKubun, "免状区分") + fld("taNo", tk.taNo, "免状番号") + '</div>';
    h += '<div class="tksub">点検表　<small>押すたびに ○ → × → － と変わります</small></div><div class="tklist">';
    var last = "";
    ITEMS.forEach(function(it, i){
      var head = it[0] + (it[1] ? "／" + it[1] : "");
      if(head !== last){ h += '<div class="tkg">' + esc(head) + '</div>'; last = head; }
      var v = tk.res[i];
      h += '<div class="tki"><button type="button" class="tkb' + (v === "×" ? " ng" : v === "－" ? " na" : "") + '" data-tki="' + i + '">' + esc(v) + '</button><span>' + esc(it[2]) + '<small>' + esc(it[3]) + '</small></span></div>';
      if(v === "×") h += '<input class="tkfix" data-tkx="' + i + '" value="' + esc(tk.fix[i] || "") + '" placeholder="措置年月日及び措置内容">';
    });
    h += '</div>' + '<label class="tkf"><span>その他</span><input data-tkf="other" value="' + esc(tk.other) + '"></label></div>';
    return h;
  }
  // 入力をつなぐ（leak.html の draw のあとに呼ぶ）
  function wire(app, site, r, save, redraw){
    var tk = r.tk; if(!tk) return;
    app.querySelectorAll("[data-tkf]").forEach(function(el){ el.oninput = function(){ tk[el.dataset.tkf] = el.value; remember(site, tk); save(); }; });
    app.querySelectorAll("[data-tkx]").forEach(function(el){ el.oninput = function(){ tk.fix[el.dataset.tkx] = el.value; save(); }; });
    app.querySelectorAll("[data-tki]").forEach(function(el){ el.onclick = function(){ var i = +el.dataset.tki; tk.res[i] = NEXT[tk.res[i]] || "○"; save(); redraw(); }; });
  }
  function missing(r){ var tk = r.tk; if(!tk) return []; var m = []; if(!tk.meName) m.push("点検実施者の氏名"); return m; }
  function lines(r){
    var tk = r.tk; if(!tk) return [];
    var ng = ITEMS.map(function(it, i){ return tk.res[i] === "×" ? "・" + it[0] + (it[1] ? "／" + it[1] : "") + "：" + it[2] + (tk.fix[i] ? "（" + tk.fix[i] + "）" : "") : null; }).filter(Boolean);
    return ["点検実施者：" + (tk.meName || "") + "　立会者：" + (tk.taName || ""), "点検結果：" + (ng.length ? "不良 " + ng.length + " 項目" : "異常なし")].concat(ng);
  }

  // ---------- PDF ----------
  function loadPdf(){
    if(window.jspdf) return Promise.resolve();
    return new Promise(function(res, rej){ var sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
  }
  var FONT = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","MS Mincho",serif';
  function wa(ds){ var d = new Date(ds); return { y: d.getFullYear() - 2018, m: d.getMonth() + 1, d: d.getDate() }; }
  function plus3(ds){ var d = new Date(ds); d.setFullYear(d.getFullYear() + 3); d.setDate(d.getDate() - 1); return d; }
  function page(){ var c = document.createElement("canvas"); c.width = 1240; c.height = 1754; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000"; g.strokeStyle = "#000"; g.textBaseline = "middle"; return [c, g]; }
  function txt(g, s, x, y, size, align, maxW){
    g.font = size + "px " + FONT; g.textAlign = align || "left"; s = String(s || "");
    if(maxW){ while(s && g.measureText(s).width > maxW && size > 9){ size -= 1; g.font = size + "px " + FONT; } }
    g.fillText(s, x, y);
  }
  function wrap(g, s, x, y, size, maxW, lh){
    g.font = size + "px " + FONT; g.textAlign = "left"; var line = "", yy = y;
    String(s || "").split("").forEach(function(ch){ if(g.measureText(line + ch).width > maxW){ g.fillText(line, x, yy); yy += lh; line = ch; } else line += ch; });
    if(line) g.fillText(line, x, yy); return yy;
  }
  function box(g, x, y, w, h, lw){ g.lineWidth = lw || 2; g.strokeRect(x, y, w, h); }
  function hl(g, x1, x2, y, lw){ g.lineWidth = lw || 1.5; g.beginPath(); g.moveTo(x1, y); g.lineTo(x2, y); g.stroke(); }
  function vl(g, x, y1, y2, lw){ g.lineWidth = lw || 1.5; g.beginPath(); g.moveTo(x, y1); g.lineTo(x, y2); g.stroke(); }

  function cover(site, r){
    var p = page(), g = p[1], tk = r.tk, a = wa(r.date), k = plus3(r.date);
    var bx = 700, by = 90, bw = 450, rh = 56;
    box(g, bx, by, bw, rh * 2); hl(g, bx, bx + bw, by + rh); vl(g, bx + 130, by, by + rh * 2);
    txt(g, "実施日", bx + 65, by + rh / 2, 26, "center"); txt(g, "保存期限", bx + 65, by + rh * 1.5, 26, "center");
    txt(g, "令和 " + a.y + " 年 " + a.m + " 月 " + a.d + " 日", bx + 290, by + rh / 2, 26, "center");
    txt(g, "令和 " + (k.getFullYear() - 2018) + " 年 " + (k.getMonth() + 1) + " 月 " + k.getDate() + " 日", bx + 290, by + rh * 1.5, 26, "center");
    txt(g, "危険物製造所等定期点検記録", 620, 620, 60, "center");
    txt(g, "地下ﾀﾝｸ貯蔵所", 620, 760, 52, "center");
    hl(g, 220, 1020, 1420, 2); txt(g, "事業所名", 230, 1385, 28, "left");
    txt(g, site.site + (site.fac ? "　" + site.fac : ""), 620, 1385, 34, "center", 560);
    return p[0];
  }
  function record(site, r){
    var p = page(), g = p[1], tk = r.tk, a = wa(r.date), k = plus3(r.date);
    txt(g, "製造所等定期点検記録表", 620, 110, 44, "center");
    var X = 90, W = 1060, y = 190, c1 = 230, c2 = 470;
    function row(label, val, h){ h = h || 64; box(g, X, y, W, h); vl(g, X + c1, y, y + h); txt(g, label, X + c1 / 2, y + h / 2, 24, "center", c1 - 16); txt(g, val, X + c1 + 20, y + h / 2, 24, "left", W - c1 - 40); y += h; }
    row("事業所名", site.site + (site.fac ? "　" + site.fac : ""));
    row("所在地", site.addr || "");
    // 点検対象
    var top = y, labels = [["製造所等の区分", "地下タンク貯蔵所"], ["設置許可年月日", tk.kyoka + (tk.kyokaNo ? "　第 " + tk.kyokaNo + " 号" : "")], ["完成検査年月日", tk.kansei], ["施設名又は呼称番号", tk.shisetsu], ["危険物の種類", tk.kind], ["品名（品目）", tk.hin], ["最大貯蔵量", tk.max], ["最大取扱量", tk.maxUse], ["倍数", tk.bai]];
    labels.forEach(function(l){ box(g, X + c1, y, W - c1, 60); vl(g, X + c2, y, y + 60); txt(g, l[0], X + (c1 + c2) / 2, y + 30, 22, "center", c2 - c1 - 16); txt(g, l[1], X + c2 + 20, y + 30, 23, "left", W - c2 - 40); y += 60; });
    box(g, X, top, c1, y - top); txt(g, "点検対象", X + c1 / 2, (top + y) / 2, 24, "center");
    // 点検実施者
    top = y;
    var blocks = [
      ["危険物取扱者", [["所属", tk.meSho], ["氏名", tk.meName], ["免状区分", tk.meKubun, "免状番号", tk.meNo]]],
      ["危険物施設保安員", [["所属", tk.hoSho], ["氏名", tk.hoName]]],
      ["上記以外の者", [["会社名", tk.exCo], ["所属", tk.exSho], ["氏名", tk.exName]]]
    ];
    var c0 = 110;
    blocks.forEach(function(b){
      var t = y;
      b[1].forEach(function(rw){
        box(g, X + c1, y, W - c1, 52); vl(g, X + c1 + 150, y, y + 52);
        txt(g, rw[0], X + c1 + 75, y + 26, 21, "center");
        if(rw.length === 4){ var mx = X + c1 + 520; vl(g, mx, y, y + 52); vl(g, mx + 150, y, y + 52); txt(g, rw[1], X + c1 + 165, y + 26, 22, "left", mx - X - c1 - 180); txt(g, rw[2], mx + 75, y + 26, 21, "center"); txt(g, rw[3], mx + 165, y + 26, 22, "left", W - (mx - X) - 180); }
        else txt(g, rw[1], X + c1 + 165, y + 26, 22, "left", W - c1 - 190);
        y += 52;
      });
      box(g, X + c0, t, c1 - c0, y - t); txt(g, b[0], X + (c0 + c1) / 2, (t + y) / 2, 18, "center", c1 - c0 - 10);
    });
    box(g, X, top, c0, y - top); txt(g, "点検実施者", X + c0 / 2, (top + y) / 2, 20, "center", c0 - 10);
    // 立会
    top = y;
    [["所属", tk.taSho], ["氏名", tk.taName], ["免状区分", tk.taKubun, "免状番号", tk.taNo]].forEach(function(rw){
      box(g, X + c1, y, W - c1, 52); vl(g, X + c1 + 150, y, y + 52); txt(g, rw[0], X + c1 + 75, y + 26, 21, "center");
      if(rw.length === 4){ var mx = X + c1 + 520; vl(g, mx, y, y + 52); vl(g, mx + 150, y, y + 52); txt(g, rw[1], X + c1 + 165, y + 26, 22, "left", mx - X - c1 - 180); txt(g, rw[2], mx + 75, y + 26, 21, "center"); txt(g, rw[3], mx + 165, y + 26, 22, "left", W - (mx - X) - 180); }
      else txt(g, rw[1], X + c1 + 165, y + 26, 22, "left", W - c1 - 190);
      y += 52;
    });
    box(g, X, top, c1, y - top); txt(g, "立会", X + c1 / 2, (top + y) / 2 - 16, 22, "center"); txt(g, "危険物取扱者", X + c1 / 2, (top + y) / 2 + 16, 22, "center");
    // 点検年月日・保存期限
    box(g, X, y, W, 64); vl(g, X + c1, y, y + 64); vl(g, X + W / 2, y, y + 64); vl(g, X + W / 2 + c1, y, y + 64);
    txt(g, "点検年月日", X + c1 / 2, y + 32, 23, "center"); txt(g, "令和 " + a.y + " 年 " + a.m + " 月 " + a.d + " 日", X + c1 + 20, y + 32, 23, "left", W / 2 - c1 - 30);
    txt(g, "保存期限", X + W / 2 + c1 / 2, y + 32, 23, "center"); txt(g, "令和 " + (k.getFullYear() - 2018) + " 年 " + (k.getMonth() + 1) + " 月 " + k.getDate() + " 日", X + W / 2 + c1 + 20, y + 32, 23, "left", W / 2 - c1 - 30);
    return p[0];
  }
  function sheet(site, r){
    var p = page(), g = p[1], tk = r.tk;
    txt(g, "地下タンク貯蔵所点検表", 620, 70, 38, "center");
    var X = 50, W = 1140, cA = 160, cB = 180, cC = 400, cD = 170, cE = 64, y = 110, hh = 52, rh = 26.5;
    var xs = [X, X + cA, X + cA + cB, X + cA + cB + cC, X + cA + cB + cC + cD, X + cA + cB + cC + cD + cE, X + W];
    box(g, X, y, W, hh); for(var i = 1; i < 6; i++) if(i !== 1) vl(g, xs[i], y, y + hh);
    txt(g, "点検項目", (xs[0] + xs[2]) / 2, y + hh / 2, 20, "center"); txt(g, "点検内容", (xs[2] + xs[3]) / 2, y + hh / 2, 20, "center"); txt(g, "点検方法", (xs[3] + xs[4]) / 2, y + hh / 2, 20, "center");
    txt(g, "点検", (xs[4] + xs[5]) / 2, y + 15, 17, "center"); txt(g, "結果", (xs[4] + xs[5]) / 2, y + 36, 17, "center"); txt(g, "措置年月日及び措置内容", (xs[5] + xs[6]) / 2, y + hh / 2, 18, "center", xs[6] - xs[5] - 10);
    y += hh; var y0 = y;
    // まとまり（大項目・小項目）を数える
    function span(col, i){ var n = 1; while(i + n < ITEMS.length && ITEMS[i + n][0] === ITEMS[i][0] && (col === 0 || ITEMS[i + n][1] === ITEMS[i][1])) n++; return n; }
    ITEMS.forEach(function(it, i){
      var yy = y0 + i * rh;
      hl(g, xs[2], xs[6], yy + rh, 1); [xs[3], xs[4], xs[5]].forEach(function(x){ vl(g, x, yy, yy + rh, 1); });
      txt(g, it[2], xs[2] + 6, yy + rh / 2, 15, "left", cC - 12); txt(g, it[3], (xs[3] + xs[4]) / 2, yy + rh / 2, 14, "center", cD - 10);
      txt(g, tk.res[i], (xs[4] + xs[5]) / 2, yy + rh / 2, 18, "center");
      if(tk.fix[i]) txt(g, tk.fix[i], xs[5] + 6, yy + rh / 2, 14, "left", xs[6] - xs[5] - 12);
      if(i === 0 || it[0] !== ITEMS[i - 1][0]){
        var n = span(0, i); hl(g, xs[0], xs[2], yy, 1.5);
        if(!it[1]){ txt(g, it[0], (xs[0] + xs[2]) / 2, yy + n * rh / 2, 15, "center", cA + cB - 12); }
        else { vl(g, xs[1], yy, yy + n * rh, 1); txt(g, it[0], (xs[0] + xs[1]) / 2, yy + n * rh / 2, 15, "center", cA - 10); }
      }
      if(it[1] && (i === 0 || it[1] !== ITEMS[i - 1][1] || it[0] !== ITEMS[i - 1][0])){ var m = span(1, i); hl(g, xs[1], xs[2], yy, 1); txt(g, it[1], (xs[1] + xs[2]) / 2, yy + m * rh / 2, 14, "center", cB - 10); }
    });
    y = y0 + ITEMS.length * rh;
    box(g, X, 110, W, y - 110, 2); vl(g, xs[2], 110 + hh, y, 1.5);
    // その他
    box(g, X, y, W, 90, 2); vl(g, xs[2], y, y + 90, 1.5); txt(g, "その他", (xs[0] + xs[2]) / 2, y + 45, 18, "center"); wrap(g, tk.other || "", xs[2] + 8, y + 24, 16, W - (xs[2] - X) - 16, 22);
    y += 120;
    y = wrap(g, NOTE1, X, y, 15, W, 22) + 30; wrap(g, NOTE2, X, y, 15, W, 22);
    return p[0];
  }
  function pdfBlob(site, r){
    var J = window.jspdf.jsPDF, pdf = new J({ unit: "mm", format: "a4" });
    [cover(site, r), record(site, r), sheet(site, r)].forEach(function(c, n){ if(n) pdf.addPage(); pdf.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, 210, 297); });
    return pdf.output("blob");
  }
  function fname(site, r){ return "定期点検記録_" + (site.site + (site.fac ? site.fac : "")).replace(/[\\/:*?"<>|\s]+/g, "") + "_" + String(r.date).replace(/-/g, "") + ".pdf"; }
  // 送信ボタンを押したその場で呼ぶ（スマホはメールなどのアプリを選ぶ画面が出る。出せないときはファイルを保存）
  function send(site, r, to, subject){
    if(!window.jspdf) return Promise.reject(new Error("nopdf"));
    var blob = pdfBlob(site, r), name = fname(site, r), f = new File([blob], name, { type: "application/pdf" });
    if(navigator.canShare && navigator.canShare({ files: [f] })){
      return navigator.share({ files: [f], title: subject, text: (to ? "宛先：" + to + "\n" : "") + subject }).then(function(){ return "share"; }, function(e){ return e && e.name === "AbortError" ? "cancel" : dl(); });
    }
    return Promise.resolve(dl());
    function dl(){ var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); return "download"; }
  }
  // メール本文に入れるリンク：押すと事務所のパソコンでPDFができる（中身はリンクの中だけ。ネットの置き場には残らない）
  var RC = { "○": "o", "×": "x", "－": "-" }, RD = { o: "○", x: "×", "-": "－" };
  function b64u(str){ var u = new TextEncoder().encode(str), b = ""; for(var i = 0; i < u.length; i++) b += String.fromCharCode(u[i]); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64u(t){ t = t.replace(/-/g, "+").replace(/_/g, "/"); var b = atob(t), u = new Uint8Array(b.length); for(var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new TextDecoder().decode(u); }
  function link(site, r){
    var tk = r.tk || {}, t = {};
    Object.keys(tk).forEach(function(k){ if(k !== "res" && k !== "fix" && tk[k]) t[k] = tk[k]; });
    t.res = (tk.res || []).map(function(v){ return RC[v] || "-"; }).join("");
    var fx = {}; Object.keys(tk.fix || {}).forEach(function(k){ if(tk.fix[k]) fx[k] = tk.fix[k]; }); if(Object.keys(fx).length) t.fix = fx;
    var p = { s: site.site || "", f: site.fac || "", a: site.addr || "", d: r.date || "", t: t };
    return new URL("teiki-pdf.html", location.href).href.split("?")[0] + "#" + b64u(JSON.stringify(p));
  }
  function fromLink(h){
    var p = JSON.parse(unb64u(String(h).replace(/^#/, ""))), t = p.t || {};
    t.res = String(t.res || "").split("").map(function(c){ return RD[c] || "－"; }); t.fix = t.fix || {};
    return { site: { site: p.s, fac: p.f, addr: p.a, id: "" }, r: { date: p.d, tk: t } };
  }
  // 漏洩検査の送信で使う：PDFを作っておく（送る操作はshareMailで）
  function make(site, r){ var blob = pdfBlob(site, r); return { blob: blob, name: fname(site, r) }; }
  // PDFを付けてメールを開く（スマホ：アプリを選ぶ画面。宛先はコピー済みなので貼るだけ）。PCなど付けられないときはPDFを保存してから普通のメールを開く
  function shareMail(p){
    var f = new File([p.blob], p.name, { type: "application/pdf" });
    try{ if(navigator.clipboard) navigator.clipboard.writeText(p.to.replace(/,/g, ", ")).catch(function(){}); }catch(e){}
    if(navigator.canShare && navigator.canShare({ files: [f] })){
      return navigator.share({ files: [f], title: p.subject, text: p.text }).then(function(){ return "share"; }, function(e){ return e && e.name === "AbortError" ? "cancel" : fb(); });
    }
    return Promise.resolve(fb());
    function fb(){ var a = document.createElement("a"); a.href = URL.createObjectURL(p.blob); a.download = p.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ location.href = p.href; }, 600); return "download"; }
  }
  return { ITEMS: ITEMS, html: html, wire: wire, missing: missing, lines: lines, send: send, make: make, shareMail: shareMail, link: link, fromLink: fromLink, pdfBlob: pdfBlob, fname: fname, loadPdf: loadPdf, init: init, _pages: function(site, r){ return [cover(site, r), record(site, r), sheet(site, r)]; } };
})();
