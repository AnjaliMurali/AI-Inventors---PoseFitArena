import test from "node:test";
import assert from "node:assert/strict";
import { challengeProgress, dailyChallenge, localDateKey, totalFor } from "./progression.js";

test("daily challenge is stable within a local calendar date", () => {
  const date = new Date(2026, 11, 3, 12);
  assert.deepEqual(dailyChallenge(date), dailyChallenge(new Date(2026, 11, 3, 22)));
  assert.equal(dailyChallenge(date).dateKey, localDateKey(date));
});

test("daily challenge progress uses local session date and XP or exercise reps", () => {
  const xpChallenge = { id: "xp", target: 200, dateKey: "2026-12-03" };
  const repChallenge = { id: "squat", exerciseId: "squat", target: 20, dateKey: "2026-12-03" };
  const save = { history: [
    { dateKey: "2026-12-03", xp: 80, exerciseId: "squat", reps: 12 },
    { dateKey: "2026-12-02", xp: 1000, exerciseId: "squat", reps: 50 }
  ] };
  assert.equal(challengeProgress(save, xpChallenge), 80);
  assert.equal(challengeProgress(save, repChallenge), 12);
});

test("exercise totals remain lifetime values beyond truncated workout history", () => {
  assert.equal(totalFor({ exerciseTotals: { squat: 87 }, history: [] }, "squat"), 87);
});
