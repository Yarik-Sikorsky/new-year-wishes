// Чесна гра: обмеження й перевірки, які не залежать від доброї волі учасника. Чиста логіка, без бази.

/** Скільки побажань одна людина може тримати в шапці. Те саме число стоїть у firestore.rules. */
export const MAX_CARDS = 20;

/** Скільки котиків вміщує стіл разом з організатором. Перевіряє лише гра, у правилах бази цього немає. */
export const MAX_CATS = 70;
/** Чи зайнято всі місця для того, хто ще не сів. Організаторові місце є завжди. */
export const isFull = (people, me, ownerId) => me !== ownerId && people.length >= MAX_CATS && !people.some((p) => p.id === me);

/** Номер для нової картки: «я_0» … «я_19». Інших номерів база не приймає, тому шапку не засипати. */
export function freeSlot(me, usedIds, random = Math.random) {
  const free = Array.from({ length: MAX_CARDS }, (_, i) => `${me}_${i}`).filter((id) => !usedIds.includes(id));
  return free[Math.floor(random() * free.length)] ?? null;
}

/** Картки перед розподілом: без карток людей, яких прибрали зі столу. Підпис беремо зі списку
 *  учасників, а не з картки: так не підписатися чужим іменем. */
export function honestCards(participants, cards) {
  const names = new Map(participants.map((p) => [p.id, p.name]));
  return cards.filter((c) => names.has(c.authorId)).map((c) => ({ ...c, signature: c.signature ? names.get(c.authorId) : null }));
}
