// Демо-сховище: ті самі функції, що й у store-firebase.js, але все в пам'яті.
const ME = "me0";
const friends = { olia1: { name: "Оля", cat: "060304" }, taras1: { name: "Тарас", cat: "111033" }, ira3: { name: "Іра", cat: "202201" }, max2: { name: "Макс", cat: "121110" }, sofia4: { name: "Софія", cat: "043025" }, den15: { name: "Денис", cat: "250542" } };
const samples = [
  ["olia1", "Ти купиш машину. Можливо, навіть справжню", "Оля"], ["olia1", "Нарешті виспишся. Один раз", null],
  ["taras1", "Полисієш, але тобі пасуватиме :)", null], ["taras1", "Знайдеш 500 гривень у зимовій куртці", null],
  ["ira3", "Поправишся на 5 кг, і всі підуть у щастя", "Іра"], ["ira3", "Поїдеш до моря двічі", null],
  ["max2", "Твій кіт почне тебе поважати", null], ["max2", "Начальник сам запропонує підвищення", "Макс"],
  ["sofia4", "Навчишся готувати щось, крім пельменів", null], ["sofia4", "Закохаєшся. Знову в каву", null],
  ["den15", "Пробіжиш марафон. Серіалів", null], ["den15", "Усі твої посилки прийдуть вчасно", "Денис"],
];
let shift = 0;
const rooms = new Map();
const uid = () => crypto.getRandomValues(new Uint32Array(3)).join("").slice(0, 16);

export function createStore() {
  const get = (id) => rooms.get(id);
  const people = (r) => [...r.people].map(([id, p]) => ({ id, ...p }));
  const changed = (r) => r.watchers.forEach((w) => w());
  const watch = (id, read, cb) => {
    const r = get(id), w = () => cb(read(r));
    r.watchers.add(w);
    w();
    return () => r.watchers.delete(w);
  };
  const store = {
    demo: true,
    now: () => Date.now() + shift,
    fastForward: (to) => { shift = to - Date.now(); },
    // Демо одразу відкривається за столом, де вже сидять друзі. Щоб побачити першу сторінку: ?start (або ?at=…) в адресі
    async init() {
      const old = location.hash.slice(1), query = new URLSearchParams(location.search), year = new Date().getFullYear() + 1;
      if ((!old || old.startsWith("demo-")) && !query.has("start") && !query.has("at")) {
        const id = await store.createRoom({ title: `Новий рік ${year}`, drawAt: new Date(year, 0, 1).getTime() });
        await store.join(id, "Ярик", "000001");
        history.replaceState(null, "", "#" + id);
      }
      return ME;
    },
    async createRoom({ title, drawAt }) {
      const id = "demo-" + uid();
      rooms.set(id, {
        room: { id, title, drawAt, ownerId: ME }, watchers: new Set(),
        people: new Map(Object.entries(friends)),
        gifts: new Map([["taras1", 1]]), // у демо Тарас уже пригостив котика
        cards: new Map(samples.map(([authorId, text, signature], i) => ["s" + i, { id: "s" + i, authorId, text, signature }])),
      });
      return id;
    },
    getRoom: async (id) => get(id)?.room ?? null,
    watchParticipants: (id, cb) => watch(id, people, cb),
    watchMyCards: (id, cb) => watch(id, (r) => [...r.cards.values()].filter((c) => c.authorId === ME), cb),
    async join(id, name, cat) { get(id).people.set(ME, { name, cat }); changed(get(id)); },
    async removeParticipant(id, who) { get(id).people.delete(who); changed(get(id)); },
    async saveCard(id, { id: cardId = uid(), text, signature }) {
      get(id).cards.set(cardId, { id: cardId, authorId: ME, text, signature });
      changed(get(id));
    },
    async deleteCard(id, cardId) { get(id).cards.delete(cardId); changed(get(id)); },
    watchGifts: (id, cb) => watch(id, (r) => [...r.gifts].map(([who, wish]) => ({ id: who, wish })), cb),
    async saveGift(id, wish) { get(id).gifts.set(ME, wish); changed(get(id)); },
    async getDraw(id) {
      const r = get(id);
      return { participants: people(r), cards: [...r.cards.values()] };
    },
  };
  return store;
}
