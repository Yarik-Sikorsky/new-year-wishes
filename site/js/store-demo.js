// Демо-сховище: ті самі функції, що й у store-firebase.js, але все в пам'яті.
const ME = "me";
const friends = { olia: "Оля", taras: "Тарас", ira: "Іра", max: "Макс", sofia: "Софія", den: "Денис" };
const samples = [
  ["olia", "Ти купиш машину. Можливо, навіть справжню", "Оля"], ["olia", "Нарешті виспишся. Один раз", null],
  ["taras", "Полисієш, але тобі пасуватиме :)", null], ["taras", "Знайдеш 500 гривень у зимовій куртці", null],
  ["ira", "Поправишся на 5 кг, і всі підуть у щастя", "Іра"], ["ira", "Поїдеш до моря двічі", null],
  ["max", "Твій кіт почне тебе поважати", null], ["max", "Начальник сам запропонує підвищення", "Макс"],
  ["sofia", "Навчишся готувати щось, крім пельменів", null], ["sofia", "Закохаєшся. Знову в каву", null],
  ["den", "Пробіжиш марафон. Серіалів", null], ["den", "Усі твої посилки прийдуть вчасно", "Денис"],
];
let shift = 0;
const rooms = new Map();
const uid = () => crypto.getRandomValues(new Uint32Array(3)).join("").slice(0, 16);

export function createStore() {
  const get = (id) => rooms.get(id);
  const changed = (r) => r.watchers.forEach((w) => w());
  const watch = (id, read, cb) => {
    const r = get(id), w = () => cb(read(r));
    r.watchers.add(w);
    w();
    return () => r.watchers.delete(w);
  };
  return {
    demo: true,
    now: () => Date.now() + shift,
    fastForward: (to) => { shift = to - Date.now(); },
    init: async () => ME,
    async createRoom({ title, drawAt }) {
      const id = "demo-" + uid();
      rooms.set(id, {
        room: { id, title, drawAt, ownerId: ME }, watchers: new Set(),
        people: new Map(Object.entries(friends)),
        cards: new Map(samples.map(([authorId, text, signature], i) => ["s" + i, { id: "s" + i, authorId, text, signature }])),
      });
      return id;
    },
    getRoom: async (id) => get(id)?.room ?? null,
    watchParticipants: (id, cb) => watch(id, (r) => [...r.people].map(([id, name]) => ({ id, name })), cb),
    watchMyCards: (id, cb) => watch(id, (r) => [...r.cards.values()].filter((c) => c.authorId === ME), cb),
    async join(id, name) { get(id).people.set(ME, name); changed(get(id)); },
    async removeParticipant(id, who) { get(id).people.delete(who); changed(get(id)); },
    async saveCard(id, { id: cardId = uid(), text, signature }) {
      get(id).cards.set(cardId, { id: cardId, authorId: ME, text, signature });
      changed(get(id));
    },
    async deleteCard(id, cardId) { get(id).cards.delete(cardId); changed(get(id)); },
    async getDraw(id) {
      const r = get(id);
      return { participants: [...r.people].map(([id, name]) => ({ id, name })), cards: [...r.cards.values()] };
    },
  };
}
