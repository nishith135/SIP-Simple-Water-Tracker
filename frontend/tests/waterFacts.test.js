import assert from "node:assert/strict";
import { test } from "node:test";
import { shuffledFacts, swipeDirection } from "../src/pages/waterFacts.js";

test("the fact deck has 20 unique cards", () => {
  assert.equal(new Set(shuffledFacts()).size, 20);
});

test("horizontal swipes navigate without treating vertical scroll or taps as swipes", () => {
  assert.equal(swipeDirection(-40, 10), 1);
  assert.equal(swipeDirection(50, 10), -1);
  assert.equal(swipeDirection(-39, 0), 0);
  assert.equal(swipeDirection(-50, 55), 0);
});
