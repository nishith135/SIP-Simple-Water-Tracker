import { useEffect, useRef, useState } from "react";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const googleScriptUrl = "https://accounts.google.com/gsi/client";
const loadTimeoutMs = 12_000;

export default function GoogleSignIn({ busy, onCredential }) {
  const host = useRef(null);
  const credentialHandler = useRef(onCredential);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    credentialHandler.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId) return;

    const container = host.current;
    let active = true;
    let timeout;
    let script;

    function renderButton() {
      if (!active) return;
      window.clearTimeout(timeout);

      const googleId = window.google?.accounts?.id;
      if (!googleId) {
        setStatus("error");
        return;
      }

      googleId.initialize({
        client_id: clientId,
        callback: ({ credential }) => {
          if (active && credential) void credentialHandler.current(credential);
        },
      });
      googleId.renderButton(container, {
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "continue_with",
        width: Math.min(container.clientWidth, 400),
      });
      setStatus("ready");
    }

    if (window.google?.accounts?.id) {
      renderButton();
    } else {
      script = document.createElement("script");
      script.src = googleScriptUrl;
      script.async = true;
      script.onload = renderButton;
      script.onerror = () => {
        window.clearTimeout(timeout);
        setStatus("error");
      };
      timeout = window.setTimeout(() => {
        script.remove();
        setStatus("error");
      }, loadTimeoutMs);
      document.head.append(script);
    }

    return () => {
      active = false;
      window.clearTimeout(timeout);
      script?.remove();
      container.replaceChildren();
    };
  }, [attempt]);

  if (!clientId) return <p role="alert">Google sign-in is not configured.</p>;

  return (
    <>
      <div className="google-button" ref={host} inert={busy || undefined} />
      {busy && <p role="status">Signing in…</p>}
      {!busy && status === "loading" && (
        <p role="status">Loading Google sign-in…</p>
      )}
      {status === "error" && (
        <div className="sign-in-error">
          <p role="alert">Google sign-in couldn't load.</p>
          <button
            className="pill"
            type="button"
            onClick={() => {
              setStatus("loading");
              setAttempt(attempt + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
    </>
  );
}
