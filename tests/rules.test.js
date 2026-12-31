// Запуск: npm run test:rules (потрібна Java 21; у GitHub Actions працює автоматично)
import test, { before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { arrayUnion, deleteField, increment, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, collectionGroup, getCountFromServer, query, where, Timestamp, serverTimestamp } from "firebase/firestore";

let env;
const at = (min) => Timestamp.fromMillis(Date.now() + min * 60000);
const db = (uid) => env.authenticatedContext(uid).firestore();
const card = (authorId) => ({ text: "Ти купиш машину", signature: null, authorId });

before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-wishes", firestore: { rules: readFileSync("firestore.rules", "utf8") } });
});
after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    for (const [room, min] of [["open", 10], ["done", -10]]) {
      await setDoc(doc(ctx.firestore(), "rooms", room), { title: "Свято", drawAt: at(min), ownerId: "host" });
      for (const u of ["host", "olia", "taras"]) await setDoc(doc(ctx.firestore(), "rooms", room, "participants", u), { name: u });
      await setDoc(doc(ctx.firestore(), "rooms", room, "cards", "c1"), card("olia"));
    }
  });
});

test("до 00:00 чужі картки не прочитати, навіть організатору", async () => {
  await assertFails(getDoc(doc(db("host"), "rooms/open/cards/c1")));
  await assertFails(getDocs(collection(db("host"), "rooms/open/cards")));
});
test("власні картки видно до 00:00", () =>
  assertSucceeds(getDocs(query(collection(db("olia"), "rooms/open/cards"), where("authorId", "==", "olia")))));
test("після 00:00 картки бачать усі", () => assertSucceeds(getDocs(collection(db("taras"), "rooms/done/cards"))));
test("картку може додати учасник, але не сторонній і не від чужого імені", async () => {
  await assertSucceeds(setDoc(doc(db("taras"), "rooms/open/cards/taras_0"), card("taras")));
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/cards/stranger_0"), card("stranger")));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/cards/taras_1"), card("olia")));
});
test("після 00:00 нічого не змінити", async () => {
  await assertFails(setDoc(doc(db("taras"), "rooms/done/cards/taras_0"), card("taras")));
  await assertFails(deleteDoc(doc(db("olia"), "rooms/done/cards/c1")));
  await assertFails(setDoc(doc(db("late"), "rooms/done/participants/late"), { name: "Пізній" }));
});
test("котик зберігається лише свій і лише як сім літер або шість чи сім цифр", async () => {
  const me = doc(db("taras"), "rooms/open/participants/taras");
  await assertSucceeds(setDoc(me, { name: "Тарас", cat: "202201" }));
  await assertSucceeds(setDoc(me, { name: "Тарас", cat: "1110332" })); // передумав, тепер із голосом
  for (const cat of ["aaaaaaa", "blafmml", "mmmmmmm"]) await assertSucceeds(setDoc(me, { name: "Тарас", cat }));
  for (const cat of ["20220", "20220111", "<img>1", 202201, { hat: 1 }, "aaaaaa", "aaaaaaaa", "aaaaaan", "AAAAAAA", "aaa1111", "111aaaa", "aaaaaaa\n"]) await assertFails(setDoc(me, { name: "Тарас", cat }));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/participants/olia"), { name: "Оля", cat: "202201" }));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/participants/taras"), { name: "Тарас", cat: "202201" }));
});
test("страва в лапці: лише своя, лише номер і лише до 00:00", async () => {
  const me = doc(db("taras"), "rooms/open/participants/taras"), person = { name: "Тарас", cat: "1110332" };
  for (const food of [0, 11, 99]) await assertSucceeds(setDoc(me, { ...person, food }));
  for (const food of [-1, 100, 1.5, "0", "<img>", null, [1]]) await assertFails(setDoc(me, { ...person, food }));
  await assertFails(setDoc(me, { ...person, food: 1, price: 5 }));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/participants/olia"), { name: "Оля", food: 1 }));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/participants/taras"), { ...person, food: 1 }));
});
test("чужу картку не змінити", () => assertFails(updateDoc(doc(db("taras"), "rooms/open/cards/c1"), { text: "ха" })));
test("дату розподілу не зсунути", () => assertFails(updateDoc(doc(db("host"), "rooms/open"), { drawAt: at(-1) })));
test("кімнату прикрашає лише організатор, лише номерами й лише до 00:00", async () => {
  const table = doc(db("host"), "rooms/open");
  for (const look of ["0.0.0.0", "0.0.0.0.0", "4.4.2.13.5", "20.13.14.16.15"]) await assertSucceeds(updateDoc(table, { look }));
  assert.equal((await getDoc(doc(db("olia"), "rooms/open"))).data().look, "20.13.14.16.15");
  for (const look of ["4.4.2", "4.4.2.13.1.1", "100.0.0.0.0", "-1.0.0.0.0", "<img src=x>", "", 4, null, [1, 2, 3, 4, 5], { a: 1 }]) await assertFails(updateDoc(table, { look }));
  await assertFails(updateDoc(doc(db("olia"), "rooms/open"), { look: "1.1.1.1.1" })); // гість за столом
  await assertFails(updateDoc(doc(db("stranger"), "rooms/open"), { look: "1.1.1.1.1" }));
  await assertFails(updateDoc(doc(db("host"), "rooms/done"), { look: "1.1.1.1.1" })); // шапку вже відкрито
});
test("разом із виглядом кімнати нічого іншого не змінити", async () => {
  const table = doc(db("host"), "rooms/open"), look = "1.1.1.1.1";
  for (const extra of [{ drawAt: at(-1) }, { drawAt: at(99) }, { title: "Інша назва" }, { ownerId: "olia" }, { price: 5 }]) await assertFails(updateDoc(table, { look, ...extra }));
  await assertFails(updateDoc(doc(db("olia"), "rooms/open"), { look, ownerId: "olia" }));
  await assertFails(setDoc(doc(db("host"), "rooms/new"), { title: "Стіл", drawAt: at(10), ownerId: "host", look })); // новий стіл завжди звичайний
  await assertFails(deleteDoc(table));
});
test("учасника прибирає лише організатор або він сам", async () => {
  await assertFails(deleteDoc(doc(db("taras"), "rooms/open/participants/olia")));
  await assertSucceeds(deleteDoc(doc(db("host"), "rooms/open/participants/olia")));
});
test("список усіх кімнат закритий", () => assertFails(getDocs(collection(db("host"), "rooms"))));

