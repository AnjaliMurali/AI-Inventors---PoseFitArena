import { angle, point } from "../../utils/pose.js";

export function jointAngle(pose, side, joint) {
  const names = joint === "elbow"
    ? [`${side}_shoulder`, `${side}_elbow`, `${side}_wrist`]
    : [`${side}_hip`, `${side}_knee`, `${side}_ankle`];
  return angle(...names.map(name => point(pose, name)));
}

export function createCycle(enterText, exitText, cooldown = 450) {
  let phase = "ready";
  let reps = 0;
  let lastRep = 0;
  let feedback = "Get into position";

  return {
    update(enter, exit, now, messages = {}) {
      if (enter && phase === "ready") {
        phase = "active";
        feedback = messages.active || enterText;
      } else if (exit && phase === "active" && now - lastRep >= cooldown) {
        phase = "ready";
        reps += 1;
        lastRep = now;
        feedback = "REP COMPLETE! +XP";
      } else {
        feedback = phase === "active"
          ? (messages.return || exitText)
          : (messages.enter || enterText);
      }
      return { reps, phase, feedback, lastRep };
    },
    getState() {
      return { reps, phase, feedback, lastRep };
    },
    reset() {
      phase = "ready";
      reps = 0;
      lastRep = 0;
      feedback = "Get into position";
    }
  };
}

export function unavailable(state, message = "Move into view — show the required joints") {
  state.feedback = message;
  return { ...state };
}

