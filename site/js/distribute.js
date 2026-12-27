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
 * Роздає всі картки учасникам.
 * Правила: 1) ніхто не отримує власну картку (виняток: учасник лише один);
 *          2) карток у всіх порівну, наскільки це дозволяє правило 1.
 * @param {{id:string,name:string}[]} participants
 * @param {{id:string,authorId:string,text:string}[]} cards
 * @returns {{participant:object, cards:object[]}[]} у порядку черги
 */
export function distribute(participants, cards, roomId) {
  if (!participants.length) return [];
  const sorted = [...cards].sort(byId);
  const random = randomFrom([roomId, ...sorted.map((c) => c.id)].join("|"));
  const hands = shuffle([...participants].sort(byId), random).map((participant) => ({ participant, cards: [] }));
  const canTake = (hand, card) => hands.length === 1 || hand.participant.id !== card.authorId;

  for (const card of shuffle(sorted, random)) {
    const allowed = hands.filter((h) => canTake(h, card));
    const least = Math.min(...allowed.map((h) => h.cards.length));
    const candidates = allowed.filter((h) => h.cards.length === least);
    candidates[Math.floor(random() * candidates.length)].cards.push(card);
  }
  while (hands.some((h) => rebalance(h, hands, canTake)));
  return hands.map((h) => ({ ...h, cards: shuffle(h.cards, random) }));
}

// Якщо в когось на 2+ картки більше, передаємо одну далі, за потреби ланцюжком.
function rebalance(start, hands, canTake) {
  const cameFrom = new Map([[start, null]]);
  const queue = [start];
  for (const from of queue) {
    if (start.cards.length - from.cards.length >= 2) {
      for (let to = from; cameFrom.get(to); to = cameFrom.get(to).from) {
        const { from: giver, card } = cameFrom.get(to);
        giver.cards.splice(giver.cards.indexOf(card), 1);
        to.cards.push(card);
      }
      return true;
    }
    for (const to of hands) {
      if (cameFrom.has(to)) continue;
      const card = from.cards.find((c) => canTake(to, c));
      if (card) {
        cameFrom.set(to, { from, card });
        queue.push(to);
      }
    }
  }
  return false;
}

/** Черга показу, як із шапкою: по одному листочку по колу. */
export function revealOrder(hands) {
  const rounds = Math.max(0, ...hands.map((h) => h.cards.length));
  const steps = [];
  for (let r = 0; r < rounds; r++)
    for (const h of hands) if (h.cards[r]) steps.push({ participant: h.participant, card: h.cards[r] });
  return steps;
}