/* ---------- Атаки: що спробує зробити обізнана людина в обхід сайту ---------- */
test("шапку не засипати: лише 20 карток на людину, інші номери не приймаються", async () => {
  for (let i = 0; i < 20; i++) await assertSucceeds(setDoc(doc(db("taras"), `rooms/open/cards/taras_${i}`), card("taras")));
  for (const id of ["taras_20", "taras_99", "taras_00", "taras_1x", "xtaras_1", "olia_3", "spam"]) await assertFails(setDoc(doc(db("taras"), "rooms/open/cards", id), card("taras")));
});
test("картку зі старим номером автор може змінити й видалити", async () => {
  await assertSucceeds(updateDoc(doc(db("olia"), "rooms/open/cards/c1"), { text: "інше" }));
  await assertSucceeds(deleteDoc(doc(db("olia"), "rooms/open/cards/c1")));
});
test("чужу картку не перезаписати, не видалити й не присвоїти", async () => {
  await assertFails(setDoc(doc(db("taras"), "rooms/open/cards/c1"), card("taras")));
  await assertFails(deleteDoc(doc(db("host"), "rooms/open/cards/c1")));
  await assertFails(updateDoc(doc(db("olia"), "rooms/open/cards/c1"), { authorId: "taras" }));
});
test("до 00:00 чужі картки не дістати обхідними запитами", async () => {
  await assertFails(getDocs(query(collection(db("taras"), "rooms/open/cards"), where("authorId", "==", "olia"))));
  await assertFails(getDocs(query(collection(db("taras"), "rooms/open/cards"), where("text", ">=", ""))));
  await assertFails(getDocs(collectionGroup(db("taras"), "cards")));
  await assertFails(getCountFromServer(collection(db("taras"), "rooms/open/cards")));
});
test("без входу не доступно нічого", async () => {
  const anon = env.unauthenticatedContext().firestore();
  for (const p of ["rooms/open", "rooms/open/participants/olia", "rooms/done/cards/c1"]) await assertFails(getDoc(doc(anon, p)));
  await assertFails(setDoc(doc(anon, "rooms/new"), { title: "x", drawAt: at(5), ownerId: "x" }));
});
test("зайві поля, завеликі й порожні тексти не проходять", async () => {
  const mine = doc(db("taras"), "rooms/open/cards/taras_0"), me = doc(db("taras"), "rooms/open/participants/taras");
  for (const bad of [{ text: "а".repeat(201) }, { text: "  \n " }, { text: 5 }, { extra: 1 }, { signature: "а".repeat(31) }]) await assertFails(setDoc(mine, { ...card("taras"), ...bad }));
  for (const bad of [{ name: "   " }, { name: "а".repeat(31) }, { name: "Т", admin: true }]) await assertFails(setDoc(me, bad));
});
test("стіл не видалити, не присвоїти й не створити від чужого імені чи з минулим часом", async () => {
  await assertFails(deleteDoc(doc(db("host"), "rooms/open")));
  await assertFails(updateDoc(doc(db("taras"), "rooms/open"), { ownerId: "taras" }));
  await assertFails(setDoc(doc(db("taras"), "rooms/n1"), { title: "x", drawAt: at(5), ownerId: "host" }));
  await assertFails(setDoc(doc(db("taras"), "rooms/n2"), { title: "x", drawAt: at(-5), ownerId: "taras" }));
  await assertSucceeds(setDoc(doc(db("taras"), "rooms/n3"), { title: "x", drawAt: at(5), ownerId: "taras" }));
});
test("інших місць у базі не існує", async () => {
  await assertFails(setDoc(doc(db("taras"), "junk/1"), { a: 1 }));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/junk/1"), { a: 1 }));
});

