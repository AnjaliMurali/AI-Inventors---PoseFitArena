import test from "node:test";
import assert from "node:assert/strict";
import { createDetector } from "./detectors.js";

function pose(values) {
  return { keypoints: Object.entries(values).map(([name, [x, y]]) => ({ name, x, y, score: 1 })) };
}

const squat = deep => pose({
  left_hip:[100,100],right_hip:[300,100],
  left_knee:deep?[200,200]:[100,200],right_knee:deep?[400,200]:[300,200],
  left_ankle:[100,300],right_ankle:[300,300]
});
const curl = bent => pose({
  left_shoulder:[100,100],left_elbow:[100,200],left_wrist:bent?[170,120]:[100,300],
  right_shoulder:[300,100],right_elbow:[300,200],right_wrist:[300,300]
});
const lunge = bent => pose({
  left_hip:[100,100],right_hip:[300,100],
  left_knee:bent?[200,200]:[100,200],right_knee:[300,200],
  left_ankle:[100,300],right_ankle:[300,300]
});
const jumpingJack = open => pose({
  left_shoulder:[100,100],right_shoulder:[200,100],
  left_wrist:open?[100,20]:[100,160],right_wrist:open?[200,20]:[200,160],
  left_ankle:open?[50,300]:[130,300],right_ankle:open?[250,300]:[170,300]
});
const press = raised => pose({
  left_shoulder:[100,100],right_shoulder:[300,100],
  left_elbow:[100,170],right_elbow:[300,170],
  left_wrist:raised?[100,20]:[100,190],right_wrist:raised?[300,20]:[300,190]
});
const knees = lifted => pose({
  left_hip:[100,150],right_hip:[300,150],
  left_knee:lifted?[100,140]:[100,250],right_knee:[300,250]
});
const pushup = bent => pose({
  left_shoulder:[100,100],right_shoulder:[300,100],
  left_elbow:bent?[150,150]:[150,100],right_elbow:bent?[350,150]:[350,100],
  left_wrist:[200,100],right_wrist:[400,100],
  left_hip:[120,110],right_hip:[320,110],left_ankle:[220,120],right_ankle:[420,120]
});
const lateralRaise = raised => pose({
  left_shoulder:[100,100],right_shoulder:[300,100],
  left_wrist:raised?[160,100]:[100,200],right_wrist:raised?[360,100]:[300,200]
});
const armRaise = raised => pose({
  left_shoulder:[100,100],right_shoulder:[300,100],
  left_wrist:raised?[100,20]:[100,200],right_wrist:raised?[300,20]:[300,200]
});

const cases = [
  ["squat", () => [squat(false),squat(true),squat(false)]],
  ["curl", () => [curl(false),curl(true),curl(false)]],
  ["lunge", () => [lunge(false),lunge(true),lunge(false)]],
  ["jumpingJack", () => [jumpingJack(false),jumpingJack(true),jumpingJack(false)]],
  ["shoulderPress", () => [press(false),press(true),press(false)]],
  ["highKnees", () => [knees(false),knees(true),knees(false)]],
  ["pushup", () => [pushup(false),pushup(true),pushup(false)]],
  ["lateralRaise", () => [lateralRaise(false),lateralRaise(true),lateralRaise(false)]],
  ["armRaise", () => [armRaise(false),armRaise(true),armRaise(false)]]
];

for (const [id, frames] of cases) {
  test(`${id} detector counts an actual movement cycle`, () => {
    const detector = createDetector(id);
    const sequence = frames();
    detector.tick(sequence[0], 1000);
    detector.tick(sequence[1], 1100);
    const result = detector.tick(sequence[2], 1700);
    assert.equal(result.reps, 1);
    detector.reset();
    assert.equal(detector.tick(sequence[0], 2500).reps, 0);
  });
}

test("detectors reject poses without reliable required landmarks", () => {
  const detector = createDetector("squat");
  assert.equal(detector.tick({ keypoints: [] }, 1000).reps, 0);
});

test("exercise detector thresholds can be configured", () => {
  const detector = createDetector("squat", { depthAngle: 80 });
  detector.tick(squat(false), 1000);
  detector.tick(squat(true), 1100);
  assert.equal(detector.tick(squat(false), 1700).reps, 0);
});

test("shoulder press requires a bent-arm start before counting", () => {
  const detector = createDetector("shoulderPress");
  detector.tick(press(true), 1000);
  assert.equal(detector.tick(press(false), 1600).reps, 0);
  detector.tick(press(true), 1700);
  assert.equal(detector.tick(press(false), 2300).reps, 1);
});

test("high knees counts alternating lifts once each", () => {
  const detector = createDetector("highKnees");
  detector.tick(knees(false), 1000);
  detector.tick(knees(true), 1100);
  detector.tick(knees(false), 1200);
  const secondLift = pose({
    left_hip:[100,150],right_hip:[300,150],
    left_knee:[100,250],right_knee:[300,140]
  });
  detector.tick(secondLift, 1500);
  assert.deepEqual(detector.tick(knees(false), 1600).sideCounts, { left: 1, right: 1 });
});
