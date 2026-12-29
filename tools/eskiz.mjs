// Клікабельний ескіз «Було / Стане» однією командою:  npm run eskiz -- /куди/зібрати [--shots]
// «Було»: гра з origin/main. «Стане»: ваша гілка. Екрани, варіанти й назва: tools/eskiz/ekrany.js.
// Гра в ескізі тестова: справжньої бази немає, випадкове однакове в обох версіях, тож котики ті самі.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../.."), HERE = join(ROOT, "tools/eskiz"), args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith("--")); if (!out) throw new Error("Куди зібрати? Приклад: npm run eskiz -- /tmp/eskiz --shots");
const OUT = resolve(out), read = (f) => readFileSync(f, "utf8"), esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
if (existsSync(OUT) && readdirSync(OUT).length && !existsSync(join(OUT, ".eskiz"))) throw new Error(`Тека ${OUT} не порожня, і це не ескіз. Оберіть іншу.`);
const cfg = await import(join(HERE, "ekrany.js"));

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, ".eskiz"), "");
const work = join(tmpdir(), "eskiz-" + process.pid); mkdirSync(join(work, "main"), { recursive: true });
execFileSync("sh", ["-c", 'git -C "$1" archive origin/main site | tar x -C "$2"', "sh", ROOT, join(work, "main")]);

function change(file, from, to) { const s = read(file), n = s.split(from).length - 1; if (n !== 1) throw new Error(`${file}: шукали рядок один раз, знайшли ${n}: ${from}`); writeFileSync(file, s.replace(from, () => to)); }
for (const [name, src] of [["old", join(work, "main/site")], ["new", join(ROOT, "site")]]) {
  const dir = join(work, name), js = (f) => join(dir, "js", f); cpSync(src, dir, { recursive: true });
  writeFileSync(js("config.js"), "export const firebaseConfig = null;\n");
  // Значок Google з чужого сервера в ескізі не відкриється
  writeFileSync(js("account.js"), read(js("account.js")).replace(/h\("img", \{ src: "https:\/\/www\.gstatic[^}]*\}\), /, ""));
  for (const [file, from, to, only] of cfg.patches ?? []) if (!only || only === name) change(join(dir, file), from, to);
  cpSync(HERE, js("eskiz"), { recursive: true });
  writeFileSync(js("all.js"), 'import "./app.js";\nimport "./eskiz/u-gri.js";\n');
  mkdirSync(join(OUT, name));
  execFileSync("npx", ["--yes", "esbuild@0.25.12", js("all.js"), "--bundle", "--format=esm", "--minify", "--charset=utf8", "--external:./store-firebase.js", "--outfile=" + join(OUT, name, "app.js")], { stdio: ["ignore", "ignore", "inherit"] });
  const start = `<script>{ let q = +new URLSearchParams(location.search).get("seed") || 7; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; crypto.getRandomValues = (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 4294967295); return a; }; const raf = requestAnimationFrame.bind(window); let off = false, wait = []; window.requestAnimationFrame = (f) => (off ? (wait.push(f), 0) : raf(f)); window.pause = (yes) => { off = yes; if (!yes) { const w = wait; wait = []; w.forEach((f) => raf(f)); } }; }</script>`;
  const html = read(join(dir, "index.html")).replace(/<script>if \(!new URLSearchParams.*?<\/script>\n?/s, "").replace(/<link rel="(manifest|modulepreload|icon|apple-touch-icon)"[^>]*>\n?/g, "").replace(/<meta property="og:[^>]*>\n?/g, "")
    .replace(/<script type="module"[^>]*><\/script>/g, "").replace("<head>", "<head>" + start).replace("</body>", '<script type="module" src="app.js"></script></body>');
  if (!html.includes("window.pause") || html.split('type="module"').length !== 2) throw new Error("index.html змінився: онови tools/eskiz.mjs");
  writeFileSync(join(OUT, name, "game.html"), html);
  writeFileSync(join(OUT, name, "style.css"), read(join(dir, "style.css")).replaceAll("url(fonts/", "url(../fonts/"));
  if (name === "new") for (const d of ["fonts", "sounds"]) cpSync(join(dir, d), join(OUT, d), { recursive: true, filter: (f) => !/\.(md|txt)$/.test(f) });
}
const press = (on) => `aria-pressed="${on}"`, variants = cfg.variants ?? [];
writeFileSync(join(OUT, "index.html"), read(join(HERE, "storinka.html")).replaceAll("{{title}}", esc(cfg.title))
  .replace("{{screens}}", cfg.screens.map(([id, name], i) => `<button data-go="${esc(id)}" ${press(i === 0)}>${esc(name)}</button>`).join(""))
  .replace("{{variants}}", variants.map((name, i) => `<button data-b="${i + 1}" ${press(i === 0)}>${i + 1} ${esc(name)}</button>`).join(""))
  .replace("{{on}}", JSON.stringify(cfg.variantsOn ?? cfg.screens.map(([id]) => id)).replaceAll("<", "\\u003c")));
rmSync(work, { recursive: true, force: true });
const files = readdirSync(OUT, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== ".eskiz").map((f) => join(f.parentPath, f.name).slice(OUT.length + 1)).sort();
console.log(`Зібрано: ${OUT}, файлів ${files.length}\n${JSON.stringify(files.map((f) => ({ as: f, path: join(OUT, f) })))}`);

if (args.includes("--shots")) {
  const { launch } = await import("puppeteer-core"), types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
  const server = createServer((q, r) => { const f = join(OUT, decodeURIComponent(new URL(q.url, "http://x").pathname).replace(/\/$/, "/index.html")); if (!f.startsWith(OUT) || !existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f)); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const browser = await launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--no-sandbox"] }), dir = join(ROOT, "shots/eskiz"), errors = []; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  for (const [width, height] of [[360, 760], [390, 844], [1280, 800]]) for (const [id] of cfg.screens) {
    const page = await browser.newPage(); page.on("pageerror", (e) => errors.push(`${width} ${id}: ${e.message}`)); await page.setViewport({ width, height });
    await page.goto(`http://127.0.0.1:${server.address().port}/`); if (id !== cfg.screens[0][0]) await page.click(`[data-go="${id}"]`);
    await new Promise((r) => setTimeout(r, cfg.wait ?? 7000));
    for (const v of ["old", "new"]) { await page.click(`[data-v="${v}"]`); await new Promise((r) => setTimeout(r, 700)); await page.screenshot({ path: join(dir, `${width}-${id}-${v === "old" ? "bulo" : "stane"}.png`) }); }
    await page.close();
  }
  await browser.close(); server.close();
  console.log(`Знімки: ${dir}`); if (errors.length) { console.error("Помилки в грі:\n" + errors.join("\n")); process.exitCode = 1; }
}
