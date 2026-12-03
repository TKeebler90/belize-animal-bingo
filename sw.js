const CACHE = "belize-animal-bingo-v1";
const ASSETS = ["./", "index.html", "style.css", "app.js", "animals.js", "manifest.webmanifest", "icon.png", "images/agouti.jpg", "images/angelfish.jpg", "images/aracari.jpg", "images/barracuda.jpg", "images/basilisk.jpg", "images/boa.jpg", "images/coati.jpg", "images/coral-snake.jpg", "images/crocodile.jpg", "images/eagle-ray.jpg", "images/fer-de-lance.jpg", "images/frigatebird.jpg", "images/fruit-bat.jpg", "images/hermit-crab.jpg", "images/howler.jpg", "images/hummingbird.jpg", "images/iguana.jpg", "images/jaguar.jpg", "images/kinkajou.jpg", "images/leafcutter.jpg", "images/lionfish.jpg", "images/macaw.jpg", "images/manatee.jpg", "images/manowar.jpg", "images/morpho.jpg", "images/nurse-shark.jpg", "images/oropendola.jpg", "images/poison-frog.jpg", "images/red-eyed-frog.jpg", "images/scorpion.jpg", "images/spider-monkey.jpg", "images/stingray.jpg", "images/tapir.jpg", "images/tarantula.jpg", "images/toucan.jpg", "images/turtle.jpg", "images/urchin.jpg"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return res;
  }).catch(() => caches.match("index.html"))));
});
