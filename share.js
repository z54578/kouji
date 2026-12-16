// みんなで共有するデータ（車両の記録・棚卸しなど）。
// 中身は非公開リポジトリ z54578/anken の Issue（ラベル「共有データ」、題名「共有データ：キー」）の本文に JSON で置く。
// 項目ごとに「いつ・誰が」変えたかを持ち、あとから変えたほうが勝つ。トークンがない端末は今までどおり端末の中だけに保存。
window.ANM_SHARE = (function(){
  var API = "https://api.github.com/repos/z54578/anken", LABEL = "共有データ", SEP = "\t";
  var get = function(k){ try{ return localStorage.getItem(k) || ""; }catch(e){ return ""; } };
  var put = function(k, v){ try{ localStorage.setItem(k, v); }catch(e){} };
  var token = function(){ return get("anken-token"); };
  var me = function(){ return get("anm-name") || "（名前未登録）"; };
  var cfg = {}, timers = {}, busy = {}, lastErr = null;

  async function gh(path, opt){
    opt = opt || {};
    var r = await fetch(API + path, { method: opt.method || "GET", cache: "no-store",
      headers: { "Authorization": "Bearer " + token(), "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: opt.body ? JSON.stringify(opt.body) : undefined });
    if(r.status === 401 || r.status === 403 || r.status === 404){ var er = new Error("auth"); er.code = r.status; er.step = (opt.method || "GET") + " " + path.split("?")[0]; try{ er.detail = (await r.json()).message || ""; }catch(x){} lastErr = er; throw er; }
    if(!r.ok) throw new Error("http " + r.status);
    return r.status === 204 ? null : r.json();
  }
  // 入れ子のデータ ⇔ 「a\tb\tc」形式の平らなデータ
  function flat(o, skip, pre, out){
    out = out || {}; pre = pre || "";
    Object.keys(o || {}).forEach(function(k){
      if(!pre && skip && skip.indexOf(k) >= 0) return;
      var v = o[k], p = pre ? pre + SEP + k : k;
      if(v && typeof v === "object" && !Array.isArray(v)) flat(v, skip, p, out); else out[p] = v == null ? "" : String(v);
    });
    return out;
  }
  function deep(f){
    var o = {};
    Object.keys(f).forEach(function(p){ var a = p.split(SEP), c = o; for(var i = 0; i < a.length - 1; i++){ if(typeof c[a[i]] !== "object") c[a[i]] = {}; c = c[a[i]]; } c[a[a.length-1]] = f[p]; });
    return o;
  }
  function st(key){ try{ var s = JSON.parse(get("sh-" + key)); if(s && s.base) return s; }catch(e){} return {base:{}, pend:{}, n:0}; }
  function save(key, s){ put("sh-" + key, JSON.stringify(s)); }

  // 画面の右下に小さく状態を出す
  var pill;
  function show(t, ok){
    if(!document.body) return;
    if(!pill){ pill = document.createElement("div"); pill.style.cssText = "position:fixed;right:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:9999;font:700 12px/1.4 'BIZ UDPGothic',sans-serif;padding:6px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.18);transition:opacity .3s;pointer-events:none"; document.body.appendChild(pill); }
    pill.textContent = t; pill.style.background = ok ? "#1F7A4D" : "#B4560E"; pill.style.color = "#fff"; pill.style.opacity = "1";
    clearTimeout(pill._t); pill._t = setTimeout(function(){ pill.style.opacity = "0"; }, ok ? 1800 : 8000);
  }

  async function issueOf(key){
    var n = +get("sh-n-" + key); if(n) return n;
    var x = null;   // 100件をこえても見つかるように、ページをめくって探す
    for(var pg = 1; pg <= 10 && !x; pg++){
      var is = await gh("/issues?state=open&labels=" + encodeURIComponent(LABEL) + "&per_page=100&page=" + pg);
      x = is.filter(function(i){ return i.title === "共有データ：" + key; })[0];
      if(is.length < 100) break;
    }
    if(x){ put("sh-n-" + key, String(x.number)); return x.number; }
    return 0;
  }
  async function pull(key){
    var n = await issueOf(key); if(!n) return {n:0, d:{}};
    var is; try{ is = await gh("/issues/" + n); }catch(e){ if(e.message === "auth"){ put("sh-n-" + key, ""); } throw e; }
    var m = (is.body || "").match(/```json\n([\s\S]*?)\n```/);
    return {n:n, d: m ? (JSON.parse(m[1]).d || {}) : {}};
  }
  function body(key, d){
    return "アプリの「" + (cfg[key] && cfg[key].name || key) + "」の共有データです。アプリから入力してください（ここは直接書きかえないでください）。\n\n```json\n" + JSON.stringify({d:d}) + "\n```";
  }
  // 手元で変えた項目を送る。送る直前に最新を読み、項目ごとに新しいほうを残す
  async function push(key){
    if(!token() || busy[key]) return;
    var s = st(key); if(!Object.keys(s.pend).length) return;
    busy[key] = 1; show("共有中…", true);
    try{
      var r = await pull(key), d = r.d;
      Object.keys(s.pend).forEach(function(p){ var x = s.pend[p]; if(!d[p] || (d[p].t || 0) <= x.t) d[p] = {v:x.v, t:x.t, by:me()}; });
      if(r.n) await gh("/issues/" + r.n, {method:"PATCH", body:{body:body(key, d)}});
      else {
        try{ await gh("/labels", {method:"POST", body:{name:LABEL, color:"1F7A4D"}}); }catch(e){}
        var ni = await gh("/issues", {method:"POST", body:{title:"共有データ：" + key, labels:[LABEL], body:body(key, d)}}); put("sh-n-" + key, String(ni.number));
      }
      var s2 = st(key);   // 送っている間に増えた変更は残す
      Object.keys(s.pend).forEach(function(p){ if(s2.pend[p] && s2.pend[p].t === s.pend[p].t) delete s2.pend[p]; });
      Object.keys(d).forEach(function(p){ if(!s2.pend[p]) s2.base[p] = d[p].v; });
      save(key, s2); apply(key, s2);
      show("共有しました", true);
    }catch(e){ show(e.message === "auth" ? "トークンが使えないので、この端末だけに保存（" + (e.code === 401 ? "トークンが無効・期限切れ" : e.code === 403 ? "書き込みの権限がない" : "案件リポジトリが見えない") + "：" + e.code + "）" : "電波が弱いので、あとで共有します", false); }
    busy[key] = 0;
    if(Object.keys(st(key).pend).length) schedule(key, 8000);
  }
  function schedule(key, ms){ clearTimeout(timers[key]); timers[key] = setTimeout(function(){ push(key); }, ms || 1500); }
  // 共有の値を画面のデータに戻す（手元でまだ送っていない項目は手元のまま）
  function apply(key, s){
    var c = cfg[key]; if(!c) return;
    var cur = flat(c.get(), c.skip), next = {}, ch = false;
    Object.keys(s.base).forEach(function(p){ next[p] = s.base[p]; });
    Object.keys(s.pend).forEach(function(p){ next[p] = s.pend[p].v; });
    Object.keys(cur).forEach(function(p){ if(!(p in next)) next[p] = cur[p]; });
    Object.keys(next).forEach(function(p){ if(cur[p] !== next[p]) ch = true; });
    if(ch) c.set(deep(next));
  }

  return {
    // 画面を開いたとき：key、名前、今のデータを返す get、共有の中身を受け取って画面を描き直す set、共有しない一番上の項目 skip
    use: async function(key, o){
      cfg[key] = o;
      var s = st(key), cur = flat(o.get(), o.skip);
      if(!s.n){   // この端末で初めて：今あるデータを「手元の変更」として送る
        Object.keys(cur).forEach(function(p){ if(cur[p] !== "") s.pend[p] = {v:cur[p], t:1}; });
        s.n = 1; save(key, s);
      }
      if(!token()) return;
      try{
        var r = await pull(key);
        s = st(key);
        Object.keys(r.d).forEach(function(p){ if(!s.pend[p] || (r.d[p].t || 0) > s.pend[p].t){ s.base[p] = r.d[p].v; delete s.pend[p]; } });
        save(key, s); apply(key, s);
        if(Object.keys(s.pend).length) schedule(key, 500);
      }catch(e){ if(e.message === "auth") show("トークンが使えないので、この端末だけに保存", false); }
    },
    // 入力したとき：前と違う項目だけ「手元の変更」にして、少し待ってから送る
    changed: function(key){
      var c = cfg[key]; if(!c) return;
      var s = st(key), cur = flat(c.get(), c.skip), now = Date.now();
      Object.keys(cur).forEach(function(p){
        var was = s.pend[p] ? s.pend[p].v : (p in s.base ? s.base[p] : "");
        if(cur[p] !== was) s.pend[p] = {v:cur[p], t:now};
      });
      save(key, s);
      if(token()) schedule(key);
    },
    // 案件リポジトリへの読み書き（運行日誌などで使う）
    gh: gh, hasToken: function(){ return !!token(); }, lastError: function(){ return lastErr ? {code:lastErr.code, step:lastErr.step, detail:lastErr.detail} : null; },
    // 項目ごとの「誰が・いつ」（表示用）
    who: async function(key){ try{ return (await pull(key)).d; }catch(e){ return {}; } }
  };
})();
