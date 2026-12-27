// Чиста логіка розподілу: без бази, без сторінки. Саме тому її легко тестувати.
//
// Випадковість «керована»: з однаковим seed результат завжди однаковий.
// Тому кожен телефон рахує розподіл сам, і в усіх виходить те саме.

function randomFrom(seed) {
  let a = 2166136261;
  for (const ch of seed) a = Math.imul(a ^ ch.codePointAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * Роздає всі картки учасникам навмання й порівну (різниця не більше ніж одна картка).
 * Власна картка теж може повернутися до автора, як у справжній шапці.
 * @param {{id:string,name:string}[]} participants
 * @param {{id:string,authorId:string,text:string}[]} cards
 * @returns {{participant:object, cards:object[]}[]} у порядку черги
 */
export function distribute(participants, cards, roomId) {
  if (!participants.length) return [];
  const sorted = [...cards].sort(byId);
  const random = randomFrom([roomId, ...sorted.map((c) => c.id)].join("|"));
  const hands = shuffle([...participants].sort(byId), random).map((participant) => ({ participant, cards: [] }));
  shuffle(sorted, random).forEach((card, i) => hands[i % hands.length].cards.push(card));
  return hands;
}

/** Черга показу, як із шапкою: по одному листочку по колу. */
export function revealOrder(hands) {
  const rounds = Math.max(0, ...hands.map((h) => h.cards.length));
  const steps = [];
  for (let r = 0; r < rounds; r++)
    for (const h of hands) if (h.cards[r]) steps.push({ participant: h.participant, card: h.cards[r] });
  return steps;
}
