import { useCallback, useEffect, useRef, useState } from "react";
import {
  getWaterDay,
  saveDailyGoal,
  saveWater,
  undoWater,
} from "../api/water.js";

export function useWaterDay(token, date) {
  const [day, setDay] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const inFlight = useRef(false);
  const retryIds = useRef(new Map());
  const undoId = useRef(null);

  const retry = useCallback(() => {
    setDay(null);
    setError("");
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setError("");
    getWaterDay(token, date)
      .then((data) => {
        if (active) setDay(data);
      })
      .catch(() => {
        if (active) setError("Couldn't load water entries.");
      });
    return () => {
      active = false;
    };
  }, [token, date, attempt]);

  async function add(amount) {
    if (inFlight.current || !day) return false;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      const id = retryIds.current.get(amount) ?? window.crypto.randomUUID();
      retryIds.current.set(amount, id);
      setDay(await saveWater(token, amount, id));
      retryIds.current.delete(amount);
      return true;
    } catch {
      setError(
        "Couldn't confirm the entry. Retry the same amount to avoid a duplicate.",
      );
      return false;
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  async function undo() {
    const entry = undoId.current ?? day?.entries[0]?.id;
    if (inFlight.current || !entry) return;
    inFlight.current = true;
    undoId.current = entry;
    setSaving(true);
    setError("");
    try {
      setDay(await undoWater(token, entry));
      undoId.current = null;
    } catch {
      setError("Couldn't confirm undo. Tap Undo last sip to retry.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  async function changeGoal(amount) {
    if (inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      const profile = await saveDailyGoal(token, amount);
      setDay(
        (previous) =>
          previous && { ...previous, goal_ml: profile.daily_goal_ml },
      );
      return profile;
    } catch {
      setError("Couldn't confirm the daily goal. Try again.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return { day, error, saving, retry, add, undo, changeGoal };
}
