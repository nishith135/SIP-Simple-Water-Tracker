import { useState } from "react";
import StitchScreen from "../components/StitchScreen.jsx";
import { useWaterDay } from "../hooks/useWaterDay.js";

function calendarDate(date) {
  return new Date(`${date}T00:00:00Z`);
}

const monthFormat = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default function Calendar({ today, token, timezone, navigation }) {
  const [selected, setSelected] = useState(today);
  const { day, error, retry } = useWaterDay(token, selected);
  const selectedDate = calendarDate(selected);
  const year = selectedDate.getUTCFullYear();
  const month = selectedDate.getUTCMonth();
  const start = new Date(Date.UTC(year, month, 1));
  const offset = (start.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: timezone,
  });
  const showingDay = day?.date === selected ? day : null;

  function moveMonth(offset) {
    setSelected(
      new Date(Date.UTC(year, month + offset, 1)).toISOString().slice(0, 10),
    );
  }

  function adapt(node) {
    const nav = navigation(node);
    if (nav) return nav;
    if (
      node.matches("header span") &&
      node.textContent.trim() === "November 2026"
    ) {
      return { children: monthFormat.format(start) };
    }
    const label = node.getAttribute("aria-label");
    if (label === "Previous month")
      return { props: { onClick: () => moveMonth(-1) } };
    if (label === "Next month")
      return { props: { onClick: () => moveMonth(1) } };
    if (node.matches(".grid-cols-7.place-items-center")) {
      return {
        children: [
          ...Array.from({ length: offset }, (_, i) => (
            <span key={`blank-${i}`} />
          )),
          ...Array.from({ length: days }, (_, i) => {
            const date = new Date(Date.UTC(year, month, i + 1))
              .toISOString()
              .slice(0, 10);
            return (
              <button
                key={date}
                type="button"
                className="sip-calendar-day"
                aria-label={date}
                aria-pressed={date === selected}
                onClick={() => setSelected(date)}
              >
                {i + 1}
              </button>
            );
          }),
        ],
      };
    }
    if (
      node.matches(".rounded-full") &&
      node.textContent.includes("<50%") &&
      node.textContent.includes("50–99%")
    )
      return null;
    if (node.matches("h2")) {
      return {
        children: showingDay
          ? `${selected}: ${showingDay.total_ml.toLocaleString()} ml of ${showingDay.goal_ml.toLocaleString()} ml`
          : selected,
      };
    }
    if (node.id === "day-entries") {
      return {
        children: showingDay ? (
          showingDay.entries.length ? (
            showingDay.entries.map((entry) => (
              <li key={entry.id}>
                {time.format(new Date(entry.logged_at))} ·{" "}
                {entry.amount_ml.toLocaleString()} ml
              </li>
            ))
          ) : (
            <li>No water logged.</li>
          )
        ) : (
          <li>
            {error ? (
              <>
                <span role="alert">{error} </span>
                <button type="button" className="pill" onClick={retry}>
                  Retry
                </button>
              </>
            ) : (
              "Loading water entries…"
            )}
          </li>
        ),
      };
    }
  }
  return <StitchScreen screen="calendar" adapt={adapt} />;
}