/* ---------- Дотики до котиків ---------- */
const touch = (to, kind = "pet", at = serverTimestamp()) => ({ to, kind, at });
test("дотик бачить лише той, кого торкнулися", async () => {
  await assertSucceeds(setDoc(doc(db("taras"), "rooms/open/touches/taras"), touch("olia")));
  await assertSucceeds(getDocs(query(collection(db("olia"), "rooms/open/touches"), where("to", "==", "olia"))));
  await assertFails(getDocs(collection(db("olia"), "rooms/open/touches")));
  await assertFails(getDocs(query(collection(db("host"), "rooms/open/touches"), where("to", "==", "olia"))));
});
test("атака: дотиками не засипати, не вдати іншого, не вписати текст, не торкнутися з-поза столу", async () => {
  const mine = doc(db("taras"), "rooms/open/touches/taras");
  for (const bad of [touch("olia", "kick"), touch("olia", "<b>"), { ...touch("olia"), text: "Привіт" }, touch("taras"), touch("stranger"), touch(5), touch("olia", "pet", at(-5)), touch("olia", "pet", at(60)), { to: "olia", kind: "pet" }]) await assertFails(setDoc(mine, bad));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/touches/host"), touch("olia")));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/touches/taras_2"), touch("olia")));
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/touches/stranger"), touch("olia")));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/touches/taras"), touch("olia"))); // після 00:00
  await assertSucceeds(setDoc(mine, touch("olia")));
  await assertFails(setDoc(mine, touch("host"))); // одразу вдруге
  await assertFails(deleteDoc(mine)); // стерти й почати спочатку теж не можна
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "rooms/open/touches/taras"), touch("olia", "pet", at(-1))));
  await assertSucceeds(setDoc(mine, touch("host", "poke"))); // минув час
});

