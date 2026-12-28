// «Мої столи»: за якими столами сидить ця людина. Список живе в цьому браузері, а хто ввійшов через Google, має копію в базі.
const KEY = "shapka.tables";

/** Столи, які ще чекають, ідуть першими (найближчий угорі), далі відкриті (найновіший угорі). */
export function sortTables(list, now) {
  const waiting = list.filter((t) => t.drawAt > now).sort((a, b) => a.drawAt - b.drawAt);
  return [...waiting, ...list.filter((t) => t.drawAt <= now).sort((a, b) => b.drawAt - a.drawAt)];
}

const good = (t) => typeof t?.id === "string" && typeof t.title === "string" && Number.isFinite(t.drawAt);

/** storage: localStorage або null. У демо столи зникають після оновлення, тож і список лише в пам'яті.
 *  cloud: { save(стіл), drop(id) }, копія в базі для тих, хто ввійшов. */
export function createTables(storage, cloud = null) {
  let memory = [];
  const read = () => {
    if (!storage) return memory;
    try {
      const list = JSON.parse(storage.getItem(KEY));
      return Array.isArray(list) ? list.filter(good) : [];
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
      if (list.some((t) => t.id === id)) return;
      write([...list, { id, title, drawAt }]);
      cloud?.save({ id, title, drawAt });
    },
    forget(id) {
      const list = read();
      if (!list.some((t) => t.id === id)) return;
      write(list.filter((t) => t.id !== id));
      cloud?.drop(id);
    },
    /** Додає столи з бази до тих, що тут. Повертає ті, яких ще немає в базі. */
    merge(saved) {
      const list = read(), here = new Set(list.map((t) => t.id)), there = new Set(saved.map((t) => t.id));
      write([...list, ...saved.filter((t) => good(t) && !here.has(t.id)).map(({ id, title, drawAt }) => ({ id, title, drawAt }))]);
      return list.filter((t) => !there.has(t.id));
    },
    clear: () => write([]),
  };
}
