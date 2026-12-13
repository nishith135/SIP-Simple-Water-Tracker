import { useRef, useState } from "react";
import GoogleSignIn from "../components/GoogleSignIn.jsx";
import PhoneAuthForm from "../components/PhoneAuthForm.jsx";
import StitchScreen from "../components/StitchScreen.jsx";

import { shuffledFacts, swipeDirection } from "./waterFacts.js";

const indicatorCount = 4;

export default function Welcome({
  busy,
  message,
  onCredential,
  onPhoneSession,
}) {
  const [deck] = useState(shuffledFacts);
  const [fact, setFact] = useState(0);
  const [showPhone, setShowPhone] = useState(false);
  const touch = useRef(null);

  function move(direction) {
    setFact((current) => (current + direction + deck.length) % deck.length);
  }

  function adapt(node) {
    if (node.id === "horizon-fact") {
      return {
        props: {
          className: node.className + " sip-water-fact",
          "aria-live": "polite",
          tabIndex: 0,
        },
        children: deck[fact],
      };
    }
    if (node.matches("article") && node.querySelector("#horizon-fact")) {
      return {
        props: {
          className: node.className + " sip-fact-card",
          onTouchStart: (event) => {
            const point = event.touches[0];
            touch.current =
              event.touches.length === 1
                ? [point.clientX, point.clientY]
                : null;
          },
          onTouchCancel: () => {
            touch.current = null;
          },
          onTouchEnd: (event) => {
            const start = touch.current;
            touch.current = null;
            if (!start || event.touches.length) return;
            const point = event.changedTouches[0];
            const direction = swipeDirection(
              point.clientX - start[0],
              point.clientY - start[1],
            );
            if (direction) move(direction);
          },
        },
      };
    }
    if (node.id === "horizon-fact-dots") {
      return {
        props: { "aria-hidden": true },
        children: Array.from({ length: indicatorCount }, (_, index) => (
          <span
            key={index}
            className="sip-fact-dot"
            data-active={index === fact % indicatorCount}
          />
        )),
      };
    }
    if (node.matches("button") && node.textContent.trim() === "Shuffle") {
      return {
        props: {
          onClick: () => move(1),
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
