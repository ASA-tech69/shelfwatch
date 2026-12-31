// Sends mixed requests. Run: node scripts/traffic.js 180   (seconds)
const url = 'http://localhost:3000';
const end = Date.now() + (Number(process.argv[2]) || 120) * 1000;
const post = (body) => fetch(`${url}/loans`, { method: 'POST',
  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const pick = (n) => 1 + Math.floor(Math.random() * n);

(async () => {
  const seen = {};
  while (Date.now() < end) {
    const r = Math.random();
    const res = r < 0.35 ? await post({ bookId: pick(3), reader: 'demo' })
      : r < 0.60 ? await fetch(`${url}/loans/${pick(60)}`, { method: 'DELETE' })
      : r < 0.75 ? await fetch(`${url}/books`)
      : r < 0.82 ? await post({ bookId: 99 })
      : r < 0.92 ? await fetch(`${url}/demo/error`)
      : await fetch(`${url}/demo/slow`);
    seen[res.status] = (seen[res.status] || 0) + 1;
    await new Promise((ok) => setTimeout(ok, 150));
  }
  console.log('Responses by status:', seen);
})();
