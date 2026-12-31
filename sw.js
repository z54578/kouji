// アプリを更新したときは、この番号を1つ上げてください（例：v1 → v2）
const CACHE = "koujika-tools-v374";
const FILES = ["./", "./index.html", "./eigyo.html", "./tehai.html", "./keisan.html", "./pc.html", "./thread.html", "./cut.html", "./weld.html", "./foam.html", "./foam-set.html", "./foam-unit.html", "./resin.html", "./sump-hole.html", "./materials.html", "./zfile.html", "./near-data.js", "./share.js", "./tokico-ga-1.jpg", "./tokico-ga-2.jpg", "./tatsuno-6m.jpg", "./tatsuno-6m-foot.jpg", "./foam-dim-unit.jpg", "./foam-dim-anchor.jpg", "./foam-dim-piping.jpg", "./foam-dim-head.jpg", "./foam-dim-headcase.jpg", "./gyomu.html", "./leak.html", "./teiki.js", "./teiki-pdf.html", "./mitsumori.html", "./manhole.html", "./mitsumori.js", "./leak-set.html", "./leak-admin.html", "./leak-list.html", "./remote-meter.html", "./kentei.html", "./schedule.html", "./apple-touch-icon-yotei.png", "./icon-yotei-512.png", "./icon-yotei-192.png", "./schedule.webmanifest", "./renraku.html", "./koji.html", "./fuyu.html", "./shobo.html", "./shobo-form-asahikawa.png", "./shobo-form-hakodate.png", "./shobo-form-henko5.png", "./shobo-form-henkokari72.png", "./shobo-form-kitami.png", "./shobo-form-meisai4ri-1.png", "./shobo-form-meisai4ri-2.png", "./shobo-form-sapporo.png", "./shobo-form-tomakomai.png", "./shobo-form-iwamizawa.png", "./shobo-form-tokachi.png", "./shobo-form-otaru.png", "./shobo-form-chitose.png", "./shobo-form-ishikari.png", "./shobo-form-kitahiroshima.png", "./shobo-form-ebetsu.png", "./shobo-form-noboribetsu.png", "./shobo-form-eniwa.png", "./shobo-form-muroran.png", "./shobo-form-yubari.png", "./shobo-form-nayoro.png", "./shobo-form-kitashiribeshi.png", "./shobo-form-nishiiburi.png", "./shobo-form-iburitobu.png", "./shobo-form-hidakachubu.png", "./shobo-form-minamioshima.png", "./shobo-form-minamisorachi.png", "./shobo-form-shiraoi.png", "./shobo-form-yotei.png", "./shobo-form-hidakatobu.png", "./shobo-form-bibai.png", "./shobo-form-abashiri.png", "./shobo-form-iwanai.png", "./shobo-form-takikawa.png", "./shobo-form-yakumo.png", "./shobo-form-rumoi.png", "./shobo-form-furano.png", "./shobo-form-nemurohokubu.png", "./shobo-form-mikasa.png", "./shobo-form-kushirotobu.png", "./shobo-form-engaru.png", "./shobo-form-shari.png", "./shobo-form-nemuro.png", "./shobo-form-wakkanai.png", "./shobo-form-mombetsu.png", "./shobo-form-sunagawa.png", "./shobo-form-shibetsu.png", "./shobo-form-bihoro.png", "./shobo-form-mori.png", "./shobo-form-oshamambe.png", "./shobo-form-oshimaseibu.png", "./shobo-setsumei-01.jpg", "./shobo-setsumei-02.jpg", "./shobo-setsumei-03.jpg", "./shobo-setsumei-04.jpg", "./shobo-setsumei-05.jpg", "./shobo-setsumei-06.jpg", "./shobo-setsumei-07.jpg", "./shobo-setsumei-08.jpg", "./shobo-setsumei-09.jpg", "./shobo-setsumei-10.jpg", "./shobo-setsumei-11.jpg", "./shobo-tcoat-01.jpg", "./shobo-tcoat-02.jpg", "./shobo-tcoat-03.jpg", "./shobo-tcoat-04.jpg", "./shobo-tcoat-05.jpg", "./shobo-anm_logo.png", "./renraku-2027.json", "./checklist.html", "./accident.html", "./vehicle.html", "./gen-load.html", "./sites.json", "./muni-geo.json", "./schedule.json", "./map-kuribayashi.jpg", "./map-kuribayashi.svg", "./map-igarashi.jpg", "./map-igarashi.svg", "./map-ascent.svg", "./map-yakumo.svg", "./map-otoshibe.svg", "./map-sawara.svg", "./map-kudo.svg", "./map-shikabe.svg", "./map-wakimoto.svg", "./map-nakanokawa.svg", "./map-ainosato-duplex.svg", "./map-yubetsu-baro.svg", "./map-konomi2.svg", "./map-crea-asahigaoka.svg", "./map-yamaguchi-juki.svg", "./map-iwamizawa-taiikukan.svg", "./map-crea-nishioka.svg", "./map-nayoro-dokan.svg", "./map-hokusho-nayoro.svg", "./map-maruyama-heidens.svg", "./map-kita27-heidens.svg", "./map-urahoro-haiso.svg", "./map-laketoya.svg", "./map-iwaseki-sunagawa.svg", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", e => {
  // 1つのファイルが無くても、ほかは保存できるように1つずつ入れる
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: "reload"})).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== "anm-fonts").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // 案件（GitHub の API）は、スマホに残さずそのまま通す
  if (new URL(e.request.url).hostname === "api.github.com") return;
  // 読み取りの部品と文字のデータ（大きい）はブラウザに任せる
  if (/(^|\.)(jsdelivr\.net|projectnaptha\.com|cdnjs\.cloudflare\.com)$/.test(new URL(e.request.url).hostname)) return;
  // 動画とPDFは大きいので、スマホに残さずそのまま通す（動画の途中から再生も効くように）
  if (/\.(mp4|pdf)$/i.test(new URL(e.request.url).pathname)) return;
  // 文字（フォント）は一度取ったらスマホに残して、電波がなくても使う
  if (/fonts\.(googleapis|gstatic)\.com$/.test(new URL(e.request.url).hostname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open("anm-fonts").then(x => x.put(e.request, c)); return res; })));
    return;
  }
  e.respondWith(
    // ページ（html）とsites.jsonは、ブラウザの一時保存を使わず毎回いちばん新しいものを取りに行く
    fetch((e.request.mode === "navigate" || /\.(html|json)$/.test(new URL(e.request.url).pathname)) ? new Request(e.request.url, {cache: "no-store", credentials: "same-origin"}) : e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("./index.html")))
  );
});
