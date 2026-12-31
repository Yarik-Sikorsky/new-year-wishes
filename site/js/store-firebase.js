// Справжнє сховище: Firebase Authentication (гість або, за бажанням, Google) + Cloud Firestore.
import { freeSlot } from "./fair.js";
import { fromCode, toOldCode } from "./cats.js";
import { decodeDoodle, encodeDoodle } from "./doodle.js";
const SDK = "https://www.gstatic.com/firebasejs/13.5.1";

export async function createStore(config) {
  const [{ initializeApp, deleteApp }, auth, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = initializeApp(config);
  const db = fs.getFirestore(app);
  let me, session;
  const roomRef = (id) => fs.doc(db, "rooms", id);
  const people = (id) => fs.collection(db, "rooms", id, "participants");
  const cards = (id) => fs.collection(db, "rooms", id, "cards");
  const gifts = (id) => fs.collection(db, "rooms", id, "gifts");
  const touches = (id) => fs.collection(db, "rooms", id, "touches");
  const myCards = (id) => fs.query(cards(id), fs.where("authorId", "==", me));
  const myTables = () => fs.collection(db, "users", me, "tables");
  const used = new Map(); // стіл → номери моїх карток, щоб нова не затерла наявну
  let lastTouch = 0, wroteAt = 0, writeLater; // wroteAt: коли востаннє казали базі, що ви пишете
  const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  return {
    demo: false,
    now: () => Date.now(),
    async init() {
      session = auth.getAuth(app);
      await session.authStateReady(); // той самий браузер = той самий учасник
      me = (session.currentUser ?? (await auth.signInAnonymously(session)).user).uid;
      return me;
    },
    // Вхід через Google, необов'язковий. Гість лишається тим самим гравцем, просто тепер його впізнають на інших пристроях
    account: () => { const g = session.currentUser?.providerData.find((p) => p.providerId === "google.com"); return g ? { name: g.email || g.displayName || "Google" } : null; },
    /** Повертає null, коли все готово, або пропуск, якщо цим акаунтом уже грають на іншому пристрої: тоді далі moveTo(). */
    async login() {
      const google = new auth.GoogleAuthProvider();
      google.setCustomParameters({ prompt: "select_account" });
      try { await auth.linkWithPopup(session.currentUser, google); return null; } // перед вікном Google нічого не чекаємо, інакше телефон його заблокує
      catch (e) {
        const pass = e?.code === "auth/credential-already-in-use" && auth.GoogleAuthProvider.credentialFromError(e);
        if (pass) return pass;
        throw e;
      }
    },
    /** Переносить котика й побажання гостя за ще не відкритими столами до акаунта Google, потім входить у нього. */
    async moveTo(pass, ids) {
      const side = initializeApp(config, "move"), sideAuth = auth.initializeAuth(side, { persistence: auth.inMemoryPersistence });
      try {
        const you = (await auth.signInWithCredential(sideAuth, pass)).user.uid, to = fs.getFirestore(side);
        for (const id of ids) {
          const guests = rows(await fs.getDocsFromServer(people(id))), guest = guests.find((p) => p.id === me);
          if (!guest) continue;
          const { id: _, ...person } = guest;
          if (!guests.some((p) => p.id === you)) await fs.setDoc(fs.doc(to, "rooms", id, "participants", you), person);
          const there = (await fs.getDocsFromServer(fs.query(fs.collection(to, "rooms", id, "cards"), fs.where("authorId", "==", you)))).docs.map((d) => d.id);
          let left = false;
          for (const c of (await fs.getDocsFromServer(myCards(id))).docs) {
            const slot = freeSlot(you, there);
            if (!slot) { left = true; break; } // понад двадцять разом: решта лишається за котиком гостя
            await fs.setDoc(fs.doc(to, "rooms", id, "cards", slot), { ...c.data(), authorId: you });
            there.push(slot);
            await fs.deleteDoc(c.ref);
          }
          if (!left) await fs.deleteDoc(fs.doc(people(id), me));
        }
        await auth.signInWithCredential(session, pass);
      } finally { deleteApp(side).catch(console.warn); }
    },
    async logout() { await auth.signOut(session); },
    // «Мої столи» того, хто ввійшов: видно лише йому самому
    async loadTables() { return rows(await fs.getDocsFromServer(myTables())); },
    saveTable: ({ id, title, drawAt }) => fs.setDoc(fs.doc(myTables(), id), { title, drawAt }),
    dropTable: (id) => fs.deleteDoc(fs.doc(myTables(), id)),
    async createRoom({ title, drawAt }) {
      const ref = fs.doc(fs.collection(db, "rooms")); // випадкова адреса з 20 символів
      await fs.setDoc(ref, { title, drawAt: fs.Timestamp.fromMillis(drawAt), ownerId: me });
      return ref.id;
    },
    async getRoom(id) {
      const s = await fs.getDoc(roomRef(id));
      return s.exists() ? { id, ...s.data(), drawAt: s.data().drawAt.toMillis() } : null;
    },
    // Вигляд кімнати: одне поле столу, змінює лише організатор
    saveLook: (id, look) => fs.updateDoc(roomRef(id), { look }),
    watchLook: (id, cb) => fs.onSnapshot(roomRef(id), (s) => cb(s.data()?.look), console.warn),
    watchParticipants: (id, cb, fail) => fs.onSnapshot(people(id), (s) => cb(rows(s)), fail),
    watchMyCards: (id, cb, fail) =>
      fs.onSnapshot(myCards(id), (s) => { used.set(id, s.docs.map((d) => d.id)); cb(rows(s)); }, fail),
    async join(id, name, cat, food) {
      const put = (extra) => fs.setDoc(fs.doc(people(id), me), { name, cat, ...extra });
      // Поки власник не опублікував нові правила, база не знає нових рис: сідаємо найближчим старим котиком
      const old = { food, cat: toOldCode(fromCode(cat)) };
      for (const extra of [{ food }, old]) try { return await put(extra); } catch (e) { if (e?.code !== "permission-denied" || extra === old) throw e; }
    },
    removeParticipant: (id, who) => fs.deleteDoc(fs.doc(people(id), who)),
    async saveCard(id, { id: cardId, text, signature }) {
      const slot = cardId ?? freeSlot(me, used.get(id) ?? (await fs.getDocsFromServer(myCards(id))).docs.map((d) => d.id));
      if (!slot) throw new Error("Усі місця для побажань зайняті");
      return fs.setDoc(fs.doc(cards(id), slot), { text, signature, authorId: me });
    },
    deleteCard: (id, cardId) => fs.deleteDoc(fs.doc(cards(id), cardId)),
    // Особливі побажання: до трьох на людину, лише номер зі списку в gifts.js. Записи «uid», «uid_2», «uid_3»
    watchGifts: (id, cb, fail) => fs.onSnapshot(gifts(id), (s) => cb(rows(s).sort((a, b) => (a.id < b.id ? -1 : 1)).map((g) => ({ ...g, id: g.id.replace(/_[23]$/, "") }))), fail),
    saveGift: (id, wish, place = 0) => fs.setDoc(fs.doc(gifts(id), place ? `${me}_${place + 1}` : me), { wish }),
    // Дотики: в кожного один запис, новий затирає старий. Частіше ніж раз на 8 секунд не пишемо, щоб берегти ліміт бази
    async touch(id, to, kind) {
      if (Date.now() - lastTouch < 8000) return;
      lastTouch = Date.now();
      await fs.setDoc(fs.doc(touches(id), me), { to, kind, at: fs.serverTimestamp() });
    },
    watchTouches: (id, cb) => fs.onSnapshot(fs.query(touches(id), fs.where("to", "==", me)),
      (s) => s.docChanges().forEach((c) => { const t = c.doc.data(); if (c.type !== "removed" && t.at) cb({ from: c.doc.id, kind: t.kind, at: t.at.toMillis() }); }), console.warn),
    // Біля вікна: один запис на людину, поки вона там стоїть
    saveGaze: (id, yes) => { const mine = fs.doc(db, "rooms", id, "gaze", me); return yes ? fs.setDoc(mine, { at: fs.serverTimestamp() }) : fs.deleteDoc(mine); },
    watchGaze: (id, cb) => fs.onSnapshot(fs.collection(db, "rooms", id, "gaze"), (s) => cb(s.docs.map((d) => ({ id: d.id, at: d.data().at?.toMillis() ?? Date.now() }))), console.warn),
    // Хто пише побажання: "on" пише, "sent" кинув у шапку, "off" передумав. Лише стан, без тексту. База приймає раз на секунду, тож швидкі зміни зачекають, і піде остання
    saveWriting(id, state) {
      clearTimeout(writeLater);
      const put = () => { wroteAt = Date.now(); return fs.setDoc(fs.doc(db, "rooms", id, "writing", me), { state, at: fs.serverTimestamp() }); }, wait = wroteAt + 1600 - Date.now();
      return wait <= 0 ? put() : new Promise((done, fail) => { writeLater = setTimeout(() => put().then(done, fail), wait); });
    },
    // Свіжі зміни рахуємо за годинником цього телефона: в інших він може йти інакше
    watchWriting(id, cb) {
      const now = new Map(); let first = true;
      return fs.onSnapshot(fs.collection(db, "rooms", id, "writing"), (s) => {
        for (const c of s.docChanges()) { const w = c.doc.data(), at = w.at?.toMillis() ?? Date.now(); if (c.type === "removed" || w.state === "off") now.delete(c.doc.id); else now.set(c.doc.id, { at: !first && Math.abs(Date.now() - at) < 60000 ? Date.now() : at, sent: w.state === "sent" }); }
        first = false; cb([...now].map(([id, w]) => ({ id, ...w })));
      }, console.warn);
    },
    // Присутність за столом (онлайн-heartbeat): є свіжий запис (< 2 хв) — котик не спить; запису немає або застарів — котик спить
    saveSleep: (id, asleep) => {
      const mine = fs.doc(db, "rooms", id, "sleep", me);
      return asleep ? fs.deleteDoc(mine) : fs.setDoc(mine, { at: fs.serverTimestamp() });
    },
    watchSleep(id, cb) {
      const alive = new Map(); let first = true;
      return fs.onSnapshot(fs.collection(db, "rooms", id, "sleep"), (s) => {
        for (const c of s.docChanges()) {
          if (c.type === "removed") alive.delete(c.doc.id);
          else {
            const at = c.doc.data()?.at?.toMillis() ?? Date.now();
            alive.set(c.doc.id, !first && Math.abs(Date.now() - at) < 60000 ? Date.now() : at);
          }
        }
        first = false;
        cb(new Map(alive));
      }, console.warn);
    },
    // Малюнки на сплячих котиках: один запис на обличчя targetId, компактний рядок координат
    watchDoodles: (id, cb) => fs.onSnapshot(fs.collection(db, "rooms", id, "doodles"),
      (s) => cb(new Map(s.docs.map((d) => [d.id, decodeDoodle(d.data()?.data)]).filter(([, v]) => v.length))), console.warn),
    saveDoodle(id, targetId, strokes) {
      const ref = fs.doc(db, "rooms", id, "doodles", targetId);
      const data = encodeDoodle(strokes);
      return data ? fs.setDoc(ref, { by: me, data, at: fs.serverTimestamp() }) : fs.deleteDoc(ref);
    },
    clearDoodle: (id, targetId) => fs.deleteDoc(fs.doc(db, "rooms", id, "doodles", targetId)),
    // Спілкування за столом: один запис say/{me} на котика, не частіше ніж раз на 3 секунди
    saveChat: (id, text) => fs.setDoc(fs.doc(db, "rooms", id, "say", me), { text: String(text || "").trim().slice(0, 80), at: fs.serverTimestamp() }),
    watchChat(id, cb) {
      const seen = new Map();
      return fs.onSnapshot(fs.collection(db, "rooms", id, "say"), (snap) => {
        for (const d of snap.docs) {
          const data = d.data(), at = data?.at?.toMillis?.() ?? 0;
          if (!data?.text || !at || seen.get(d.id) === at) continue;
          seen.set(d.id, at);
          if (Date.now() - at < 10000) cb({ id: d.id, text: data.text, at });
        }
      }, console.warn);
    },
    // Приймач: один запис на стіл, хто й що ввімкнув. База приймає не частіше ніж раз на 5 секунд
    saveSong: (id, song) => fs.setDoc(fs.doc(db, "rooms", id, "radio", "now"), { by: me, song, at: fs.serverTimestamp() }),
    watchSong: (id, cb) => fs.onSnapshot(fs.doc(db, "rooms", id, "radio", "now"), (s) => { const t = s.data(); if (t?.at) cb({ from: t.by, song: t.song, at: t.at.toMillis() }); }, console.warn),
    // Лічильник гри (stats.js): один запис на гравця. stamp: час сервера; union: додати в список; add: додати до числа
    async loadStats() { return (await fs.getDocFromServer(fs.doc(db, "stats", me))).data() ?? null; },
    saveStats({ set, stamp, union, maps, add }) {
      const each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
      return fs.setDoc(fs.doc(db, "stats", me), { ...set, ...Object.fromEntries(stamp.map((k) => [k, fs.serverTimestamp()])), ...each(union, (v) => fs.arrayUnion(...v)), ...maps, ...each(add, (m) => each(m, (n) => fs.increment(n))) }, { merge: true });
    },
    // Саме з сервера, щоб у всіх був однаковий повний набір карток.
    async getDraw(id) {
      const [p, c] = await Promise.all([fs.getDocsFromServer(people(id)), fs.getDocsFromServer(cards(id))]);
      return { participants: rows(p), cards: rows(c) };
    },
  };
}
