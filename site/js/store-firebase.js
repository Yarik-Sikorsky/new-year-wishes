// Справжнє сховище: Firebase Authentication (анонімний вхід) + Cloud Firestore.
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
      fs.onSnapshot(fs.query(cards(id), fs.where("authorId", "==", me)), (s) => cb(rows(s)), fail),
    join: (id, name, cat) => fs.setDoc(fs.doc(people(id), me), { name, cat }),
    removeParticipant: (id, who) => fs.deleteDoc(fs.doc(people(id), who)),
    saveCard(id, { id: cardId, text, signature }) {
      const ref = cardId ? fs.doc(cards(id), cardId) : fs.doc(cards(id));
      return fs.setDoc(ref, { text, signature, authorId: me });
    },
    deleteCard: (id, cardId) => fs.deleteDoc(fs.doc(cards(id), cardId)),
    // Саме з сервера, щоб у всіх був однаковий повний набір карток.
    async getDraw(id) {
      const [p, c] = await Promise.all([fs.getDocsFromServer(people(id)), fs.getDocsFromServer(cards(id))]);
      return { participants: rows(p), cards: rows(c) };
    },
  };
}
