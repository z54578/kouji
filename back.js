// どの画面にも「← 1つ前に戻る」を付ける（ホーム画面から開くとブラウザの戻るがないため）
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
    st.textContent = ".anm-backbar{max-width:960px;margin:0 auto;padding:6px 12px 0;display:flex}" +
      ".anm-backbar button{font:inherit;font-size:15px;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(127,127,127,.45);background:transparent;color:inherit;display:inline-flex;align-items:center;gap:6px;cursor:pointer}";
    document.head.appendChild(st);
    var bar = document.createElement("div"); bar.className = "anm-backbar";
    var b = document.createElement("button"); b.type = "button"; b.textContent = "← 1つ前に戻る"; b.onclick = goBack;
    bar.appendChild(b);
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if(document.body) add(); else document.addEventListener("DOMContentLoaded", add);
})();
