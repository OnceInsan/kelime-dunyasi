// İnternetsiz çalışma (ana ekrandan açılan oyun, PWA). Önce ağ: bağlantı varsa her açılışta en yeni dosyalar gelir ve
// saklanır; bağlantı yoksa saklanan sürüm açılır. İlerleme bundan ayrı, tarayıcının kendi kaydında (localStorage).
const SAKLA = "nebileyim-ben-v2";
const DOSYALAR = ["./", "index.html", "style.css", "bulmacalar.js", "bulmaca.js", "oyun.js", "manifest.webmanifest",
  "simge/simge-192.png", "simge/simge-512.png", "simge/simge-maskable-512.png", "simge/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(SAKLA).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SAKLA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // cache: "no-cache": telefonun kendi hafızasına bakmadan sunucuya sorar (GitHub sayfaları 10 dakika hafızada tutturuyor;
  // 2026-12-16 yeni ad, yayından 2 dakika sonra açılan oyunda görünmedi). Değişmemişse sunucu kısa bir "aynı" yanıtı verir.
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => {
    if (r.ok) { const kopya = r.clone(); caches.open(SAKLA).then(c => c.put(e.request, kopya)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
