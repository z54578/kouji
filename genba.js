// 現場ごとの記録（注文・請求書など）を、案件と同じ非公開リポジトリ z54578/anken に貯める。
// 1つの現場＝1つの Issue（ラベル「現場記録」、題名「現場記録：現場名」）。記録は1件ずつコメントで足す。
window.ANM_GENBA = (function(){
  var API = "https://api.github.com/repos/z54578/anken", LABEL = "現場記録";
  var get = function(k){ try{ return localStorage.getItem(k) || ""; }catch(e){ return ""; } };
  var put = function(k, v){ try{ localStorage.setItem(k, v); }catch(e){} };
  function token(){ return get("anken-token"); }
  function me(){ return get("anm-name") || "（名前未登録）"; }
  async function gh(path, opt){
    opt = opt || {};
    var r = await fetch(API + path, { method: opt.method || "GET", cache: "no-store",
      headers: { "Authorization": "Bearer " + token(), "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: opt.body ? JSON.stringify(opt.body) : undefined });
    if(r.status === 401 || r.status === 403 || r.status === 404) throw new Error("auth");
    if(!r.ok) throw new Error("http " + r.status);
    return r.status === 204 ? null : r.json();
  }
  async function ensureLabel(){
    if(get("genba-label-v1") === "1") return;
    try{ var have = (await gh("/labels?per_page=100")).map(function(l){ return l.name; }); if(have.indexOf(LABEL) < 0) await gh("/labels", { method: "POST", body: { name: LABEL, color: "0F7B6C" } }); put("genba-label-v1", "1"); }catch(e){}
  }
  // 現場の Issue の一覧（題名 → 番号）
  async function list(){
    var all = [];
    for(var p = 1; p <= 10; p++){ var pg = await gh("/issues?state=all&labels=" + encodeURIComponent(LABEL) + "&per_page=100&page=" + p); all = all.concat(pg); if(pg.length < 100) break; }
    return all.map(function(i){ return { n: i.number, name: String(i.title).replace(/^現場記録：/, ""), body: i.body || "", comments: i.comments, up: i.updated_at }; });
  }
  var norm = function(s){ return String(s || "").normalize("NFKC").replace(/\s+/g, " ").trim(); };
  async function issueFor(name, siteId, addr){
    var key = "genba-map-v1", map = {}; try{ map = JSON.parse(get(key) || "{}"); }catch(e){}
    var nm = norm(name);
    if(map[nm]) return map[nm];
    var L = await list(); L.forEach(function(x){ map[norm(x.name)] = x.n; }); put(key, JSON.stringify(map));
    if(map[nm]) return map[nm];
    await ensureLabel();
    var is = await gh("/issues", { method: "POST", body: { title: "現場記録：" + nm, labels: [LABEL], body: "現場：" + nm + "\n現場ID：" + (siteId || "") + "\n住所：" + (addr || "") } });
    map[nm] = is.number; put(key, JSON.stringify(map));
    return is.number;
  }
  // 記録を1件足す。kind は「注文」「請求書」など。lines は「項目：値」の行の配列
  async function add(name, kind, lines, opt){
    opt = opt || {};
    if(!token()) throw new Error("notoken");
    if(!norm(name)) throw new Error("nosite");
    var n = await issueFor(name, opt.siteId, opt.addr);
    await gh("/issues/" + n + "/comments", { method: "POST", body: { body: "**" + me() + "**【" + kind + "】\n" + lines.join("\n") } });
    return n;
  }
  async function entries(n){
    var cs = await gh("/issues/" + n + "/comments?per_page=100");
    return cs.map(function(c){ var x = String(c.body || "").match(/^\*\*(.+?)\*\*【(.+?)】\s*\n?([\s\S]*)$/); var o = { who: x ? x[1] : "", kind: x ? x[2] : "記録", text: x ? x[3] : String(c.body || ""), at: c.created_at, f: {} };
      o.text.split(/\r?\n/).forEach(function(l){ var m = l.match(/^([^：]{1,12})：(.*)$/); if(m) o.f[m[1]] = m[2].trim(); }); return o; });
  }
  // 送れなかった記録は、スマホにためておいて次に開いたときに送る
  var QK = "genba-queue-v1";
  function queue(){ try{ return JSON.parse(get(QK) || "[]"); }catch(e){ return []; } }
  async function flush(){
    if(!token()) return;
    var q = queue(); if(!q.length) return;
    var rest = [];
    for(var i = 0; i < q.length; i++){ try{ await add(q[i].name, q[i].kind, q[i].lines, q[i].opt); }catch(e){ if(e.message === "auth" || e.message === "nosite") continue; rest.push(q[i]); } }
    put(QK, JSON.stringify(rest));
  }
  function addLater(name, kind, lines, opt){
    var q = queue(); q.push({ name: name, kind: kind, lines: lines, opt: opt || {} }); put(QK, JSON.stringify(q));
    return flush();
  }
  // 漏洩検査の「検査済み」を全員で共有：現場ID → 最新の検査日・済証No.・検知管
  var IK = "genba-insp-v1", IAT = "genba-insp-at";
  function fmtJ(d){ var p = String(d).split("-"); return p.length === 3 ? p[0] + "年" + (+p[1]) + "月" + (+p[2]) + "日" : d; }
  function inspections(){ try{ return JSON.parse(get(IK) || "{}"); }catch(e){ return {}; } }
  async function syncInspections(){
    if(!token()) return inspections();
    await flush().catch(function(){});
    var map = inspections(), since = get(IAT), newest = since;
    for(var p = 1; p <= 30; p++){
      var cs = await gh("/issues/comments?sort=updated&direction=asc&per_page=100&page=" + p + (since ? "&since=" + encodeURIComponent(since) : ""));
      cs.forEach(function(c){
        if(!newest || c.updated_at > newest) newest = c.updated_at;
        var b = String(c.body || ""); if(b.indexOf("【検査】") < 0) return;
        var f = {}; b.split(/\r?\n/).forEach(function(l){ var m = l.match(/^([^：]{1,12})：(.*)$/); if(m) f[m[1]] = m[2].trim(); });
        var id = f["現場ID"], d = f["検査日"]; if(!id || !/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return;
        var o = map[id];
        if(!o || d >= o.last) map[id] = { last: d, prevDate: fmtJ(d), prevNo: f["今回No."] || "", wells: f["検知管"] ? f["検知管"].split("｜") : (o ? o.wells : []), by: f["記入者"] || "" };
      });
      if(cs.length < 100) break;
    }
    put(IK, JSON.stringify(map)); if(newest) put(IAT, newest);
    return map;
  }
  // ---- 共通の部品：台帳・現場名の探し方・方面 ----
  var HOU = [
    ["札幌・道央","札幌,江別,千歳,恵庭,北広島,石狩,当別,新篠津,小樽,余市,倶知安,ニセコ,岩内,共和,仁木,古平,積丹,泊,神恵内,寿都,蘭越,京極,喜茂別,留寿都,真狩,黒松内,島牧,赤井川,岩見沢,栗沢,夕張,美唄,芦別,赤平,三笠,滝川,砂川,歌志内,深川,南幌,奈井江,上砂川,由仁,長沼,栗山,月形,浦臼,新十津川,妹背牛,秩父別,雨竜,北竜,沼田,幌加内,室蘭,苫小牧,登別,伊達,白老,安平,厚真,むかわ,洞爺湖,壮瞥,豊浦"],
    ["函館方面","函館,北斗,七飯,森,八雲,長万部,鹿部,木古内,知内,福島,松前,江差,上ノ国,厚沢部,乙部,奥尻,今金,せたな"],
    ["旭川方面","旭川,士別,名寄,富良野,鷹栖,東神楽,当麻,比布,愛別,上川,東川,美瑛,上富良野,中富良野,南富良野,占冠,和寒,剣淵,下川,美深,音威子府,中川,留萌,増毛,小平,苫前,羽幌,初山別,遠別,天塩,稚内,猿払,浜頓別,中頓別,枝幸,豊富,礼文,利尻,幌延"],
    ["北見方面","北見,網走,紋別,美幌,津別,斜里,清里,小清水,訓子府,置戸,佐呂間,遠軽,湧別,滝上,興部,西興部,雄武,大空"],
    ["釧路方面","釧路,厚岸,浜中,標茶,弟子屈,鶴居,白糠,根室,別海,中標津,標津,羅臼"],
    ["帯広方面","帯広,音更,士幌,上士幌,鹿追,新得,清水,芽室,中札内,更別,大樹,広尾,幕別,池田,豊頃,本別,足寄,陸別,浦幌"],
    ["静内・浦河方面","日高,平取,新冠,新ひだか,静内,浦河,様似,えりも"]
  ];
  function region(a){ if(/^\s*(中央|北|東|白石|豊平|南|西|厚別|手稲|清田)区/.test(String(a||""))) return "札幌市"; var m = String(a||"").replace(/〒?\s*\d{3}-?\d{4}\s*/, "").replace(/^.*?北海道/, "").replace(/^.+?[都府県]/, "").match(/^(?:.+?郡)?(.+?[市町村])/); return m ? m[1] : "地域不明"; }
  function hou(town){ var t = String(town||""); for(var i=0;i<HOU.length;i++){ var ks = HOU[i][1].split(","); for(var j=0;j<ks.length;j++){ if(t === ks[j] || t.indexOf(ks[j]) === 0) return HOU[i][0]; } } return "その他"; }
  // 探すときは、株式会社・空白・全角半角・カタカナひらがなの違いを無視する
  function key(s){ return String(s||"").normalize("NFKC").toLowerCase().replace(/株式会社|有限会社|合同会社|\(株\)|\(有\)/g, "").replace(/[\u30a1-\u30f6]/g, function(c){ return String.fromCharCode(c.charCodeAt(0) - 0x60); }).replace(/[\s・.,、。()\-_|｜]/g, ""); }
  function siteName(s){ return (s.site + (s.fac ? " " + s.fac : "")).replace(/\s+/g, " ").trim(); }
  var SITES = null;
  function sites(){
    if(SITES) return SITES;
    SITES = fetch("./sites.json").then(function(r){ return r.json(); }).then(function(L){ return L.map(function(s){ var name = siteName(s); return { id: s.id, name: name, addr: s.addr || "", hou: hou(region(s.addr)), k: key(name + (s.addr||"")), raw: s }; }); }).catch(function(){ return []; });
    return SITES;
  }
  // 現場名の入力欄に、台帳の候補（最大8件）を出す。onPick(site) で選ばれた現場を返す（台帳にない名前は null）
  function picker(input, box, onPick){
    var hint = function(s){ return s.addr + (s.hou ? "（" + s.hou + "）" : ""); };
    var esc = function(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); };
    input.setAttribute("autocomplete", "off");
    input.addEventListener("input", function(){
      if(onPick) onPick(null);
      var q = key(input.value); if(!q){ box.innerHTML = ""; return; }
      sites().then(function(L){
        var hit = L.filter(function(s){ return s.k.indexOf(q) >= 0; }).slice(0, 8);
        box.innerHTML = hit.length ? hit.map(function(s, k){ return '<button type="button" role="option" data-pk="' + k + '" style="display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;padding:8px 12px;min-height:48px;width:100%;border:1px solid rgba(127,127,127,.45);border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer;margin-top:6px"><b style="font-size:15px">' + esc(s.name) + '</b><span style="font-size:12.5px;opacity:.75">' + esc(hint(s)) + '</span></button>'; }).join("") : '<p style="font-size:12.5px;opacity:.75;margin:6px 2px">台帳に見つかりません。そのまま書けば登録できます</p>';
        box.querySelectorAll("[data-pk]").forEach(function(b){ b.onclick = function(){ var s = hit[+b.dataset.pk]; input.value = s.name; box.innerHTML = ""; if(onPick) onPick(s); input.dispatchEvent(new Event("change")); }; });
      });
    });
  }
  return { region: region, hou: hou, key: key, siteName: siteName, sites: sites, picker: picker, gh: gh,
    add: add, addLater: addLater, flush: flush, list: list, entries: entries, token: token, me: me, inspections: inspections, syncInspections: syncInspections };
})();
