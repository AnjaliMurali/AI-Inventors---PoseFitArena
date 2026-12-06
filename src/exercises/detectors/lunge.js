import { createCycle, jointAngle } from "./shared.js";

export function createLungeDetector({ bentAngle = 105, standingAngle = 150 } = {}) {
  const sides = ["left", "right"].map(() => createCycle("Step into a controlled lunge", "Push back to standing"));
  const state = { reps: 0, sideCounts: { left: 0, right: 0 }, feedback: "Stand tall to begin" };
  return {
    tick(pose, now = Date.now()) {
      const angles = ["left", "right"].map(side => jointAngle(pose, side, "knee"));
      if (angles.some(value => value === null)) {
        state.feedback = "Show both hips, knees, and ankles";
        return { ...state, sideCounts: { ...state.sideCounts } };
      }
      angles.forEach((value, index) => {
        const side = index ? "right" : "left";
        const result = sides[index].update(value < bentAngle, value > standingAngle, now);
        state.sideCounts[side] = result.reps;
        if (result.phase === "active") state.feedback = "Push through your front foot";
        else if (value < 130) state.feedback = "Lower under control";
        else state.feedback = result.feedback;
      });
      state.reps = state.sideCounts.left + state.sideCounts.right;
      return { ...state, sideCounts: { ...state.sideCounts } };
    },
    reset() {
      sides.forEach(detector => detector.reset());
      state.reps = 0;
      state.sideCounts = { left: 0, right: 0 };
      state.feedback = "Stand tall to begin";
    }
  };
}
