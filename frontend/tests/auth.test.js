import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AuthApiError,
  completePhoneVerification,
  exchangeGoogleCredential,
  getProfile,
  startPhoneVerification,
} from "../src/api/auth.js";

test("phone start exchanges the number for a stateless challenge", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ challenge: "phone-proof" }),
  );
  assert.equal(await startPhoneVerification("+12025550101"), "phone-proof");
  const {
    arguments: [url, options],
  } = fetch.mock.calls[0];
  assert.equal(url, "/api/auth/phone/start");
  assert.deepEqual(JSON.parse(options.body), { phone_number: "+12025550101" });
  assert.equal(options.headers.Authorization, undefined);
});

test("phone sign-in exchanges the code for a Sip session", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ access_token: "sip-token", token_type: "bearer" }),
  );
  assert.equal(
    await completePhoneVerification("phone-proof", "012345", "UTC"),
    "sip-token",
  );
  const {
    arguments: [url, options],
  } = fetch.mock.calls[0];
  assert.equal(url, "/api/auth/phone/verify");
  assert.deepEqual(JSON.parse(options.body), {
    challenge: "phone-proof",
    code: "012345",
    timezone: "UTC",
  });
});

test("phone linking uses the existing session and accepts an empty success response", async (t) => {
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 204 }),
  );
  assert.equal(
    await completePhoneVerification(
      "phone-proof",
      "012345",
      "UTC",
      "sip-token",
    ),
    undefined,
  );
  const {
    arguments: [url, options],
  } = fetch.mock.calls[0];
  assert.equal(url, "/api/auth/phone/link/verify");
  assert.equal(options.headers.Authorization, "Bearer sip-token");
  assert.deepEqual(JSON.parse(options.body), {
    challenge: "phone-proof",
    code: "012345",
  });
});

const googleProfile = {
  name: "Example User",
  email: "example@example.com",
  timezone: "Asia/Kolkata",
  daily_goal_ml: 2500,
  reminder_enabled: false,
  reminder_start: "08:00:00",
  reminder_end: "22:00:00",
  reminder_interval_min: 120,
};

test("exchanges Google credentials for both the token and validated profile", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      access_token: "sip-token",
      token_type: "bearer",
      user: googleProfile,
    }),
  );

  assert.deepEqual(
    await exchangeGoogleCredential("google-credential", "Asia/Kolkata"),
    { accessToken: "sip-token", profile: googleProfile },
  );
  const [[url, options]] = request.mock.calls.map(
    ({ arguments: args }) => args,
  );
  assert.equal(url, "/api/auth/google");
  assert.equal(options.method, "POST");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(options.body), {
    id_token: "google-credential",
    timezone: "Asia/Kolkata",
  });
});

test("rejects a Google session with a malformed profile", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      access_token: "sip-token",
      token_type: "bearer",
      user: { id: 1 },
    }),
  );
  await assert.rejects(
    exchangeGoogleCredential("credential", "UTC"),
    /invalid profile/,
  );
});

test("loads the current profile using only the Sip bearer token", async (t) => {
  const profile = {
    name: "Example User",
    email: "example@example.com",
    timezone: "Asia/Kolkata",
    daily_goal_ml: 2500,
    reminder_enabled: false,
    reminder_start: "08:00:00",
    reminder_end: "22:00:00",
    reminder_interval_min: 120,
  };
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json(profile),
  );
  assert.deepEqual(await getProfile("sip-token"), profile);
  const {
    arguments: [url, options],
  } = request.mock.calls[0];
  assert.equal(url, "/api/me");
  assert.deepEqual(options.headers, { Authorization: "Bearer sip-token" });
  assert.equal(options.cache, "no-store");
});

test("preserves the 401 status on rejected credentials and expired sessions", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ detail: "Unauthorized" }, { status: 401 }),
  );
  const rejected = (error) =>
    error instanceof AuthApiError && error.status === 401;
  await assert.rejects(exchangeGoogleCredential("rejected", "UTC"), rejected);
  await assert.rejects(getProfile("expired"), rejected);
});

test("rejects malformed success responses without creating a session or profile", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ name: "Incomplete" }),
  );
  await assert.rejects(
    exchangeGoogleCredential("google-credential", "UTC"),
    /invalid session/,
  );
  await assert.rejects(getProfile("sip-token"), /invalid profile/);
});
