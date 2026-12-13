import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getWaterDay,
  saveDailyGoal,
  saveWater,
  undoWater,
} from "../src/api/water.js";

test("records a sip with a retry ID and reads the requested day with the bearer token", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ total_ml: 150 }),
  );
  assert.deepEqual(await saveWater("test-token", 150, "same-request"), {
    total_ml: 150,
  });
  await getWaterDay("test-token", "2026-12-12");
  const [[writeUrl, write], [readUrl, read]] = fetch.mock.calls.map(
    ({ arguments: args }) => args,
  );
  assert.equal(writeUrl, "/api/water/logs");
  assert.equal(write.method, "POST");
  assert.equal(write.headers.Authorization, "Bearer test-token");
  assert.deepEqual(JSON.parse(write.body), {
    amount_ml: 150,
    request_id: "same-request",
  });
  assert.equal(readUrl, "/api/water/day?day=2026-12-12");
  assert.equal(read.headers.Authorization, "Bearer test-token");
});

test("undo targets one entry and goal edits use the current bearer session", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({}),
  );
  await undoWater("test-token", 12);
  await saveDailyGoal("test-token", 1800);
  const [[undoUrl, undo], [goalUrl, goal]] = fetch.mock.calls.map(
    ({ arguments: args }) => args,
  );
  assert.equal(undoUrl, "/api/water/logs/12");
  assert.equal(undo.method, "DELETE");
  assert.equal(undo.headers.Authorization, "Bearer test-token");
  assert.equal(goalUrl, "/api/me/goal");
  assert.equal(goal.method, "PATCH");
  assert.equal(goal.headers.Authorization, "Bearer test-token");
  assert.deepEqual(JSON.parse(goal.body), { daily_goal_ml: 1800 });
});
