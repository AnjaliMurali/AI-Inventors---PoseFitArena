import { point } from "../../utils/pose.js";
import { jointAngle, createCycle } from "./shared.js";
import { angle } from "../../utils/pose.js";

export function createPushupDetector({ bentAngle = 95, extendedAngle = 155, bodyLineAngle = 145 } = {}) {
  const cycle = createCycle("Lower your chest with control", "Press back to plank");
  return {
    tick(pose, now = Date.now()) {
      const required = ["left_shoulder", "right_shoulder", "left_elbow", "right_elbow", "left_wrist", "right_wrist", "left_hip", "right_hip", "left_ankle", "right_ankle"];
      if (required.some(name => !point(pose, name))) return { ...cycle.getState(), feedback: "Show shoulders, elbows, wrists, hips, and ankles" };
      const elbows = ["left", "right"].map(side => jointAngle(pose, side, "elbow"));
      const bodyLines = ["left", "right"].map(side => angle(
        point(pose, `${side}_shoulder`), point(pose, `${side}_hip`), point(pose, `${side}_ankle`)
      ));
      if (bodyLines.some(value => value < bodyLineAngle)) return { ...cycle.getState(), feedback: "Keep your body in a straight plank" };
      const bend = Math.min(...elbows);
      return cycle.update(bend < bentAngle, bend > extendedAngle, now, {
        active: "Press the floor away",
        enter: "Lower your chest with control",
        return: "Extend your arms to complete the rep"
      });
    },
    reset: () => cycle.reset()
  };
}
