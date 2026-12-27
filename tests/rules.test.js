// Запуск: npm run test:rules (потрібна Java 21; у GitHub Actions працює автоматично)
import test, { before, after, beforeEach } from "node:test";
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, Timestamp } from "firebase/firestore";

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
  await assertSucceeds(setDoc(doc(db("taras"), "rooms/open/cards/n1"), card("taras")));
  await assertFails(setDoc(doc(db("stranger"), "rooms/open/cards/n2"), card("stranger")));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/cards/n3"), card("olia")));
});
test("після 00:00 нічого не змінити", async () => {
  await assertFails(setDoc(doc(db("taras"), "rooms/done/cards/late"), card("taras")));
  await assertFails(deleteDoc(doc(db("olia"), "rooms/done/cards/c1")));
  await assertFails(setDoc(doc(db("late"), "rooms/done/participants/late"), { name: "Пізній" }));
});
test("котик зберігається лише свій і лише як шість цифр", async () => {
  const me = doc(db("taras"), "rooms/open/participants/taras");
  await assertSucceeds(setDoc(me, { name: "Тарас", cat: "202201" }));
  await assertSucceeds(setDoc(me, { name: "Тарас", cat: "111033" })); // передумав
  for (const cat of ["20220", "2022011", "<img>1", 202201, { hat: 1 }]) await assertFails(setDoc(me, { name: "Тарас", cat }));
  await assertFails(setDoc(doc(db("taras"), "rooms/open/participants/olia"), { name: "Оля", cat: "202201" }));
  await assertFails(setDoc(doc(db("taras"), "rooms/done/participants/taras"), { name: "Тарас", cat: "202201" }));
});
test("чужу картку не змінити", () => assertFails(updateDoc(doc(db("taras"), "rooms/open/cards/c1"), { text: "ха" })));
test("дату розподілу не зсунути", () => assertFails(updateDoc(doc(db("host"), "rooms/open"), { drawAt: at(-1) })));
test("учасника прибирає лише організатор або він сам", async () => {
  await assertFails(deleteDoc(doc(db("taras"), "rooms/open/participants/olia")));
  await assertSucceeds(deleteDoc(doc(db("host"), "rooms/open/participants/olia")));
});
test("список усіх кімнат закритий", () => assertFails(getDocs(collection(db("host"), "rooms"))));