/* ---------- Особливе побажання котика ---------- */
test("особливе побажання учасник додає собі після 00:00, і його бачить увесь стіл", async () => {
  await assertSucceeds(setDoc(doc(db("taras"), "rooms/done/gifts/taras"), { wish: 1 }));
  await assertSucceeds(getDocs(collection(db("olia"), "rooms/done/gifts")));
  await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), "rooms/done/gifts")));
});
test("атака: від імені котика не вписати свій текст, не подарувати за іншого, не змінити й не стерти", async () => {
  const mine = doc(db("taras"), "rooms/done/gifts/taras");
  for (const bad of [{ wish: "Мій текст" }, { wish: 1, text: "Мій текст" }, { text: "Мій текст" }, {}, { wish: -1 }, { wish: 100 }, { wish: 1.5 }, { wish: null }]) await assertFails(setDoc(mine, bad));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/gifts/olia"), { wish: 1 }));
  await assertFails(setDoc(doc(db("stranger"), "rooms/done/gifts/stranger"), { wish: 1 }));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/gifts/taras"), { wish: 1 })); // ще до 00:00
  await assertSucceeds(setDoc(mine, { wish: 1 }));
  await assertFails(setDoc(mine, { wish: 2 }));
  await assertFails(deleteDoc(mine));
  await assertFails(deleteDoc(doc(db("host"), "rooms/done/gifts/taras")));
});

test("побажань котика щонайбільше три, і лише собі", async () => {
  for (const id of ["taras", "taras_2", "taras_3"]) await assertSucceeds(setDoc(doc(db("taras"), "rooms/done/gifts", id), { wish: 3 }));
  for (const id of ["taras_1", "taras_4", "taras_", "taras_22", "olia_2", "_2"]) await assertFails(setDoc(doc(db("taras"), "rooms/done/gifts", id), { wish: 1 }));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/gifts/taras_2"), { wish: 4 }));
  await assertFails(deleteDoc(doc(db("taras"), "rooms/done/gifts/taras_3")));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/gifts/taras_2"), { wish: 1 }));
  await assertFails(setDoc(doc(db("olia"), "rooms/done/gifts/olia_2"), { wish: "Мій текст" }));
});

/* ---------- Приймач ---------- */
const tuned = (by, song = 1, when = serverTimestamp()) => ({ by, song, at: when });
test("мелодію перемикає той, хто за столом, а бачать усі", async () => {
  await assertSucceeds(setDoc(doc(db("taras"), "rooms/open/radio/now"), tuned("taras")));
  await assertSucceeds(getDoc(doc(db("olia"), "rooms/open/radio/now")));
});
test("приймач не дається стороннім, чужому імені, після 00:00 і з вигаданими даними", async () => {
  const mine = doc(db("taras"), "rooms/open/radio/now");
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/radio/now"), tuned("stranger")));
  await assertFails(setDoc(mine, tuned("olia")));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/radio/other"), tuned("taras")));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/radio/now"), tuned("taras")));
  for (const bad of [tuned("taras", -1), tuned("taras", 20), tuned("taras", 1.5), tuned("taras", "джаз"), tuned("taras", 1, at(5)), { ...tuned("taras"), text: "спам" }]) await assertFails(setDoc(mine, bad));
});
test("приймач не засипати: раз на 5 секунд на весь стіл, стерти не можна", async () => {
  await assertSucceeds(setDoc(doc(db("taras"), "rooms/open/radio/now"), tuned("taras")));
  await assertFails(setDoc(doc(db("olia"), "rooms/open/radio/now"), tuned("olia", 2)));
  await assertFails(deleteDoc(doc(db("taras"), "rooms/open/radio/now")));
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "rooms/open/radio/now"), tuned("taras", 1, at(-1))));
  await assertSucceeds(setDoc(doc(db("olia"), "rooms/open/radio/now"), tuned("olia", 2)));
});

