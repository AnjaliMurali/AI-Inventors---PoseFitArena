import { createCycle, jointAngle } from "./shared.js";
import { point } from "../../utils/pose.js";

export function createCurlDetector({ curlAngle = 65, extendedAngle = 145 } = {}) {
  const sides = ["left", "right"].map(() => createCycle("Curl your forearm", "Lower your arm fully"));
  const state = { reps: 0, sideCounts: { left: 0, right: 0 }, feedback: "Keep elbows near your sides" };
  return {
    tick(pose, now = Date.now()) {
      const angles = ["left", "right"].map(side => {
        if (![`${side}_shoulder`, `${side}_elbow`, `${side}_wrist`].every(name => point(pose, name))) return null;
        return jointAngle(pose, side, "elbow");
      });
      if (angles.every(value => value === null)) {
        state.feedback = "Show your shoulders, elbows, and wrists";
        return { ...state, sideCounts: { ...state.sideCounts } };
      }
      angles.forEach((value, index) => {
        if (value === null) return;
        const side = index ? "right" : "left";
        const result = sides[index].update(value < curlAngle, value > extendedAngle, now);
        if (result.reps > state.sideCounts[side]) state.sideCounts[side] = result.reps;
        state.feedback = result.feedback;
      });
      state.reps = state.sideCounts.left + state.sideCounts.right;
      return { ...state, sideCounts: { ...state.sideCounts } };
    },
    reset() {
      sides.forEach(detector => detector.reset());
      state.reps = 0;
      state.sideCounts = { left: 0, right: 0 };
      state.feedback = "Keep elbows near your sides";
    }
  };
}
