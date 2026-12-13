import { useState } from "react";
import GoogleSignIn from "../components/GoogleSignIn.jsx";
import PhoneAuthForm from "../components/PhoneAuthForm.jsx";
import StitchScreen from "../components/StitchScreen.jsx";

const facts = [
  "Water cushions your joints.",
  "Water helps your body regulate its temperature.",
  "Your body loses water throughout the day, even at rest.",
  "You get water from food as well as drinks.",
];

export default function Welcome({
  busy,
  message,
  onCredential,
  onPhoneSession,
}) {
  const [fact, setFact] = useState(0);
  const [showPhone, setShowPhone] = useState(false);

  function adapt(node) {
    if (node.id === "horizon-fact") {
      return { props: { "aria-live": "polite" }, children: facts[fact] };
    }
    if (node.matches("button") && node.textContent.trim() === "Shuffle") {
      return {
        props: {
          onClick: () => setFact((current) => (current + 1) % facts.length),
        },
      };
    }
    if (node.matches('[data-component-id="button-google"]')) {
      return {
        element: showPhone ? (
          <PhoneAuthForm
            onSession={onPhoneSession}
            onCancel={() => setShowPhone(false)}
          />
        ) : (
          <>
            <GoogleSignIn busy={busy} onCredential={onCredential} />
            {import.meta.env.VITE_PHONE_AUTH_ENABLED === "true" && (
              <button
                className="pill"
                type="button"
                disabled={busy}
                onClick={() => setShowPhone(true)}
              >
                Continue with phone
              </button>
            )}
            {message && <p role="alert">{message}</p>}
          </>
        ),
      };
    }
  }

  return <StitchScreen screen="welcome" adapt={adapt} />;
}
