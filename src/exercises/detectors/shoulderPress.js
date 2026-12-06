import { point } from "../../utils/pose.js";
import { createCycle } from "./shared.js";

export function createShoulderPressDetector({ pressOffset = 20, lowerOffset = 15 } = {}) {
  const cycle = createCycle("Press both hands overhead", "Lower to shoulder height");
  let armed = false;
  return {
    tick(pose, now = Date.now()) {
      const names = ["left_wrist", "right_wrist", "left_shoulder", "right_shoulder", "left_elbow", "right_elbow"];
      const pts = names.map(name => point(pose, name));
      if (pts.some(value => !value)) return { ...cycle.getState(), feedback: "Show your shoulders, elbows, and wrists" };
      const [lw, rw, ls, rs, le, re] = pts;
      const pressed = lw.y < ls.y - pressOffset && rw.y < rs.y - pressOffset;
      const lowered = lw.y > le.y - lowerOffset && rw.y > re.y - lowerOffset;
      if (lowered) armed = true;
      if (!armed) return { ...cycle.getState(), feedback: "Start with elbows bent and hands near your shoulders" };
      return cycle.update(pressed, lowered, now, {
        active: "Nice press — lower with control",
        enter: "Drive both hands overhead",
        return: "Lower back to your starting position"
      });
    },
    reset() {
      cycle.reset();
      armed = false;
    }
  };
}
