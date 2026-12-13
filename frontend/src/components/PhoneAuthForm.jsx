import { useState } from "react";
import { usePhoneAuth } from "../hooks/usePhoneAuth.js";

export default function PhoneAuthForm({ accessToken, onSession, onCancel }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const { challenge, busy, message, linked, send, verify, reset } =
    usePhoneAuth({ accessToken, onSession });
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(
    window.location.hostname,
  );

  if (window.location.protocol !== "https:" && !local) {
    return (
      <div className="phone-form">
        <p role="alert">Phone sign-in requires an HTTPS address.</p>
        <button className="pill" onClick={onCancel} type="button">
          Back
        </button>
      </div>
    );
  }
  if (linked) {
    return (
      <p role="status">
        Phone linked. You can use it to sign in to this account.
      </p>
    );
  }

  return (
    <form
      className="phone-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (challenge) void verify(code);
        else void send(phone);
      }}
    >
      {!challenge ? (
        <label>
          Phone number with country code
          <input
            type="tel"
            autoComplete="tel"
            placeholder="+919876543210"
            required
            maxLength={16}
            pattern="[+][1-9][0-9]{7,14}"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            disabled={busy}
          />
        </label>
      ) : (
        <label>
          Six-digit SMS code
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            pattern="[0-9]{6}"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            disabled={busy}
          />
        </label>
      )}
      {message && <p role="alert">{message}</p>}
      <button className="pill" type="submit" disabled={busy}>
        {busy ? "Please wait…" : challenge ? "Verify code" : "Send code"}
      </button>
      {challenge && (
        <button
          className="pill"
          type="button"
          disabled={busy}
          onClick={() => {
            setCode("");
            reset();
          }}
        >
          Request another code
        </button>
      )}
      <button className="pill" type="button" disabled={busy} onClick={onCancel}>
        Back
      </button>
    </form>
  );
}
