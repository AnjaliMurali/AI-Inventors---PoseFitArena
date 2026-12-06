import { point } from "../../utils/pose.js";
import { createCycle } from "./shared.js";

export function createArmRaiseDetector({ overheadOffset = 35, lowerOffset = 55 } = {}) {
  const cycle = createCycle("Raise your arms overhead", "Lower your arms to your sides");
  return {
    tick(pose, now = Date.now()) {
      const names = ["left_wrist", "right_wrist", "left_shoulder", "right_shoulder"];
      const [lw, rw, ls, rs] = names.map(name => point(pose, name));
      if (![lw, rw, ls, rs].every(Boolean)) return { ...cycle.getState(), feedback: "Show both shoulders and wrists" };
      const overhead = lw.y < ls.y - overheadOffset && rw.y < rs.y - overheadOffset;
      const lowered = lw.y > ls.y + lowerOffset && rw.y > rs.y + lowerOffset;
      return cycle.update(overhead, lowered, now, {
        active: "Reach high, then lower with control",
        enter: "Raise both hands overhead",
        return: "Return your hands to your sides"
      });
    },
    reset: () => cycle.reset()
  };
}
