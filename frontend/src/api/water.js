import { request } from "./auth.js";

export function undoWater(token, entryId) {
  return request("/water/logs/" + entryId, {
    method: "DELETE",
    headers: { Authorization: "Bearer " + token },
  });
}

export function saveDailyGoal(token, amount) {
  return request("/me/goal", {
    method: "PATCH",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ daily_goal_ml: amount }),
  });
}

export function getWaterDay(token, day) {
  return request(
    day ? `/water/day?day=${encodeURIComponent(day)}` : "/water/day",
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
}

export function saveWater(token, amount, requestId) {
  return request("/water/logs", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount_ml: amount, request_id: requestId }),
  });
}
