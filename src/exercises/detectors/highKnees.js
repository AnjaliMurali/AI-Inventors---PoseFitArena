import { point } from "../../utils/pose.js";

export function createHighKneesDetector({ liftOffset = 5, resetOffset = 35, cooldown = 250 } = {}) {
  const state = { reps: 0, sideCounts: { left: 0, right: 0 }, feedback: "Alternate knee lifts" };
  const lifted = { left: false, right: false };
  let lastLift = 0;
  let lastCountedSide = null;
  return {
    tick(pose, now = Date.now()) {
      let available = false;
      ["left", "right"].forEach(side => {
        const hip = point(pose, `${side}_hip`), knee = point(pose, `${side}_knee`);
        if (!hip || !knee) return;
        available = true;
        if (!lifted[side] && knee.y < hip.y + liftOffset && now - lastLift > cooldown) {
          lifted[side] = true;
          lastLift = now;
          if (lastCountedSide === null || lastCountedSide !== side) {
            state.sideCounts[side] += 1;
            state.reps += 1;
            lastCountedSide = side;
            state.feedback = `${side === "left" ? "Left" : "Right"} knee drive! +XP`;
          } else {
            state.feedback = "Alternate knees";
          }
        } else if (lifted[side] && knee.y > hip.y + resetOffset) {
          lifted[side] = false;
        }
      });
      if (!available) state.feedback = "Show your hips and knees";
      else if (!lifted.left && !lifted.right) state.feedback = "Lift your knees higher";
      return { ...state, sideCounts: { ...state.sideCounts } };
    },
    reset() {
      state.reps = 0;
      state.sideCounts = { left: 0, right: 0 };
      state.feedback = "Alternate knee lifts";
      lifted.left = false;
      lifted.right = false;
      lastLift = 0;
      lastCountedSide = null;
    }
  };
}
