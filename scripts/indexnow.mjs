// Tells Bing (and the other IndexNow engines: Yandex, Seznam, Naver…) which
// movento.dev pages are new or changed, so they crawl them within hours.
// Usage: node scripts/indexnow.mjs            → every URL in the live sitemap
//        node scripts/indexnow.mjs /fr/x /en/y → only those paths
// The key is public by design: IndexNow checks that https://movento.dev/<key>.txt
// holds it, which proves we own the site.
const KEY = "73cdcb952d4240fc9f1c1fa7a0203696";
const SITE = "https://movento.dev";
const args = process.argv.slice(2);
const urls = args.length
  ? args.map((p) => (p.startsWith("http") ? p : SITE + p))
  : [...(await (await fetch(`${SITE}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: "movento.dev", key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls }),
});
console.log(`IndexNow: ${urls.length} URLs → HTTP ${res.status} ${await res.text()}`);
