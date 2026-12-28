import test from "node:test";
import assert from "node:assert/strict";
import { isInApp, problem } from "../site/js/account.js";

test("у браузері всередині Instagram чи Telegram вхід через Google не пропонуємо", () => {
  assert.ok(isInApp("Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 Instagram 300.0"));
  assert.ok(isInApp("Mozilla/5.0 (Linux; Android 14; Pixel; wv) Chrome/120 Mobile"));
  assert.ok(!isInApp("Mozilla/5.0 (Linux; Android 14; Pixel) AppleWebKit Chrome/120 Mobile Safari/537.36"));
});
test("закрите вікно Google не лякає помилкою, решта пояснюється", () => {
  assert.equal(problem("auth/popup-closed-by-user"), null);
  for (const c of ["auth/popup-blocked", "auth/operation-not-allowed", "permission-denied", undefined]) assert.ok(problem(c));
});
