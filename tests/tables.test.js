import test from "node:test";
import assert from "node:assert/strict";
import { createTables, sortTables } from "../site/js/tables.js";

const fake = (text = null) => ({ text, getItem() { return this.text; }, setItem(_, v) { this.text = v; } });
const T = (id, drawAt) => ({ id, title: "Стіл " + id, drawAt });

test("спершу найближчі столи, потім уже відкриті", () => {
  assert.deepEqual(sortTables([T("old", 1), T("far", 90), T("new", 8), T("near", 20)], 10).map((t) => t.id), ["near", "far", "new", "old"]);
});
test("список переживає оновлення сторінки, повторів немає", () => {
  const s = fake(), a = createTables(s);
  a.remember({ ...T("a", 5), ownerId: "x" }); a.remember(T("a", 5)); a.remember(T("b", 6));
  assert.deepEqual(createTables(s).list(0), [T("a", 5), T("b", 6)]);
  createTables(s).forget("a");
  assert.deepEqual(a.list(0), [T("b", 6)]);
});
test("зіпсований запис або заборонене сховище не ламають гру", () => {
  assert.deepEqual(createTables(fake("{oops")).list(0), []);
  assert.deepEqual(createTables(fake('[null,{"id":1}]')).list(0), []);
  const t = createTables({ getItem() { throw new Error(); }, setItem() { throw new Error(); } });
  t.remember(T("a", 5));
  assert.deepEqual(t.list(0), [T("a", 5)]);
});
test("після входу списки зводяться: нічого не губиться й не повторюється", () => {
  const log = [], t = createTables(fake(), { save: (x) => log.push("+" + x.id), drop: (id) => log.push("-" + id) });
  t.remember(T("a", 5)); t.remember(T("a", 5)); t.remember(T("b", 6)); t.forget("b"); t.forget("b");
  assert.deepEqual(log, ["+a", "+b", "-b"]);
  assert.deepEqual(t.merge([T("c", 7), { id: "bad" }]).map((x) => x.id), ["a"]);
  assert.deepEqual(t.list(0).map((x) => x.id), ["a", "c"]);
  t.clear();
  assert.deepEqual(t.list(0), []);
});
