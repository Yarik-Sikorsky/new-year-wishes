// «Мої столи»: за якими столами сидить ця людина. Список живе лише в цьому браузері, у базі його немає.
const KEY = "shapka.tables";

/** Столи, які ще чекають, ідуть першими (найближчий угорі), далі відкриті (найновіший угорі). */
export function sortTables(list, now) {
  const waiting = list.filter((t) => t.drawAt > now).sort((a, b) => a.drawAt - b.drawAt);
  return [...waiting, ...list.filter((t) => t.drawAt <= now).sort((a, b) => b.drawAt - a.drawAt)];
}

/** storage: localStorage або null. У демо столи зникають після оновлення, тож і список лише в пам'яті. */
export function createTables(storage) {
  let memory = [];
  const read = () => {
    if (!storage) return memory;
    try {
      const list = JSON.parse(storage.getItem(KEY));
      return Array.isArray(list) ? list.filter((t) => typeof t?.id === "string" && typeof t.title === "string" && Number.isFinite(t.drawAt)) : [];
    } catch { return memory; } // браузер заборонив сховище або запис зіпсовано
  };
  const write = (list) => {
    memory = list;
    try { storage?.setItem(KEY, JSON.stringify(list)); } catch { /* список проживе до закриття сторінки */ }
  };
  return {
    list: (now) => sortTables(read(), now),
    remember({ id, title, drawAt }) {
      const list = read();
      if (!list.some((t) => t.id === id)) write([...list, { id, title, drawAt }]);
    },
    forget(id) {
      const list = read();
      if (list.some((t) => t.id === id)) write(list.filter((t) => t.id !== id));
    },
  };
}
