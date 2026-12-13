import { useEffect, useState } from "react";
import StitchScreen from "../components/StitchScreen.jsx";
import { useWaterDay } from "../hooks/useWaterDay.js";
import Calendar from "./Calendar.jsx";
import Settings from "./Settings.jsx";

const screens = new Set(["home", "calendar", "settings", "custom"]);
const tabs = new Map([
  ["tab-home", "home"],
  ["tab-calendar", "calendar"],
  ["tab-settings", "settings"],
]);
const minimumAmount = 50;
const maximumAmount = 2000;

function currentScreen() {
  const page = window.location.hash.slice(1);
  return screens.has(page) ? page : "home";
}

function Home({ profile, navigate, navigation, water }) {
  const firstName = profile.name.trim().split(/\s+/)[0] || "there";
  const goal = water.day?.goal_ml ?? profile.daily_goal_ml;
  const goalReached = water.day !== null && water.day.total_ml >= goal;
  const remaining = Math.min(
    288,
    Math.max(0, Math.round(288 * (1 - (water.day?.total_ml ?? 0) / goal))),
  );
  const date = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: profile.timezone,
  }).format(new Date());

  function adapt(node) {
    const nav = navigation(node);
    if (nav) return nav;
    const label = node.textContent.trim();
    if (node.matches("h1")) {
      return {
        props: {
          title: profile.name,
          style: { whiteSpace: "normal", overflowWrap: "anywhere" },
        },
        children: "Hi, " + firstName,
      };
    }
    if (node.matches("header p")) return { children: date };
    if (node.matches('[aria-label$="profile avatar"]')) {
      return {
        props: { "aria-label": profile.name + " profile avatar" },
        children: firstName.charAt(0).toUpperCase(),
      };
    }
    if (node.matches('[aria-label$="hydration streak"]')) return null;
    if (
      !goalReached &&
      node.matches('[aria-label="Daily hydration goal reached"]')
    ) {
      return { props: { "aria-label": "Daily hydration goal" } };
    }
    if (node.matches("span") && label === "2,500 ml") {
      const amount = water.day?.total_ml;
      return {
        children: amount == null ? "— ml" : amount.toLocaleString() + " ml",
      };
    }
    if (!goalReached && node.matches("span") && label === "Goal reached!")
      return {
        children: `of ${goal.toLocaleString()} ml today`,
      };
    if (
      !goalReached &&
      node.firstElementChild?.matches('[data-component-id="card-celebration"]')
    ) {
      return null;
    }
    if (node.matches('[data-component-id="card-reminders-prompt"]'))
      return null;
    if (!goalReached && node.matches("svg.animate-sparkle")) return null;
    if (!goalReached && node.matches('g[clip-path="url(#fullClip)"] > *')) {
      if (node.matches("rect"))
        return { props: { y: remaining, height: 288 - remaining } };
      if (
        !node.matches("circle") ||
        Number(node.getAttribute("cy")) < remaining
      )
        return null;
    }
    if (!node.matches("button")) return;
    if (node.getAttribute("aria-label") === "Add custom water amount") {
      return { props: { onClick: () => navigate("custom") } };
    }
    if (["150 ml", "250 ml", "500 ml"].includes(label)) {
      return {
        props: {
          disabled: water.saving || !water.day,
          onClick: ({ currentTarget }) => {
            const rest = window.getComputedStyle(currentTarget).backgroundColor;
            currentTarget.animate(
              [
                { backgroundColor: "#bdeeff", offset: 0 },
                { backgroundColor: "#bdeeff", offset: 0.45 },
                { backgroundColor: rest, offset: 1 },
              ],
              { duration: 240, easing: "ease-out" },
            );
            void water.add(Number.parseInt(label, 10));
          },
        },
      };
    }
    if (label.startsWith("Undo last sip")) {
      if (!water.day?.entries.length) return null;
      return {
        props: { disabled: water.saving, onClick: () => void water.undo() },
        children: "Undo last sip",
      };
    }
    return null;
  }

  return (
    <>
      <StitchScreen
        screen={goalReached ? "goal" : "home"}
        adapt={adapt}
        notice={
          water.error || (water.day ? undefined : "Loading today's water…")
        }
      />
      <div className="sip-preview-action">
        {water.error && !water.day && (
          <button className="pill" type="button" onClick={water.retry}>
            Retry loading water
          </button>
        )}
      </div>
    </>
  );
}

function CustomAmount({ navigate, water }) {
  const [amount, setAmount] = useState(350);
  return (
    <StitchScreen
      screen="custom"
      notice={
        water.error || (!water.day ? "Loading today's water…" : undefined)
      }
      adapt={(node) => {
        if (node.id === "custom-amount-value") {
          return {
            props: { "aria-live": "polite" },
            children: amount.toLocaleString() + " ml",
          };
        }
        if (!node.matches("button")) return;
        const preset = node.dataset.ml;
        if (preset)
          return {
            props: {
              "aria-pressed": amount === Number(preset),
              onClick: () => setAmount(Number(preset)),
            },
          };
        const label = node.getAttribute("aria-label");
        if (label === "Increase amount by 50 ml") {
          return {
            props: {
              disabled: amount === maximumAmount,
              onClick: () =>
                setAmount((value) => Math.min(maximumAmount, value + 50)),
            },
          };
        }
        if (label === "Decrease amount by 50 ml") {
          return {
            props: {
              disabled: amount === minimumAmount,
              onClick: () =>
                setAmount((value) => Math.max(minimumAmount, value - 50)),
            },
          };
        }
        return {
          props:
            node.textContent.trim() === "Cancel"
              ? { disabled: water.saving, onClick: () => navigate("home") }
              : {
                  disabled: water.saving || !water.day,
                  onClick: async () => {
                    if (await water.add(amount)) navigate("home");
                  },
                },
        };
      }}
    />
  );
}

export default function Workspace({ profile, accessToken, onSignOut }) {
  const [screen, setScreen] = useState(currentScreen);
  const water = useWaterDay(accessToken);
  useEffect(() => {
    const sync = () => setScreen(currentScreen());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function navigate(page) {
    window.location.hash = page;
    setScreen(page);
    window.scrollTo(0, 0);
  }
  function navigation(node) {
    if (node.matches('[role="tablist"]'))
      return { props: { role: "navigation" } };
    const page = tabs.get(node.id);
    if (!page) return;
    const active = page === screen;
    return {
      props: {
        role: undefined,
        "aria-selected": undefined,
        "aria-current": active ? "page" : undefined,
        tabIndex: 0,
        onClick: () => navigate(page),
      },
    };
  }
  function signOut() {
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    onSignOut();
  }
  if (screen === "settings") {
    return (
      <Settings
        profile={profile}
        accessToken={accessToken}
        onSignOut={signOut}
        navigation={navigation}
        water={water}
      />
    );
  }
  if (screen === "calendar") {
    const dateParts = new Intl.DateTimeFormat("en", {
      timeZone: profile.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const today = ["year", "month", "day"]
      .map((part) => dateParts.find(({ type }) => type === part).value)
      .join("-");
    return (
      <Calendar
        today={today}
        token={accessToken}
        timezone={profile.timezone}
        navigation={navigation}
      />
    );
  }
  if (screen === "custom")
    return <CustomAmount navigate={navigate} water={water} />;
  return (
    <Home
      key={screen}
      profile={profile}
      navigate={navigate}
      navigation={navigation}
      water={water}
    />
  );
}
