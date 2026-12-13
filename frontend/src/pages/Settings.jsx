import { useState } from "react";
import PhoneAuthForm from "../components/PhoneAuthForm.jsx";
import StitchScreen from "../components/StitchScreen.jsx";

const minGoal = 1000;
const maxGoal = 5000;

export default function Settings({
  profile,
  accessToken,
  onSignOut,
  navigation,
  water,
}) {
  const [linkPhone, setLinkPhone] = useState(false);
  const goal = water.day?.goal_ml ?? profile.daily_goal_ml;

  function adapt(node) {
    const nav = navigation(node);
    if (nav) return nav;
    if (node.matches("article") && node.querySelector("#reminder-toggle"))
      return null;
    if (node.id === "goal-value") {
      return {
        children: goal.toLocaleString() + " ml",
        props: { "aria-live": "polite" },
      };
    }
    if (node.matches("header")) {
      return {
        after: (
          <section className="sip-account" aria-label="Account">
            <strong>{profile.name}</strong>
            {profile.email && <span>{profile.email}</span>}
            <span>{profile.timezone}</span>
            {import.meta.env.VITE_PHONE_AUTH_ENABLED === "true" &&
              profile.email &&
              (linkPhone ? (
                <PhoneAuthForm
                  accessToken={accessToken}
                  onCancel={() => setLinkPhone(false)}
                />
              ) : (
                <button
                  type="button"
                  className="pill"
                  onClick={() => setLinkPhone(true)}
                >
                  Link a phone number
                </button>
              ))}
          </section>
        ),
      };
    }
    if (!node.matches("button")) return;
    const label = node.getAttribute("aria-label");
    if (
      label === "Decrease daily goal by 100 ml" ||
      label === "Increase daily goal by 100 ml"
    ) {
      const delta = label.startsWith("Decrease") ? -100 : 100;
      const next = Math.min(maxGoal, Math.max(minGoal, goal + delta));
      return {
        props: {
          disabled: !water.day || water.saving || next === goal,
          onClick: () => void water.changeGoal(next),
        },
      };
    }
    if (node.textContent.trim() === "Sign out")
      return { props: { onClick: onSignOut } };
    return null;
  }

  return (
    <StitchScreen
      screen="settings"
      adapt={adapt}
      notice={
        water.error ? (
          <>
            <span role="alert">{water.error}</span>{" "}
            {!water.day && (
              <button className="pill" type="button" onClick={water.retry}>
                Retry
              </button>
            )}
          </>
        ) : undefined
      }
    />
  );
}
