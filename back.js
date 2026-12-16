// どの画面にも、上に「← 戻る　画面の名前　メニュー」の1本を出す（ホーム画面から開くとブラウザの戻るがないため）
(function(){
  if(/(^|\/)(index\.html)?$/.test(location.pathname)) return;
  function goBack(){
    if(typeof window.ANM_BACK === "function" && window.ANM_BACK()) return; // 画面の中で戻れるときはそちら
    var same = document.referrer && document.referrer.indexOf(location.origin) === 0;
    if(same && history.length > 1) history.back(); else location.href = "./index.html";
  }
  function add(){
    if(document.querySelector(".anm-backbar")) return;
    var st = document.createElement("style");
    st.textContent = ".anm-backbar{max-width:960px;margin:0 auto;padding:6px 12px 0;display:flex;align-items:center;gap:10px}" +
      ".anm-backbar button,.anm-backbar a{font:inherit;font-size:15px;min-height:44px;display:inline-flex;align-items:center;cursor:pointer;text-decoration:none}" +
      ".anm-backbar button{padding:0 14px;border-radius:999px;border:1px solid rgba(127,127,127,.45);background:transparent;color:inherit;gap:6px;flex:none}" +
      ".anm-backbar .t{flex:1;min-width:0;font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}" +
      ".anm-backbar a{padding:0 4px;color:#1F4E8C;flex:none}@media (prefers-color-scheme: dark){.anm-backbar a{color:#7FA8E0}}";
    document.head.appendChild(st);
    var bar = document.createElement("div"); bar.className = "anm-backbar";
    var b = document.createElement("button"); b.type = "button"; b.textContent = "← 戻る"; b.onclick = goBack;
    var t = document.createElement("span"); t.className = "t"; t.textContent = (document.title || "").replace(/\s*[|｜-].*$/, "");
    var m = document.createElement("a"); m.href = "./index.html"; m.textContent = "メニュー";
    bar.appendChild(b); bar.appendChild(t); bar.appendChild(m);
    document.body.insertBefore(bar, document.body.firstChild);
    // 画面にもともとある「← メニュー」は、上の1本と重なるので隠す
    document.querySelectorAll('a[href="./index.html"],a[href="index.html"]').forEach(function(a){ if(a !== m && /^\s*←/.test(a.textContent || "")){ a.hidden = true; a.style.display = "none"; } });
  }
  if(document.body) add(); else document.addEventListener("DOMContentLoaded", add);
})();
