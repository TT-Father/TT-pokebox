// 가족 포켓몬고 도감: 인터넷이 없어도 열리게 하는 파일 (index.html과 같은 폴더에 두세요)
const SHELL = "ttdex-shell-v1", IMGS = "ttdex-img-v1", MAX_IMGS = 400;
const FB = "https://www.gstatic.com/firebasejs/12.11.0/";
const PRE = ["./", FB + "firebase-app.js", FB + "firebase-auth.js", FB + "firebase-firestore.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL).then(c => Promise.allSettled(PRE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ttdex-") && k !== SHELL && k !== IMGS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 화면 파일: 항상 최신을 먼저 받고, 안 되면 저장된 것을 사용
async function page(req) {
  const c = await caches.open(SHELL);
  try {
    const res = await fetch(req, { signal: AbortSignal.timeout(6000) });
    if (res.ok) await c.put("./", res.clone());
    return res;
  } catch { return (await c.match("./")) || Response.error(); }
}
async function cacheFirst(req, name, max) {
  const c = await caches.open(name), hit = await c.match(req.url);
  if (hit) return hit;
  const res = await fetch(req.url, { mode: "cors", credentials: "omit" });
  if (res.ok) {
    await c.put(req.url, res.clone()).catch(() => {});
    if (max) { const ks = await c.keys(); if (ks.length > max) await Promise.all(ks.slice(0, ks.length - max).map(k => c.delete(k))); }
  }
  return res;
}
self.addEventListener("fetch", e => {
  const u = e.request.url, scope = self.registration.scope;
  if (e.request.method !== "GET") return;
  if (e.request.mode === "navigate" && (u.split(/[?#]/)[0] === scope || u.split(/[?#]/)[0] === scope + "index.html")) e.respondWith(page(e.request));
  else if (u.startsWith(FB)) e.respondWith(cacheFirst(e.request, SHELL));
  else if (u.startsWith("https://raw.githubusercontent.com/PokeAPI/sprites/")) e.respondWith(cacheFirst(e.request, IMGS, MAX_IMGS).catch(() => Response.error()));
});