/* ---------- Біля вікна ---------- */
const there = (when = serverTimestamp()) => ({ at: when });
test("біля вікна: ставить і прибирає сама людина, бачить увесь стіл", async () => {
  const mine = doc(db("taras"), "rooms/open/gaze/taras");
  await assertSucceeds(setDoc(mine, there()));
  await assertSucceeds(setDoc(mine, there())); // нагадування, що ще тут
  await assertSucceeds(getDocs(collection(db("olia"), "rooms/open/gaze")));
  await assertSucceeds(deleteDoc(mine));
});
test("біля вікна: не за інших, не стороннім, не після 00:00, без зайвих даних", async () => {
  const mine = doc(db("taras"), "rooms/open/gaze/taras");
  await assertFails(setDoc(doc(db("taras"), "rooms/open/gaze/olia"), there()));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/gaze/taras_2"), there()));
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/gaze/stranger"), there()));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/gaze/taras"), there()));
  for (const bad of [there(at(5)), there(at(-1)), there("зараз"), {}, { ...there(), text: "спам" }]) await assertFails(setDoc(mine, bad));
  await assertSucceeds(setDoc(mine, there()));
  await assertFails(deleteDoc(doc(db("olia"), "rooms/open/gaze/taras")));
  await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), "rooms/open/gaze")));
});

/* ---------- Друг пише побажання ---------- */
const writes = (state = "on", when = serverTimestamp()) => ({ state, at: when });
const minuteAgo = (uid, state = "on") => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `rooms/open/writing/${uid}`), writes(state, at(-1))));
test("пише побажання: ставить сама людина, бачить увесь стіл", async () => {
  const mine = doc(db("taras"), "rooms/open/writing/taras");
  await assertSucceeds(setDoc(mine, writes()));
  for (const state of ["on", "sent", "off"]) { await minuteAgo("taras"); await assertSucceeds(setDoc(mine, writes(state))); }
  await assertSucceeds(getDocs(collection(db("olia"), "rooms/open/writing")));
});
test("пише побажання: не за інших, не стороннім, не після 00:00, без тексту й інших даних", async () => {
  const mine = doc(db("taras"), "rooms/open/writing/taras");
  await assertFails(setDoc(doc(db("taras"), "rooms/open/writing/olia"), writes()));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/writing/taras_2"), writes()));
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/writing/stranger"), writes()));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/writing/taras"), writes()));
  for (const bad of [writes("Ти купиш машину"), writes(""), writes(1), writes(null), writes("on", at(5)), writes("on", at(-1)), writes("on", "зараз"), {}, { state: "on" }, { at: serverTimestamp() }, { ...writes(), text: "спам" }]) await assertFails(setDoc(mine, bad));
  await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), "rooms/open/writing")));
});
test("пише побажання: базу не засипати, стерти запис і почати знову не можна", async () => {
  const mine = doc(db("taras"), "rooms/open/writing/taras");
  await assertSucceeds(setDoc(mine, writes()));
  await assertFails(setDoc(mine, writes("sent"))); // за мить удруге
  await assertFails(deleteDoc(mine));
  await assertFails(deleteDoc(doc(db("host"), "rooms/open/writing/taras")));
});

/* ---------- Сон і малюнки на сплячих котиках ---------- */
test("сон: ставить і прибирає сама людина, бачить увесь стіл", async () => {
  const mine = doc(db("taras"), "rooms/open/sleep/taras");
  await assertSucceeds(setDoc(mine, there()));
  await assertSucceeds(getDocs(collection(db("olia"), "rooms/open/sleep")));
  await assertSucceeds(deleteDoc(mine));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/sleep/olia"), there()));
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/sleep/stranger"), there()));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/sleep/taras"), there()));
  await assertFails(setDoc(mine, { at: serverTimestamp(), text: "спам" }));
});

