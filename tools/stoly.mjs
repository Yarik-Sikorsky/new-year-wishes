// Прибирання пробних столів. Запускає лише власник бази в Google Cloud Shell. До сайту не входить.
//   node stoly.mjs                          показати список, нічого не змінювати
//   node stoly.mjs --vydalyty               зберегти копію й видалити позначені «тест» (спершу перепитає)
//   ... --shche=3,7   видалити ще й ці номери зі списку      ... --lyshyty=2   цей номер не чіпати
import { Firestore, Timestamp } from "@google-cloud/firestore";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const LIST = "stoly.json";
const db = new Firestore({ projectId: process.env.PROJECT ?? "new-year-wishes-7956e" });
const EDGE = Date.parse(process.env.EDGE ?? "2026-12-29T00:00:00+02:00"); // створене раніше: тест
const NEW_YEAR = [Date.parse("2026-12-31T10:00:00Z"), Date.parse("2027-01-01T12:00:00Z")]; // шапка відкривається не тоді: репетиція
const args = process.argv.slice(2), numbers = (name) => (args.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? "").split(",").filter(Boolean).map(Number);
const when = (ms) => (Number.isFinite(ms) ? new Date(ms).toLocaleString("uk-UA", { timeZone: "Europe/Kiev", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "?");
const count = async (ref) => (await ref.count().get()).data().count;

async function list() {
  const found = [];
  for (const ref of await db.collection("rooms").listDocuments()) {
    const d = await ref.get(), raw = d.data() ?? {}, r = { ...raw, drawAt: raw.drawAt?.toMillis?.() ?? raw.drawAt }, made = d.createTime?.toMillis() ?? null;
    const reason = !d.exists ? "залишки без столу" : made < EDGE ? "до 29.12" : !Number.isFinite(r.drawAt) ? "" : !(r.drawAt >= NEW_YEAR[0] && r.drawAt <= NEW_YEAR[1]) ? "репетиція" : "";
    found.push({ id: ref.id, title: r.title ?? "", owner: r.ownerId ?? null, made, drawAt: r.drawAt ?? null, people: await count(ref.collection("participants")), wishes: await count(ref.collection("cards")), reason });
  }
  found.sort((a, b) => (a.made ?? 0) - (b.made ?? 0));
  const testers = new Set(found.filter((r) => r.reason && r.owner).map((r) => r.owner));
  found.forEach((r, i) => { r.n = i + 1; r.same = !r.reason && testers.has(r.owner); });
  writeFileSync(LIST, JSON.stringify(found, null, 1));
  const line = (r) => `${String(r.n).padStart(3)}. ${JSON.stringify(r.title).slice(0, 42)} | створено ${when(r.made)} | шапка ${when(r.drawAt)} | людей ${r.people} | побажань ${r.wishes}${r.id && r.made && !Number.isFinite(r.drawAt) ? " | ЧАС НЕ ПРОЧИТАНО" : ""}${r.reason ? ` | ${r.reason}` : r.same ? " | накрив той, хто робив і тести" : ""}`;
  const test = found.filter((r) => r.reason), stay = found.filter((r) => !r.reason);
  console.log(`\nТЕСТ, пропоную видалити: ${test.length}`); test.forEach((r) => console.log(line(r)));
  console.log(`\nЛИШАЄТЬСЯ: ${stay.length}`); stay.forEach((r) => console.log(line(r)));
  console.log("\nНічого не видалено. Скопіюйте цей список у чат «Безпека».");
}

const plain = (v) => (v instanceof Timestamp ? { time: v.toDate().toISOString() } : v);
async function copy(ref) {
  const d = await ref.get(), out = { path: ref.path, data: d.exists ? Object.fromEntries(Object.entries(d.data()).map(([k, v]) => [k, plain(v)])) : null, inside: [] };
  for (const c of await ref.listCollections()) for (const r of await c.listDocuments()) out.inside.push(await copy(r));
  return out;
}

async function remove() {
  if (!existsSync(LIST)) throw new Error("Спершу покажіть список: node stoly.mjs");
  const all = JSON.parse(readFileSync(LIST, "utf8")), more = numbers("shche"), keep = numbers("lyshyty");
  for (const n of [...more, ...keep]) if (!all.some((r) => r.n === n)) throw new Error(`Немає номера ${n} у списку`);
  const gone = all.filter((r) => (r.reason || more.includes(r.n)) && !keep.includes(r.n)), ids = new Set(gone.map((r) => r.id));
  if (!gone.length) return console.log("Видаляти нічого.");
  const links = (await db.collectionGroup("tables").get()).docs.filter((d) => ids.has(d.id) && /^users\/[^/]+\/tables\/[^/]+$/.test(d.ref.path));
  const file = `kopiia-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.json`, saved = [];
  for (const r of gone) saved.push(await copy(db.collection("rooms").doc(r.id)));
  for (const d of links) saved.push(await copy(d.ref));
  writeFileSync(file, JSON.stringify(saved, null, 1));
  console.log(`\nКопію збережено: ${file}\nБуде видалено столів: ${gone.length}, лишиться: ${all.length - gone.length}\nНомери: ${gone.map((r) => r.n).join(", ")}`);
  const ask = createInterface({ input: process.stdin, output: process.stdout }), answer = await ask.question("Видалити назавжди? Напишіть «так» або tak і натисніть Enter: ");
  ask.close();
  if (!["так", "tak", "yes"].includes(answer.trim().toLowerCase())) return console.log("Нічого не видалено.");
  for (const r of gone) await db.recursiveDelete(db.collection("rooms").doc(r.id));
  for (const d of links) await d.ref.delete();
  console.log(`Готово. Видалено столів: ${gone.length}, посилань у «Моїх столах»: ${links.length}.`);
}

await (args.includes("--vydalyty") ? remove() : list()).catch((e) => { console.error("\nНе вийшло:", e.message); process.exitCode = 1; });
