// Вхід через Google, необов'язковий: щоб «Мої столи» були на всіх пристроях. Без нього гра працює як завжди.

/** Браузери всередині інших застосунків: Google там не дозволяє входити. */
export const isInApp = (agent) => /Instagram|FBAN|FBAV|Telegram|Viber|TikTok|; wv\)/.test(agent);

/** Що сказати людині, коли вхід не вдався. null: вона сама закрила вікно. */
export function problem(code) {
  if (["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"].includes(code)) return null;
  if (code === "auth/popup-blocked") return "Телефон не дав відкрити вікно Google. Дозвольте спливні вікна й спробуйте ще раз.";
  if (["auth/operation-not-allowed", "auth/unauthorized-domain", "permission-denied"].includes(code)) return "Вхід через Google ще налаштовується. Грати можна й без нього.";
  return "Не вдалося ввійти. Перевірте інтернет і спробуйте ще раз.";
}

export function createAccount({ h, button, note, toast, exit, tone, store, tables, home, leaving = async () => {}, joined = () => {} }) {
  /** Зводить столи з телефона й з бази. Повертає, чи з'явилися нові. */
  async function sync() {
    const before = tables.list(store.now()).length;
    await Promise.all(tables.merge(await store.loadTables()).map((t) => store.saveTable(t)));
    return tables.list(store.now()).length > before;
  }
  const failed = (e) => { console.error(e); const text = problem(e?.code); if (text) toast(text); };
  const ask = (title, texts, ...buttons) => { tone("home"); exit(home); note(h("div", { className: "stack" }, h("h1", { textContent: title }), ...texts.map((textContent) => h("p", { textContent })), ...buttons)); };
  /** Поки чекаємо, кнопка не натискається вдруге. */
  const busy = (action) => async (e) => { const b = e.currentTarget; b.disabled = true; try { await action(); } catch (err) { failed(err); } finally { b.disabled = false; } };
  const finish = async () => { try { await sync(); toast("Готово! Ваші столи тепер з вами на всіх пристроях."); } catch (e) { failed(e); } home(); };

  const enter = busy(async () => {
    if (isInApp(navigator.userAgent)) return toast("Тут Google не дозволяє входити. Відкрийте гру в Chrome або Safari.");
    const pass = await store.login();
    if (!pass) { joined(); return finish(); }
    // Цим акаунтом уже грають на іншому пристрої, а тут людина була гостем
    const open = tables.list(store.now()).filter((t) => t.drawAt > store.now()).map((t) => t.id);
    const move = async () => { await leaving(); await store.moveTo(pass, open); location.reload(); };
    if (!open.length) return move();
    ask("З поверненням!", ["Цей акаунт уже грає на іншому пристрої. Перенесемо до нього котика й побажання звідси.", "Якщо якийсь стіл ви накрили тут, прибирати з нього друзів після цього не вийде."],
      button("Перенести", busy(move), "main"), button("Не зараз", home));
  });
  const leave = () => ask("Вийти з акаунта?", ["Столи збережено у вашому акаунті. На цьому пристрої список очиститься, доки не ввійдете знову."],
    button("Вийти", busy(async () => { await sync(); await store.logout(); tables.clear(); if (store.demo) home(); else location.reload(); }), "main"), button("Лишитися", home));

  /** Звична кнопка Google. Значок офіційний, з сервера Google; без інтернету його просто не видно. */
  const offer = () => h("div", { className: "keep" },
    h("p", { textContent: "Щоб не загубити свої побажання" }),
    h("button", { type: "button", className: "google", onclick: enter }, h("img", { src: "https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg", alt: "", width: 20, height: 20 }), "Увійти через Google"));

  return {
    sync,
    /** Над «Новий стіл» на екрані «Мої столи». */
    row() {
      const who = store.account();
      return who ? h("div", { className: "signed" }, h("span", { textContent: `Столи збережено: ${who.name}` }), button("Вийти", leave, "link")) : offer();
    },
    /** На першій сторінці: для тих, хто відкрив гру на новому пристрої. */
    link: () => (store.account() ? null : offer()),
  };
}
