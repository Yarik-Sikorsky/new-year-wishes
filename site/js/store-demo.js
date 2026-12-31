// Демо-сховище: ті самі функції, що й у store-firebase.js, але все в пам'яті.
import { SAMPLE_DOODLE } from "./doodle.js";
const ME = "me0";
const friends = { olia1: { name: "Оля", cat: "0603040", food: 1 }, taras1: { name: "Тарас", cat: "1110331", food: 3 }, ira3: { name: "Іра", cat: "2022015", food: 2 }, max2: { name: "Макс", cat: "1211103", food: 4 }, sofia4: { name: "Софія", cat: "0430254", food: 6 }, den15: { name: "Денис", cat: "2505422", food: 7 } };
const samples = [
  ["olia1", "Ти купиш машину. Можливо, навіть справжню", "Оля"], ["olia1", "Нарешті виспишся. Один раз", null],
  ["taras1", "Полисієш, але тобі пасуватиме :)", null], ["taras1", "Знайдеш 500 гривень у зимовій куртці", null],
  ["ira3", "Поправишся на 5 кг, і всі підуть у щастя", "Іра"], ["ira3", "Поїдеш до моря двічі", null],
  ["max2", "Твій кіт почне тебе поважати", null], ["max2", "Начальник сам запропонує підвищення", "Макс"],
  ["sofia4", "Навчишся готувати щось, крім пельменів", null], ["sofia4", "Закохаєшся. Знову в каву", null],
  ["den15", "Пробіжиш марафон. Серіалів", null], ["den15", "Усі твої посилки прийдуть вчасно", "Денис"],
];
let google = null;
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
        await store.join(id, "Ярик", "0000010", 0);
        history.replaceState(null, "", "#" + id);
      }
      return ME;
    },
    // Вхід через Google: у демо вигаданий, нічого не зберігає
    account: () => google,
    async login() { google = { name: "yaryk@gmail.com" }; return null; },
    async moveTo() {},
    async logout() { google = null; },
    loadTables: async () => [],
    async saveTable() {},
    async dropTable() {},
    async createRoom({ title, drawAt }) {
      const id = "demo-" + uid();
      rooms.set(id, {
        room: { id, title, drawAt, ownerId: ME }, watchers: new Set(),
        people: new Map(Object.entries(friends)),
        gifts: new Map([["taras1", [1]]]), // у демо Тарас уже пригостив котика
        doodles: new Map(typeof location !== "undefined" && location.search.includes("doodled") ? [[ME, SAMPLE_DOODLE], ["sofia4", SAMPLE_DOODLE]] : []),
        cards: new Map(samples.map(([authorId, text, signature], i) => ["s" + i, { id: "s" + i, authorId, text, signature }])),
      });
      return id;
    },
    getRoom: async (id) => get(id)?.room ?? null,
    // Вигляд кімнати: змінює лише організатор, бачать усі
    async saveLook(id, look) { get(id).room.look = look; changed(get(id)); },
    watchLook: (id, cb) => watch(id, (r) => r.room.look, cb),
    watchParticipants: (id, cb) => watch(id, people, cb),
    watchMyCards: (id, cb) => watch(id, (r) => [...r.cards.values()].filter((c) => c.authorId === ME), cb),
    async join(id, name, cat, food) { get(id).people.set(ME, { name, cat, food }); changed(get(id)); },
    async removeParticipant(id, who) { get(id).people.delete(who); changed(get(id)); },
    async saveCard(id, { id: cardId = uid(), text, signature }) {
      get(id).cards.set(cardId, { id: cardId, authorId: ME, text, signature });
      changed(get(id));
    },
    async deleteCard(id, cardId) { get(id).cards.delete(cardId); changed(get(id)); },
    // Дотики: у демо друзі гладять вас самі, а ще відповідають, коли ви торкнулися їх
    async touch(id, to, kind) { const r = get(id); clearTimeout(r.reply); r.reply = setTimeout(() => r.touched?.(to, kind), 2600); },
    watchTouches(id, cb) {
      const r = get(id), some = () => [...r.people.keys()].filter((p) => p !== ME).sort(() => Math.random() - 0.5);
      let left = 0, timer;
      r.touched = (from, kind, at = store.now()) => { if (from && r.people.has(from)) cb({ from, kind, at }); };
      const later = (ms) => { timer = setTimeout(() => { if (!document.hidden) r.touched(some()[0], Math.random() < 0.7 ? "pet" : "poke"); later(30000 + Math.random() * 20000); }, ms); };
      later(16000);
      const away = () => { if (document.hidden) return (left = store.now()); if (left && store.now() - left > 4000) { const at = left + 1000; setTimeout(() => some().slice(0, 2).forEach((p, i) => r.touched(p, "pet", at + i)), 300); } left = 0; };
      document.addEventListener("visibilitychange", away);
      return () => { clearTimeout(timer); clearTimeout(r.reply); r.touched = null; document.removeEventListener("visibilitychange", away); };
    },
    // Біля вікна: у демо друзі зрідка підходять самі, а коли пішли ви, хтось приєднується
    async saveGaze(id, yes) { const r = get(id); clearTimeout(r.join); if (yes) r.gaze.set(ME, store.now()); else r.gaze.delete(ME); r.gazed?.(); if (yes) r.join = setTimeout(() => r.gazer?.(), 6000); },
    watchGaze(id, cb) {
      const r = get(id), timers = []; r.gaze = new Map(); r.gazed = () => cb([...r.gaze].map(([id, at]) => ({ id, at })));
      const home = (p) => { if (r.gaze.has(ME)) return timers.push(setTimeout(home, 5000, p)); r.gaze.delete(p); r.gazed?.(); };
      r.gazer = () => { const p = [...r.people.keys()].filter((x) => x !== ME && !r.gaze.has(x) && x !== r.pen).sort(() => Math.random() - 0.5)[0]; if (!p || r.gaze.size > 3) return; r.gaze.set(p, store.now() + 9e5); r.gazed?.(); timers.push(setTimeout(home, 15000, p)); };
      timers.push(setTimeout(r.gazer, 8000), setInterval(() => { if (!document.hidden && !r.gaze.size) r.gazer(); }, 45000));
      return () => { timers.forEach(clearTimeout); clearTimeout(r.join); r.gazed = r.gazer = null; };
    },
    // Хто пише побажання: "on" пише, "sent" кинув у шапку, "off" передумав. У демо друзі пишуть по черзі
    async saveWriting() {},
    watchWriting(id, cb) {
      const r = get(id), now = new Map(), timers = [], tell = () => cb([...now].map(([id, w]) => ({ id, ...w }))); let n = 0;
      const next = () => { const who = [...r.people.keys()].filter((p) => p !== ME && !r.gaze?.has(p)); if (!who.length) return timers.push(setTimeout(next, 5000)); const p = r.pen = who[(n++ * 5 + 1) % who.length]; now.set(p, { at: store.now() }); tell(); timers.push(setTimeout(() => { now.set(p, { at: store.now(), sent: true }); tell(); r.pen = null; timers.push(setTimeout(next, 9000)); }, 11000)); };
      timers.push(setTimeout(next, 5000));
      return () => { r.pen = null; timers.forEach(clearTimeout); };
    },
    // Присутність у демо: усі активні, крім 3 друзів (вони сплять різними стилями — рибка, булька, Zzz)
    async saveSleep() {},
    watchSleep(id, cb) {
      const r = get(id);
      const pick = () => {
        const who = [...r.people.keys()].filter((p) => p !== ME && !r.gaze?.has(p) && p !== r.pen);
        const sleepy = new Set(who.slice(-3));
        const now = Date.now(), online = new Map();
        for (const p of r.people.keys()) if (!sleepy.has(p)) online.set(p, now);
        cb(online);
      };
      pick();
      const t = setInterval(() => { if (!document.hidden) pick(); }, 6000);
      return () => clearInterval(t);
    },
    // Малюнки на сплячих котиках: у демо зберігаються в пам'яті
    watchDoodles: (id, cb) => watch(id, (r) => new Map(r.doodles), cb),
    async saveDoodle(id, targetId, strokes) { const r = get(id); if (strokes?.length) r.doodles.set(targetId, strokes); else r.doodles.delete(targetId); changed(r); },
    async clearDoodle(id, targetId) { const r = get(id); r.doodles.delete(targetId); changed(r); },
    // Спілкування за столом (чат): у демо друзі живо відповідають після вашої фрази
    async saveChat(id, text) {
      const r = get(id), clean = String(text || "").trim().slice(0, 80);
      if (!clean) return;
      r.chatted?.({ id: ME, text: clean, at: store.now() });
      clearTimeout(r.chatReply);
      r.chatReply = setTimeout(() => {
        const who = [...r.people.keys()].filter((p) => p !== ME && !r.gaze?.has(p));
        if (!who.length) return;
        const replies = ["З Новим роком! 🎄", "Усіх обіймаю! 🤗", "А де олів'є? 🥗", "Підтримую! 🥂", "Оце настрій! 🎉"];
        r.chatted?.({ id: who[Math.floor(Math.random() * who.length)], text: replies[Math.floor(Math.random() * replies.length)], at: store.now() });
      }, 1350);
    },
    watchChat(id, cb) {
      const r = get(id);
      r.chatted = cb;
      return () => { clearTimeout(r.chatReply); r.chatted = null; };
    },
    // Приймач: у демо друзі зрідка самі перемикають мелодію
    async saveSong() {},
    watchSong(id, cb) {
      let timer, n = 0;
      const later = (ms) => { timer = setTimeout(() => { const who = [...get(id).people.keys()].filter((p) => p !== ME); if (!document.hidden && who.length) cb({ from: who[Math.floor(Math.random() * who.length)], song: (n = (n + 1) % 3), at: store.now() }); later(55000 + Math.random() * 25000); }, ms); };
      later(26000);
      return () => clearTimeout(timer);
    },
    watchGifts: (id, cb) => watch(id, (r) => [...r.gifts].flatMap(([who, list]) => list.map((wish) => ({ id: who, wish }))), cb),
    async saveGift(id, wish) { const g = get(id).gifts; g.set(ME, [...(g.get(ME) ?? []), wish]); changed(get(id)); },
    // Лічильника в демо немає
    loadStats: async () => null,
    async saveStats() {},
    async getDraw(id) {
      const r = get(id);
      return { participants: people(r), cards: [...r.cards.values()] };
    },
  };
  return store;
}