const doodleDoc = (by, data = "#ff3b5c:0,0;10,-12|#140c1c:5,5", when = serverTimestamp()) => ({ by, data, at: when });
test("малюнки: лише на сплячого друга (без свіжого онлайн), лише координати, вмитися може сам власник", async () => {
  const onOlia = doc(db("taras"), "rooms/open/doodles/olia");
  // Оля зараз онлайн — малювати не можна
  await assertSucceeds(setDoc(doc(db("olia"), "rooms/open/sleep/olia"), there()));
  await assertFails(setDoc(onOlia, doodleDoc("taras")));
  // Оля згорнула вкладку (прибрала онлайн) — Тарас малює
  await assertSucceeds(deleteDoc(doc(db("olia"), "rooms/open/sleep/olia")));
  await assertSucceeds(setDoc(onOlia, doodleDoc("taras")));
  await assertSucceeds(getDocs(collection(db("host"), "rooms/open/doodles")));
  // Одразу вдруге не можна (ліміт 2 с)
  await assertFails(setDoc(doc(db("host"), "rooms/open/doodles/olia"), doodleDoc("host")));
  // Після паузи інший друг може змінити малюнок
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "rooms/open/doodles/olia"), doodleDoc("taras", "#140c1c:0,0", at(-1))));
  await assertSucceeds(setDoc(doc(db("host"), "rooms/open/doodles/olia"), doodleDoc("host")));
  // Атаки: текст/HTML, завеликий рядок, на себе, сторонній, чуже ім'я, після 00:00
  for (const bad of [doodleDoc("taras", "Привіт"), doodleDoc("taras", "<script>"), doodleDoc("taras", ""), doodleDoc("taras", "#140c1c:" + "1,2;".repeat(3100)), doodleDoc("host"), { ...doodleDoc("taras"), extra: 1 }, doodleDoc("taras", "#140c1c:0,0", at(-1))]) {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "rooms/open/doodles/olia"), doodleDoc("taras", "#140c1c:0,0", at(-1))));
    await assertFails(setDoc(onOlia, bad));
  }
  await assertFails(setDoc(doc(db("taras"), "rooms/open/doodles/taras"), doodleDoc("taras")));
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/doodles/olia"), doodleDoc("stranger")));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/doodles/olia"), doodleDoc("taras")));
  // Оля повернулася (свіжий онлайн) — Тарас уже не може стерти, а Оля може вмитися
  await assertSucceeds(setDoc(doc(db("olia"), "rooms/open/sleep/olia"), there()));
  await assertFails(deleteDoc(onOlia));
  await assertSucceeds(deleteDoc(doc(db("olia"), "rooms/open/doodles/olia")));
  // Якщо онлайн-запис Олі застарів (> 2 хв, наприклад, пропав інтернет) — знову спить і можна малювати
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "rooms/open/sleep/olia"), there(at(-3))));
  await assertSucceeds(setDoc(onOlia, doodleDoc("taras")));
});

test("«Мої столи» після входу: лише власний список, без зайвих полів", async () => {
  const mine = doc(db("taras"), "users/taras/tables/open"), t = { title: "Свято", drawAt: 1798754400000 };
  await assertSucceeds(setDoc(mine, t));
  await assertSucceeds(getDocs(collection(db("taras"), "users/taras/tables")));
  await assertFails(getDocs(collection(db("olia"), "users/taras/tables")));
  await assertFails(setDoc(doc(db("olia"), "users/taras/tables/open"), t));
  await assertFails(deleteDoc(doc(db("olia"), "users/taras/tables/open")));
  await assertFails(getDocs(collection(env.unauthenticatedContext().firestore(), "users/taras/tables")));
  for (const bad of [{ ...t, note: "x" }, { ...t, title: "я".repeat(61) }, { ...t, title: 5 }, { ...t, drawAt: "завтра" }]) await assertFails(setDoc(mine, bad));
  await assertSucceeds(deleteDoc(mine));
});

