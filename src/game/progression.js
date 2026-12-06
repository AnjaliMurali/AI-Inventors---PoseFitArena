export const achievements = [
  { id: "first-workout", title: "First Workout", detail: "Complete your first workout", test: save => save.workouts >= 1 },
  { id: "first-10", title: "First 10 Reps", detail: "Complete 10 reps in a workout", test: save => save.history.some(item => item.reps >= 10) },
  { id: "squat-master", title: "Squat Master", detail: "Complete 50 squats", test: save => totalFor(save, "squat") >= 50 },
  { id: "jack-champion", title: "Jumping Jack Champion", detail: "Complete 50 jumping jacks", test: save => totalFor(save, "jumpingJack") >= 50 },
  { id: "five-day-streak", title: "5-Day Streak", detail: "Work out five days in a row", test: save => save.streak >= 5 },
  { id: "hundred-reps", title: "100 Reps Club", detail: "Complete 100 total reps", test: save => save.totalReps >= 100 },
  { id: "perfect-form", title: "Perfect Form", detail: "Complete 20 full-range reps in one workout", test: save => save.history.some(item => item.reps >= 20) }
];

export function totalFor(save, exerciseId) {
  return save.exerciseTotals?.[exerciseId]
    ?? save.history.reduce((total, item) => total + (item.exerciseId === exerciseId ? item.reps : 0), 0);
}

export function collectAchievements(save) {
  return achievements.filter(item => !save.achievements.includes(item.id) && item.test(save));
}

const challenges = [
  { id: "squat", exerciseId: "squat", target: 20, title: "Complete 20 squats" },
  { id: "jumpingJack", exerciseId: "jumpingJack", target: 30, title: "Perform 30 jumping jacks" },
  { id: "pushup", exerciseId: "pushup", target: 15, title: "Complete 15 push-ups" },
  { id: "xp", target: 200, title: "Earn 200 XP" }
];

export function dailyChallenge(date = new Date()) {
  const key = localDateKey(date);
  const index = [...key].reduce((sum, char) => sum + char.charCodeAt(0), 0) % challenges.length;
  return { ...challenges[index], dateKey: key };
}

export function challengeProgress(save, challenge = dailyChallenge()) {
  const today = save.history.filter(item => (item.dateKey || item.date?.slice(0, 10)) === challenge.dateKey);
  if (challenge.id === "xp") return Math.min(challenge.target, today.reduce((sum, item) => sum + (item.xp || 0), 0));
  return Math.min(challenge.target, today.reduce((sum, item) => sum + (item.exerciseId === challenge.exerciseId ? item.reps : 0), 0));
}

export function localDateKey(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}
