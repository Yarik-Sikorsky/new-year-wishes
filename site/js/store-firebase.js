// Справжнє сховище: Firebase Authentication (анонімний вхід) + Cloud Firestore.
import { freeSlot } from "./fair.js";
const SDK = "https://www.gstatic.com/firebasejs/13.5.1";

export async function createStore(config) {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`), import(`${SDK}/firebase-auth.js`), import(`${SDK}/firebase-firestore.js`),
  ]);
  const app = initializeApp(config);
  const db = fs.getFirestore(app);
  let me;
  const roomRef = (id) => fs.doc(db, "rooms", id);
  const people = (id) => fs.collection(db, "rooms", id, "participants");
  const cards = (id) => fs.collection(db, "rooms", id, "cards");
  const gifts = (id) => fs.collection(db, "rooms", id, "gifts");
  const myCards = (id) => fs.query(cards(id), fs.where("authorId", "==", me));
  const used = new Map(); // стіл → номери моїх карток, щоб нова не затерла наявну
  const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  return {
    demo: false,
    now: () => Date.now(),
    async init() {
      const a = auth.getAuth(app);
      await a.authStateReady(); // той самий браузер = той самий учасник
      me = (a.currentUser ?? (await auth.signInAnonymously(a)).user).uid;
      return me;
    },
    async createRoom({ title, drawAt }) {
      const ref = fs.doc(fs.collection(db, "rooms")); // випадкова адреса з 20 символів
      await fs.setDoc(ref, { title, drawAt: fs.Timestamp.fromMillis(drawAt), ownerId: me });
      return ref.id;
    },
    async getRoom(id) {
      const s = await fs.getDoc(roomRef(id));
      return s.exists() ? { id, ...s.data(), drawAt: s.data().drawAt.toMillis() } : null;
    },
    watchParticipants: (id, cb, fail) => fs.onSnapshot(people(id), (s) => cb(rows(s)), fail),
    watchMyCards: (id, cb, fail) =>
      fs.onSnapshot(myCards(id), (s) => { used.set(id, s.docs.map((d) => d.id)); cb(rows(s)); }, fail),
    join: (id, name, cat) => fs.setDoc(fs.doc(people(id), me), { name, cat }),
    removeParticipant: (id, who) => fs.deleteDoc(fs.doc(people(id), who)),
    async saveCard(id, { id: cardId, text, signature }) {
      const slot = cardId ?? freeSlot(me, used.get(id) ?? (await fs.getDocsFromServer(myCards(id))).docs.map((d) => d.id));
      if (!slot) throw new Error("Усі місця для побажань зайняті");
      return fs.setDoc(fs.doc(cards(id), slot), { text, signature, authorId: me });
    },
    deleteCard: (id, cardId) => fs.deleteDoc(fs.doc(cards(id), cardId)),
    // Особливі побажання: по одному на людину, лише номер зі списку в gifts.js
    watchGifts: (id, cb, fail) => fs.onSnapshot(gifts(id), (s) => cb(rows(s)), fail),
    saveGift: (id, wish) => fs.setDoc(fs.doc(gifts(id), me), { wish }),
    // Саме з сервера, щоб у всіх був однаковий повний набір карток.
    async getDraw(id) {
      const [p, c] = await Promise.all([fs.getDocsFromServer(people(id)), fs.getDocsFromServer(cards(id))]);
      return { participants: rows(p), cards: rows(c) };
    },
  };
}
