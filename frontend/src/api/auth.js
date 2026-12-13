const requestTimeoutMs = 12_000;

export class AuthApiError extends Error {
  constructor(status) {
    super("Sip could not complete the request.");
    this.status = status;
  }
}

export async function request(path, options) {
  const response = await fetch(`/api${path}`, {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(requestTimeoutMs),
  });

  if (!response.ok) throw new AuthApiError(response.status);
  if (response.status === 204) return;
  return response.json();
}

function post(path, body, accessToken) {
  const headers = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return request(path, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function readSession(session) {
  if (
    session?.token_type !== "bearer" ||
    typeof session.access_token !== "string" ||
    !session.access_token
  ) {
    throw new Error("Sip returned an invalid session.");
  }
  return session.access_token;
}

export async function exchangeGoogleCredential(credential, timezone) {
  const session = await post("/auth/google", {
    id_token: credential,
    timezone,
  });
  return {
    accessToken: readSession(session),
    profile: readProfile(session.user),
  };
}

export async function startPhoneVerification(phone, accessToken) {
  const path = accessToken ? "/auth/phone/link/start" : "/auth/phone/start";
  const response = await post(path, { phone_number: phone }, accessToken);
  if (typeof response?.challenge !== "string" || !response.challenge) {
    throw new Error("Sip returned an invalid verification challenge.");
  }
  return response.challenge;
}

export async function completePhoneVerification(
  challenge,
  code,
  timezone,
  accessToken,
) {
  if (accessToken) {
    await post("/auth/phone/link/verify", { challenge, code }, accessToken);
    return;
  }
  return readSession(
    await post("/auth/phone/verify", { challenge, code, timezone }),
  );
}

export async function getProfile(accessToken) {
  return readProfile(
    await request("/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
  );
}

function readProfile(profile) {
  const textFields = ["name", "timezone", "reminder_start", "reminder_end"];
  if (
    !profile ||
    textFields.some((field) => typeof profile[field] !== "string") ||
    (profile.email !== null && typeof profile.email !== "string") ||
    !Number.isInteger(profile.daily_goal_ml) ||
    !Number.isInteger(profile.reminder_interval_min) ||
    typeof profile.reminder_enabled !== "boolean"
  ) {
    throw new Error("Sip returned an invalid profile.");
  }
  return profile;
}
