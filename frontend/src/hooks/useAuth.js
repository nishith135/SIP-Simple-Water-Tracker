import { useCallback, useEffect, useRef, useState } from "react";
import {
  AuthApiError,
  clearBrowserSession,
  exchangeGoogleCredential,
  getProfile,
} from "../api/auth.js";

const storageKey = "sip.accessToken";
const browserSessionKey = "sip.browserSession";
const signedOut = { view: "welcome" };

export function useAuth() {
  const [state, setState] = useState({ view: "loading" });
  const signingIn = useRef(false);

  const loadProfile = useCallback(async (accessToken) => {
    setState({ view: "loading" });
    try {
      const profile = await getProfile(accessToken);
      setState({ view: "profile", profile, accessToken });
    } catch (error) {
      if (error instanceof AuthApiError && error.status === 401) {
        sessionStorage.removeItem(storageKey);
        if (!accessToken) window.localStorage.removeItem(browserSessionKey);
        setState({
          ...signedOut,
          message: "Your session expired. Sign in again.",
        });
        return;
      }
      setState({
        view: "retry",
        message: "We couldn't load your profile. Try again.",
      });
    }
  }, []);

  const restore = useCallback(() => {
    const accessToken = sessionStorage.getItem(storageKey);
    if (window.localStorage.getItem(browserSessionKey)) void loadProfile(null);
    else if (accessToken) void loadProfile(accessToken);
    else setState(signedOut);
  }, [loadProfile]);

  useEffect(restore, [restore]);

  useEffect(() => {
    function syncSession(event) {
      if (event.key === browserSessionKey || event.key === null) {
        sessionStorage.removeItem(storageKey);
        window.location.reload();
      }
    }
    window.addEventListener("storage", syncSession);
    return () => window.removeEventListener("storage", syncSession);
  }, []);

  async function signIn(credential) {
    if (signingIn.current) return;
    signingIn.current = true;
    setState({ ...signedOut, busy: true });

    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const profile = await exchangeGoogleCredential(credential, timezone);
      sessionStorage.removeItem(storageKey);
      window.localStorage.setItem(
        browserSessionKey,
        window.crypto.randomUUID(),
      );
      setState({ view: "profile", profile, accessToken: null });
    } catch (error) {
      let message = "Sign-in is unavailable right now. Try again.";
      if (error instanceof AuthApiError && error.status === 401) {
        message = "Google sign-in was rejected. Try signing in again.";
      }
      if (error instanceof AuthApiError && error.status === 422) {
        message =
          "Sip couldn't verify your sign-in details. Check your device timezone and try again.";
      }
      setState({ ...signedOut, message });
    } finally {
      signingIn.current = false;
    }
  }

  async function startSession(accessToken) {
    sessionStorage.setItem(storageKey, accessToken);
    await loadProfile(accessToken);
  }

  async function signOut() {
    if (window.localStorage.getItem(browserSessionKey)) {
      setState({ view: "loading" });
      try {
        await clearBrowserSession();
      } catch {
        setState({
          view: "retry",
          message:
            "Couldn't sign out. Check your connection and tap Sign out again.",
        });
        return;
      }
      window.localStorage.removeItem(browserSessionKey);
    }
    sessionStorage.removeItem(storageKey);
    window.google?.accounts?.id?.disableAutoSelect();
    setState(signedOut);
  }

  return { state, signIn, startSession, signOut, restore };
}
