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
  return { add: add, list: list, entries: entries, token: token, me: me };
})();
