// 地下タンク漏洩検査の見積：単価の決め方と、見積書（兼発注書）の絵（A4）
// 単価は非公開の置き場（見積-設定）から読む。画面で直せる。
window.ANM_MIT = (function(){
  var KINDS = ["SS・センター", "マンション", "貯蔵所", "自家給"];
  // 単価は公開の置き場に置かない。非公開の「見積-設定」の price から入れる（setPrice）
  // price = {"P":{種類:[～10KL, 11KL～, 30KL～, 50KL～]}, "SF":{種類:単価}, "TEIKI":単価}
  var PRICE = {}, SF = {}, TEIKI = 0;
  function setPrice(j){ try{ var o = typeof j === "string" ? JSON.parse(j) : j; PRICE = o.P || {}; SF = o.SF || {}; TEIKI = +o.TEIKI || 0; }catch(e){} }
  function hasPrice(){ return Object.keys(PRICE).length > 0; }
  var NOTES = [
    "漏洩検査実施後、検査結果に不具合があった場合原因追求のために行う個別検査は　別途御見積とさせていただきます。",
    "休日・夜間・早朝の当社営業時間外の作業をご指定の場合は、別途割増料金をご請求申し上げます。",
    "その他、本見積り書に記載のない事項等が発生した場合は都度打合せの上、別途お見積りとさせて頂きます。",
    "何卒ご用命下さいます様お願い申し上げます。尚、ご用命の際は、用紙余白に捺印の上FAXいただきます様お願い致します。"
  ];
  var CO = { zip: "〒０６１‐１２６１", addr: "北広島市希望ケ丘２丁目２番地３", tel: "TEL０１１‐３７０‐５４５７", fax: "FAX０１１‐３７０‐５４５８" };

  function kindOf(s){
    var n = String((s.site || "") + " " + (s.fac || ""));
    if(/自家給|自家用給油/.test(n)) return "自家給";
    if((s.meters || []).length) return "SS・センター";   // 計量機がある＝給油所
    if(/SS|ＳＳ|給油所|セルフ|スタンド|燃料センター|配送センター|油槽所|ステーション|灯油センター/.test(n)) return "SS・センター";
    if(/マンション|ハイツ|ハイム|コーポ|ビル|レジデンス|タワー|パーク|ヴェルビュ|クラディア|グラフォート|グランセ|レスティア|シティハウス|エルム|リブウェル|団地|アパート|メゾン|ドーミー|ハウス|住宅/.test(n)) return "マンション";
    return "貯蔵所";
  }
  // 宛名：台帳の「請求先」。同上・空なら現場の会社名。うしろのメモ（報告書早め、部数など）は外す
  function toOf(s){
    var r = String(s.req || "").replace(/[\s　]+/g, " ").trim();
    r = r.replace(/\s*(現場\s*[＝=]|本社\s*[＝=]|報告書|部数|\d+\s*部\b|※|（.*?部.*?）|\(.*?部.*?\)).*$/, "").trim();
    // 人の名前・役職（花田部長、山田様、担当 鈴木 など）は外す
    if(/^(同上|〃|上記|現場名と同|現場と同)/.test(r)) r = "";
    var TT = "課長補佐|取締役部長|部長|課長|係長|主任|所長|支店長|営業所長|工場長|店長|社長|会長|専務|常務|次長|室長|理事長|園長|院長|校長";
    for(var k = 0; k < 3; k++){
      r = r.replace(new RegExp("[\\s　]*(?:担当(?:者)?[:：]?[\\s　]*)?(?:(?:" + TT + ")[\\s　]*)?[一-龥々]{1,4}[\\s　]?(?:" + TT + ")?[\\s　]?(?:様|さん|殿|氏)(?:あて|宛)?$"), "")
           .replace(new RegExp("(?<=[^一-龥々]|^)[\\s　]*[一-龥々]{1,4}[\\s　]?(?:" + TT + ")$"), "")
           .replace(new RegExp("[\\s　]+(?:" + TT + ")$"), "").trim();
    }
    if(/^(同上|〃|上記|現場名と同|現場と同)/.test(r)) r = "";
    if(!r || /^(同上|〃|上記|同じ|本社|現場|-|－)$/.test(r)) r = String(s.site || "").trim();
    return r;
  }
  function klOf(t){ var v = parseFloat(String(t && t.kl || "").replace(/[０-９．]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })); return isFinite(v) && v > 0 ? v : 0; }
  function band(kl){ return kl >= 50 ? 3 : kl >= 30 ? 2 : kl > 10 ? 1 : 0; }
  function klTxt(kl){ return kl ? (Math.round(kl * 10) / 10) + "KL" : ""; }
  // 明細：[摘要, 数量, 単位, 単価]
  function lines(s, kind){
    var dbl = /二重殻|SF|ＳＦ/.test(String(s.shell || "")), m = {}, order = [];
    (s.tanks || []).forEach(function(t){
      var kl = klOf(t), name, price;
      if(dbl){ name = "SF二重殻タンク検知層検査" + klTxt(kl) + "（減圧法）"; price = SF[kind] || ""; }
      else { name = "地下タンク漏洩検査一式" + klTxt(kl) + "（微加圧法＋液相部検査法）"; price = (PRICE[kind] || [])[band(kl)] || ""; }
      var k = name + "|" + price; if(!m[k]){ m[k] = [name, 0, "室", price]; order.push(k); } m[k][1]++;
    });
    var L = order.map(function(k){ return m[k]; });
    if(!L.length) L.push(["地下タンク漏洩検査一式（微加圧法＋液相部検査法）", 1, "室", (PRICE[kind] || [])[0] || ""]);
    if(s.teiki) L.push(["危険物施設定期点検（漏洩検査と同時）", 1, "式", TEIKI || ""]);
    return L;
  }
  function sum(L){ var a = 0; (L || []).forEach(function(x){ a += (+x[1] || 0) * (+x[3] || 0); }); return a; }
  function yen(n){ return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function tax(n){ return Math.floor(n * 0.1); }

  // ---- 見積書の絵（A4、1pt = S px） ----
  var S = 200 / 72, PW = Math.round(595.28 * S), PH = Math.round(841.89 * S);
  var FONT = '"BIZ UDPGothic","IPAPGothic","Hiragino Sans","Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
  function P(v){ return v * S; }
  function T(g, s, x, y, size, align, bold, maxW){
    g.font = (bold ? "700 " : "") + P(size) + "px " + FONT; g.textAlign = align || "left"; g.textBaseline = "alphabetic";
    if(maxW){ var w = g.measureText(s).width; if(w > P(maxW)){ g.save(); var k = P(maxW) / w, ax = align === "right" ? P(x) : align === "center" ? P(x) : P(x); g.translate(ax, P(y)); g.scale(k, 1); g.fillText(s, 0, 0); g.restore(); return; } }
    g.fillText(s, P(x), P(y));
  }
  function R(g, x, y, w, h, lw){ g.lineWidth = P(lw || 0.7); g.strokeRect(P(x), P(y), P(w), P(h)); }
  function H(g, x1, x2, y, lw){ g.lineWidth = P(lw || 0.5); g.beginPath(); g.moveTo(P(x1), P(y)); g.lineTo(P(x2), P(y)); g.stroke(); }
  function V(g, x, y1, y2, lw){ g.lineWidth = P(lw || 0.5); g.beginPath(); g.moveTo(P(x), P(y1)); g.lineTo(P(x), P(y2)); g.stroke(); }
  // q：{no, date, to, zip, addr, title, lines, due, valid, place}　img：{logo, stamp}（読みこみ済みの Image）
  function page(q, img){
    var c = document.createElement("canvas"); c.width = PW; c.height = PH;
    var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, PW, PH); g.fillStyle = "#000"; g.strokeStyle = "#000";
    var sub = sum(q.lines), tx = tax(sub), tot = sub + tx;
    // 宛先
    T(g, String(q.zip || "").replace(/^〒/, ""), 85, 46, 8.5);
    T(g, q.addr || "", 85, 58, 8.5, "left", false, 250);
    T(g, (q.to || "") + "　御中", 85, 77, 10.5, "left", false, 255);
    // 会社
    if(img && img.logo) g.drawImage(img.logo, P(360), P(35), P(154), P(18.7));
    else T(g, "全日計株式会社", 360, 50, 13, "left", true);
    if(img && img.stamp) g.drawImage(img.stamp, P(507), P(22), P(58), P(58));
    T(g, CO.zip + "　" + CO.addr, 360, 77.5, 7.3); T(g, CO.tel + "　" + CO.fax, 360, 87.5, 7.3);
    T(g, "－－－－－－－－－－注文請欄－－－－－－－－－－", 360, 98.5, 7.3, "left", false, 160);
    T(g, "発注頂ける際は下記に 御社名、注文日付を記入のうえ、", 360, 109.5, 7.3); T(g, "弊社までご返信くださいませ。", 360, 119.5, 7.3);
    T(g, "年", 385, 130.5, 7.3); T(g, "月", 411, 130.5, 7.3); T(g, "日", 438, 130.5, 7.3);
    // 題
    T(g, "見積書（兼発注書）", 297.6, 213, 15.5, "center");
    T(g, "下記の通りお見積り申し上げます。", 42, 251, 8.5);
    T(g, "件名", 42, 272, 10.5); T(g, q.title || "地下タンク漏洩検査一式", 100, 272, 10.5, "left", false, 150);
    T(g, "見積金額", 42, 294, 8.5); T(g, yen(tot) + "円", 247, 295.5, 15, "right", true); H(g, 42, 252, 299, 0.8);
    T(g, "見積日", 360, 252, 8.5); T(g, q.date || "", 553, 251, 8.5, "right");
    T(g, "見積書番号", 360, 268, 8.5); T(g, q.no || "", 553, 267, 8.5, "right");
    T(g, "有効期限", 360, 284, 8.5); T(g, q.valid || "", 553, 283, 8.5, "right");
    // 明細の表（14行）
    var X0 = 41, X1 = 339, X2 = 398, X3 = 463, X4 = 552, Y0 = 323, RH = 18, N = 14;
    R(g, X0, Y0, X4 - X0, RH * (N + 1), 0.8);
    for(var i = 1; i <= N; i++) H(g, X0, X4, Y0 + RH * i, 0.4);
    [X1, X2, X3].forEach(function(x){ V(g, x, Y0, Y0 + RH * (N + 1), 0.4); });
    T(g, "摘要", (X0 + X1) / 2, Y0 + 13, 8.5, "center"); T(g, "数量", (X1 + X2) / 2, Y0 + 13, 8.5, "center"); T(g, "単価", (X2 + X3) / 2, Y0 + 13, 8.5, "center"); T(g, "明細金額", (X3 + X4) / 2, Y0 + 13, 8.5, "center");
    (q.lines || []).slice(0, N).forEach(function(x, i){
      var y = Y0 + RH * (i + 1) + 13;
      T(g, String(x[0] || ""), X0 + 4, y, 8.5, "left", false, X1 - X0 - 8);
      if(x[1] !== "" && x[1] != null) T(g, x[1] + " " + (x[2] || ""), (X1 + X2) / 2, y, 8.5, "center");
      if(x[3] !== "" && x[3] != null){ T(g, yen(x[3]), X3 - 4, y, 8.5, "right"); T(g, yen((+x[1] || 0) * (+x[3] || 0)), X4 - 4, y, 8.5, "right"); }
    });
    // 合計の欄
    var BX = 336, BW = X4 - BX, BY = 604;
    R(g, BX, BY, BW, 84, 0.8);
    [[ "小計", yen(sub) + "円", false ], [ "消費税", yen(tx) + "円", false ], [ "合計", yen(tot) + "円", true ]].forEach(function(a, i){
      var y = BY + 18 * i; if(i) H(g, BX, X4, y, 0.4);
      T(g, a[0], BX + 4, y + 13, 8.5, "left", a[2]); T(g, a[1], X4 - 4, y + 13, 8.5, "right", a[2]);
    });
    H(g, BX, X4, BY + 54, 0.4);
    T(g, "内訳", BX + 4, BY + 67, 8.5); T(g, "10%対象(税抜)", 371, BY + 67, 8.5); T(g, yen(sub) + "円", X4 - 4, BY + 67, 8.5, "right");
    T(g, "10%消費税", 371, BY + 80, 6.5); T(g, yen(tx) + "円", X4 - 4, BY + 80, 6.5, "right");
    // 期限・納品場所
    T(g, "検定･検査 期限", 42, 635.5, 7); T(g, q.due || "", 93, 637, 8.5);
    T(g, "納 品 場 所", 42, 652.5, 8.5); T(g, q.place || "貴社　ご指定場所", 93, 652.5, 8.5);
    // 備考
    R(g, 42, 700, 510, 98, 0.8); T(g, "備考", 58, 711, 8.5);
    NOTES.forEach(function(t, i){ T(g, "※", 58, 724.5 + 13 * i, 8); T(g, t, 76, 724.5 + 13 * i, 7.6, "left", false, 470); });
    T(g, "1 / 1", 297.6, 819, 8.5, "center");
    return c;
  }
  function loadImg(src){ return new Promise(function(res){ if(!src) return res(null); var im = new Image(); im.onload = function(){ res(im); }; im.onerror = function(){ res(null); }; im.src = src; }); }
  function loadPdf(){
    if(window.jspdf) return Promise.resolve();
    return new Promise(function(res, rej){ var sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
  }
  function pdf(qs, img){
    var J = window.jspdf.jsPDF, d = new J({ unit: "mm", format: "a4", compress: true });
    qs.forEach(function(q, i){ if(i) d.addPage(); d.addImage(page(q, img).toDataURL("image/jpeg", 0.85), "JPEG", 0, 0, 210, 297); });
    return d.output("blob");
  }
  return { toOf: toOf, KINDS: KINDS, setPrice: setPrice, hasPrice: hasPrice, kindOf: kindOf, lines: lines, sum: sum, yen: yen, tax: tax, page: page, pdf: pdf, loadPdf: loadPdf, loadImg: loadImg };
})();
