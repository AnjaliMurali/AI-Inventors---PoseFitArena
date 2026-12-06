import { point } from "../../utils/pose.js";
import { createCycle } from "./shared.js";

export function createJumpingJackDetector({ spreadRatio = 1.7, togetherRatio = 1.35 } = {}) {
  const cycle = createCycle("Jump wide and reach overhead", "Bring your arms and feet together");
  return {
    tick(pose, now = Date.now()) {
      const ls = point(pose, "left_shoulder"), rs = point(pose, "right_shoulder");
      const lw = point(pose, "left_wrist"), rw = point(pose, "right_wrist");
      const la = point(pose, "left_ankle"), ra = point(pose, "right_ankle");
      if (![ls, rs, lw, rw, la, ra].every(Boolean)) {
        return { ...cycle.getState(), feedback: "Show your shoulders, wrists, and ankles" };
      }
      const armsUp = lw.y < Math.min(ls.y, rs.y) && rw.y < Math.min(ls.y, rs.y);
      const shoulderWidth = Math.max(1, Math.abs(ls.x - rs.x));
      const feetApart = Math.abs(la.x - ra.x) > shoulderWidth * spreadRatio;
      const feetTogether = Math.abs(la.x - ra.x) < shoulderWidth * togetherRatio;
      return cycle.update(armsUp && feetApart, !armsUp && feetTogether, now, {
        active: "Great — bring your feet together",
        enter: "Jump wide and reach overhead",
        return: "Return to arms-down, feet-together"
      });
    },
    reset: () => cycle.reset()
  };
}
