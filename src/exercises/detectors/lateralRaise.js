import { point } from "../../utils/pose.js";
import { createCycle } from "./shared.js";

export function createLateralRaiseDetector({ shoulderTolerance = 45, outwardDistance = 25, lowerOffset = 75 } = {}) {
  const cycle = createCycle("Raise both arms to shoulder height", "Lower your arms to your sides");
  return {
    tick(pose, now = Date.now()) {
      const names = ["left_wrist", "right_wrist", "left_shoulder", "right_shoulder"];
      const [lw, rw, ls, rs] = names.map(name => point(pose, name));
      if (![lw, rw, ls, rs].every(Boolean)) return { ...cycle.getState(), feedback: "Show both shoulders and wrists" };
      const raised = Math.abs(lw.y - ls.y) < shoulderTolerance && Math.abs(rw.y - rs.y) < shoulderTolerance
        && Math.abs(lw.x - ls.x) > outwardDistance && Math.abs(rw.x - rs.x) > outwardDistance;
      const lowered = lw.y > ls.y + lowerOffset && rw.y > rs.y + lowerOffset;
      return cycle.update(raised, lowered, now, {
        active: "Hold briefly, then lower",
        enter: "Lift your arms out to shoulder height",
        return: "Lower fully to your sides"
      });
    },
    reset: () => cycle.reset()
  };
}
