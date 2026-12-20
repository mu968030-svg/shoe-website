// SoleX store + admin portal. Needs only Node.js (no npm packages).
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = __dirname, DATA = path.join(ROOT, "data"), IMG = path.join(ROOT, "images");
const PORT = process.env.PORT || 3000;
fs.mkdirSync(DATA, { recursive: true }); fs.mkdirSync(IMG, { recursive: true });
let PASS = process.env.ADMIN_PASSWORD;
if (!PASS) { try { PASS = fs.readFileSync(path.join(DATA, "admin-password.txt"), "utf8").trim(); } catch (e) {} }
PASS = PASS || "admin123";
const CATS = ["Running", "Lifestyle", "Basketball", "Training", "Sneakers", "Boots"];
const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch (e) { return d; } };
const wr = (f, v) => { const p = path.join(DATA, f); fs.writeFileSync(p + ".tmp", JSON.stringify(v, null, 2)); fs.renameSync(p + ".tmp", p); };
let products = rd("products.json", []), orders = rd("orders.json", []);
const sessions = new Set(); let fails = [];
const TYPES = { ".html": "text/html; charset=utf-8", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml" };
const IMGEXT = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg" };

const send = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
const body = (req, limit) => new Promise((ok, no) => {
  const a = []; let n = 0;
  let big = false;
  req.on("data", c => { n += c.length; if (big) return; if (n > limit) { big = true; a.length = 0; const e = new Error("That file is too large"); e.code = 413; no(e); } else a.push(c); });
  req.on("end", () => ok(Buffer.concat(a))); req.on("error", no);
});
const jbody = async (req, limit = 50000) => { const raw = await body(req, limit); try { return JSON.parse(raw.toString() || "{}"); } catch (e) { throw new Error("Bad request"); } };
const authed = req => { const m = /(?:^|; )sx_admin=([a-f0-9]+)/.exec(req.headers.cookie || ""); return !!(m && sessions.has(m[1])); };
const str = (v, n) => String(v == null ? "" : v).slice(0, n);
const num = v => Math.max(0, Math.round(Number(v) || 0));
function clean(b, old) {
  const p = Object.assign({}, old || {});
  p.brand = str(b.brand, 40).trim(); p.name = str(b.name, 80).trim();
  p.cat = CATS.includes(b.cat) ? b.cat : "Sneakers";
  p.mrp = num(b.mrp); p.price = num(b.price);
  p.rating = Math.min(5, Math.max(0, Number(b.rating == null ? (p.rating || 4.5) : b.rating) || 4.5));
  p.reviews = str(b.reviews == null ? (p.reviews || "0") : b.reviews, 10);
  p.stock = b.stock !== false; p.active = b.active !== false;
  if (!p.brand || !p.name) throw new Error("Brand and name are required");
  if (!p.price) throw new Error("Enter the selling price");
  if (!p.mrp || p.mrp < p.price) p.mrp = p.price;
  return p;
}
const slug = p => (p.brand + " " + p.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const withDropped = p => { if (p.img) return p; for (const e of ["webp", "png", "jpg", "jpeg"]) { const f = slug(p) + "." + e; if (fs.existsSync(path.join(IMG, f))) return Object.assign({}, p, { img: f }); } return p; };
const dropImg = f => { if (f && /^p\d+-\d+\.\w+$/.test(f)) fs.unlink(path.join(IMG, f), () => {}); };

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, "http://x"), p = u.pathname, m = req.method;
    // ---- public API
    if (p === "/api/products" && m === "GET") return send(res, 200, products.filter(x => x.active).map(withDropped));
    if (p === "/api/orders" && m === "POST") {
      const b = await jbody(req, 20000), c = b.customer || {};
      const items0 = Array.isArray(b.items) ? b.items : [];
      if (!/^SX\d{6}$/.test(String(b.ref || "")) || !items0.length || !str(c.n, 80).trim() || !/^[6-9]\d{9}$/.test(String(c.ph || "")))
        return send(res, 400, { error: "Incomplete order" });
      if (orders.some(x => x.ref === b.ref)) return send(res, 409, { error: "Duplicate order" });
      const o = { ref: str(b.ref, 20), ts: new Date().toISOString(), status: "Placed", pay: str(b.pay, 10), total: num(b.total),
        customer: { n: str(c.n, 80), ph: str(c.ph, 12), em: str(c.em, 100), ad: str(c.ad, 200), ct: str(c.ct, 60), st: str(c.st, 60), pc: str(c.pc, 6) },
        items: (Array.isArray(b.items) ? b.items : []).slice(0, 50).map(i => ({ name: str(i.name, 100), size: num(i.size), qty: num(i.qty), price: num(i.price) })) };
      orders.unshift(o); orders = orders.slice(0, 5000); wr("orders.json", orders); return send(res, 200, { ok: true });
    }
    // ---- admin API
    if (p === "/api/admin/login" && m === "POST") {
      const now = Date.now(); fails = fails.filter(t => now - t < 60000);
      if (fails.length >= 5) return send(res, 429, { error: "Too many attempts. Wait a minute." });
      const b = await jbody(req, 2000), a = crypto.createHash("sha256").update(String(b.password || "")).digest(), z = crypto.createHash("sha256").update(PASS).digest();
      if (!crypto.timingSafeEqual(a, z)) { fails.push(now); return send(res, 401, { error: "Wrong password" }); }
      const t = crypto.randomBytes(24).toString("hex"); sessions.add(t);
      res.setHeader("Set-Cookie", "sx_admin=" + t + "; HttpOnly; SameSite=Strict; Path=/");
      return send(res, 200, { ok: true });
    }
    if (p.startsWith("/api/admin/")) {
      if (!authed(req)) return send(res, 401, { error: "Please log in" });
      if (p === "/api/admin/products" && m === "GET") return send(res, 200, products);
      if (p === "/api/admin/products" && m === "POST") {
        const n = clean(await jbody(req)); n.id = products.reduce((a, x) => Math.max(a, x.id), 0) + 1; n.img = "";
        products.push(n); wr("products.json", products); return send(res, 200, n);
      }
      let mm = /^\/api\/admin\/products\/(\d+)$/.exec(p);
      if (mm) {
        const i = products.findIndex(x => x.id === +mm[1]); if (i < 0) return send(res, 404, { error: "Not found" });
        if (m === "PUT") { products[i] = clean(await jbody(req), products[i]); wr("products.json", products); return send(res, 200, products[i]); }
        if (m === "DELETE") { dropImg(products[i].img); products.splice(i, 1); wr("products.json", products); return send(res, 200, { ok: true }); }
      }
      if (p === "/api/admin/upload" && m === "POST") {
        const pr = products.find(x => x.id === +u.searchParams.get("id")); if (!pr) return send(res, 404, { error: "Product not found" });
        const ext = IMGEXT[(req.headers["content-type"] || "").split(";")[0]]; if (!ext) return send(res, 400, { error: "Use a JPG, PNG or WebP image" });
        const buf = await body(req, 8 * 1024 * 1024); if (buf.length < 100) return send(res, 400, { error: "Empty image" });
        const name = "p" + pr.id + "-" + Date.now() + "." + ext; fs.writeFileSync(path.join(IMG, name), buf);
        dropImg(pr.img); pr.img = name; wr("products.json", products); return send(res, 200, { img: name });
      }
      if (p === "/api/admin/photo" && m === "DELETE") {
        const pr = products.find(x => x.id === +u.searchParams.get("id")); if (!pr) return send(res, 404, { error: "Product not found" });
        dropImg(pr.img); pr.img = ""; wr("products.json", products); return send(res, 200, { ok: true });
      }
      if (p === "/api/admin/orders" && m === "GET") return send(res, 200, orders);
      mm = /^\/api\/admin\/orders\/([\w-]+)$/.exec(p);
      if (mm && m === "PUT") {
        const o = orders.find(x => x.ref === mm[1]); if (!o) return send(res, 404, { error: "Not found" });
        const b = await jbody(req, 500); if (["Placed", "Packed", "Shipped", "Out for delivery", "Delivered", "Cancelled"].includes(b.status)) o.status = b.status;
        wr("orders.json", orders); return send(res, 200, o);
      }
      return send(res, 404, { error: "Not found" });
    }
    // ---- static files (only the store, admin page and images)
    let f = null;
    if (p === "/" || p === "/index.html") f = path.join(ROOT, "index.html");
    else if (p === "/admin" || p === "/admin.html") f = path.join(ROOT, "admin.html");
    else if (/^\/images\/[\w.-]+$/.test(p)) f = path.join(IMG, p.slice(8));
    if (!f) { res.writeHead(404); return res.end("Not found"); }
    fs.readFile(f, (e, d) => {
      if (e) { res.writeHead(404); return res.end("Not found"); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-cache" }); res.end(d);
    });
  } catch (e) { send(res, e.code === 413 ? 413 : 400, { error: e.message || "Error" }); }
}).listen(PORT, "127.0.0.1", () => {
  console.log("Store:  http://localhost:" + PORT + "\nAdmin:  http://localhost:" + PORT + "/admin   (Ctrl+C to stop)");
  if (PASS === "admin123") console.log("WARNING: admin password is still 'admin123'. Change it in data/admin-password.txt");
});
