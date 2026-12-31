import test from "node:test";
import assert from "node:assert/strict";
import { encodeDoodle, decodeDoodle, SAMPLE_DOODLE } from "../site/js/doodle.js";

test("малюнок переживає збереження в базі (encodeDoodle / decodeDoodle) без змін", () => {
  const raw = encodeDoodle(SAMPLE_DOODLE);
  assert.ok(raw.length > 0 && raw.length <= 12000);
  assert.match(raw, /^[0-9a-f#:,;|-]+$/);
  const back = decodeDoodle(raw);
  assert.equal(back.length, SAMPLE_DOODLE.length);
  assert.equal(back[0].c, SAMPLE_DOODLE[0].c);
  assert.deepEqual(back[0].p, SAMPLE_DOODLE[0].p);
});

test("порожні, биті або занадто великі малюнки безпечно обрізаються й не ламають гру", () => {
  assert.equal(encodeDoodle([]), "");
  assert.deepEqual(decodeDoodle(""), []);
  assert.deepEqual(decodeDoodle("<script>alert(1)</script>"), []);
  const huge = Array.from({ length: 80 }, () => ({
    c: "#ff3b5c",
    w: 10,
    p: Array.from({ length: 200 }, (_, i) => [i, -i]),
  }));
  const raw = encodeDoodle(huge);
  assert.ok(raw.length <= 11500);
  assert.match(raw, /^[0-9a-f#:,;|-]+$/);
});
