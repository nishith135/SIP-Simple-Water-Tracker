import { useRef, useState } from "react";
import {
  AuthApiError,
  completePhoneVerification,
  startPhoneVerification,
} from "../api/auth.js";

const errorMessage = {
  401: "The code or session may have expired. Request a new code or sign in again.",
  403: "Phone verification requires HTTPS on this device.",
  409: "This phone number can't be linked to this account.",
  422: "Check the country code, phone number, and six-digit code.",
  429: "Too many attempts. Wait a few minutes and try again.",
  503: "SMS verification is unavailable right now. Try again later.",
};

export function usePhoneAuth({ accessToken, onSession }) {
  const [challenge, setChallenge] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [linked, setLinked] = useState(false);
  const pending = useRef(false);

  async function run(task) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setMessage("");
    try {
      await task();
    } catch (error) {
      const fallback = "Phone verification couldn't be completed. Try again.";
      setMessage(
        error instanceof AuthApiError
          ? (errorMessage[error.status] ?? fallback)
          : fallback,
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function send(number) {
    return run(async () =>
      setChallenge(await startPhoneVerification(number, accessToken)),
    );
  }

  function verify(code) {
    return run(async () => {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const session = await completePhoneVerification(
        challenge,
        code,
        timezone,
        accessToken,
      );
      if (accessToken !== undefined) setLinked(true);
      else await onSession(session);
    });
  }

  function reset() {
    setChallenge(null);
    setMessage("");
  }

  return { challenge, busy, message, linked, send, verify, reset };
}
