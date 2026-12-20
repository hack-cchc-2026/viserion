import assert from "node:assert/strict";
import test from "node:test";
import { isDemoLoginEnabled } from "./demo-login-flag.ts";

test("add-demo-quick-login 2.1: only the exact value true enables quick login", () => {
  assert.equal(isDemoLoginEnabled("true"), true);
  assert.equal(isDemoLoginEnabled("false"), false);
  assert.equal(isDemoLoginEnabled(""), false);
  assert.equal(isDemoLoginEnabled(undefined), false);
  assert.equal(isDemoLoginEnabled("TRUE"), false);
  assert.equal(isDemoLoginEnabled("1"), false);
});