test("лічильник: лише свій запис, список бачить тільки власник гри", async () => {
  const OWNER = /request\.auth\.uid == '([^']+)'/.exec(readFileSync("firestore.rules", "utf8"))[1];
  const now = serverTimestamp, fresh = { src: "threads-1", first: now(), days: ["2026-12-29"], dev: "iphone-instagram", ms: 2100 }, mine = doc(db("taras"), "stats/taras");
  await assertSucceeds(getDoc(mine)); // ще порожньо, але спитати можна
  await assertSucceeds(setDoc(mine, fresh));
  // Далі так само, як пише гра: додаємо до вже записаного
  const add = (o, d = mine) => setDoc(d, o, { merge: true });
  await assertSucceeds(add({ cat: now(), sat: now(), own: arrayUnion("AbCdEfGhIjKlMnOpQrSt"), seats: { AbCdEfGhIjKlMnOpQrSt: 0 } }));
  await assertSucceeds(add({ wish: now(), seats: { AbCdEfGhIjKlMnOpQrSt: 1 }, thrown: { "2026-12-29": increment(1) }, err: { "2026-12-29_permission-denied_app-61": increment(1) } }));
  await assertSucceeds(add({ thrown: { "2026-12-29": increment(1) }, days: arrayUnion("2026-12-30"), open: { AbCdEfGhIjKlMnOpQrSt: 3 }, invite: now(), share: now(), treat: now(), moved: true })); await assertSucceeds(add({ google: now() }));
  assert.equal((await getDoc(mine)).data().thrown["2026-12-29"], 2);
  // Чужого не прочитати, не змінити й не створити
  await assertFails(getDoc(doc(db("olia"), "stats/taras")));
  await assertFails(add({ ms: 1 }, doc(db("olia"), "stats/taras")));
  await assertFails(setDoc(doc(db("olia"), "stats/max"), fresh));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "stats/taras")));
  await assertFails(getDocs(collection(db("taras"), "stats"))); await assertFails(getCountFromServer(collection(db("taras"), "stats")));
  await assertSucceeds(getDocs(collection(db(OWNER), "stats"))); await assertSucceeds(getDoc(doc(db(OWNER), "stats/taras")));
  await assertFails(add({ ms: 1 }, doc(db(OWNER), "stats/taras")));
  // Стерти, підмінити джерело чи час не можна навіть собі
  await assertFails(deleteDoc(mine)); await assertFails(setDoc(mine, fresh));
  for (const bad of [{ src: "druh" }, { first: now() }, { cat: now() }, { cat: at(-60) }, { google: now() }, { google: true }, { cat: deleteField() }, { name: "Тарас" }, { dev: "я".repeat(9) }, { dev: "a".repeat(300) }, { ms: "2100" }, { ms: 9e9 }, { moved: false },
    { days: Array.from({ length: 31 }, (_, i) => `d${i}`) }, { days: ["<img src=x>"] }, { own: ["x".repeat(3001)] }, { own: "AbCd" }, { seats: { a: "багато" } }, { seats: { "<b>": 1 } }, { seats: Object.fromEntries(Array.from({ length: 51 }, (_, i) => ["r" + i, 1])) },
    { err: Object.fromEntries(Array.from({ length: 11 }, (_, i) => ["e" + i, 1])) }, { thrown: 5 }, { open: { a: { b: 1 } } }]) await assertFails(add(bad)).catch((e) => { throw new Error(`База прийняла: ${JSON.stringify(bad).slice(0, 80)}`, { cause: e }); });
  for (const bad of [{ ...fresh, src: "Threads 1" }, { ...fresh, src: "threads-100" }, { ...fresh, first: at(-60) }, { src: "druh" }]) await assertFails(setDoc(doc(db("olia"), "stats/olia"), bad));
});

test("витрати на рекламу бачить і змінює лише власник", async () => {
  const OWNER = /request\.auth\.uid == '([^']+)'/.exec(readFileSync("firestore.rules", "utf8"))[1];
  const purse = (uid) => doc(db(uid), "finance/main"), money = { ads: { "reklama-1": { days: { "2026-12-30": 5 }, shows: null, clicks: 40 } }, jar: null, other: 2.5, rate: 42 };
  await assertSucceeds(getDoc(purse(OWNER))); await assertSucceeds(setDoc(purse(OWNER), money)); await assertSucceeds(getDoc(purse(OWNER)));
  await assertFails(getDoc(purse("olia"))); await assertFails(setDoc(purse("olia"), money)); await assertFails(deleteDoc(purse("olia")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "finance/main"))); await assertFails(getDocs(collection(db("olia"), "finance")));
  await assertFails(setDoc(purse(OWNER), { ...money, note: "зайве" })); await assertFails(setDoc(doc(db(OWNER), "finance/other"), money));
});
