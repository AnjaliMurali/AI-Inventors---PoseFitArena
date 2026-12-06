import { createCycle, jointAngle, unavailable } from "./shared.js";

export function createSquatDetector({ depthAngle = 105, standingAngle = 158 } = {}) {
  const cycle = createCycle("Bend your knees and hips", "Drive up to standing");
  return {
    tick(pose, now = Date.now()) {
      const knees = ["left", "right"].map(side => jointAngle(pose, side, "knee"));
      if (knees.some(value => value === null)) return unavailable(cycle.getState(), "Show your hips, knees, and ankles");
      const depth = Math.min(...knees);
      return cycle.update(depth < depthAngle, depth > standingAngle, now, {
        active: "Good depth — drive up!",
        enter: depth < 130 ? "Go a little lower" : "Bend your knees and hips",
        return: "Stand tall to complete the rep"
      });
    },
    reset: () => cycle.reset()
  };
}
