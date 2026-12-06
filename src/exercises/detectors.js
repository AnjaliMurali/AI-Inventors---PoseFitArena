import { createArmRaiseDetector } from "./detectors/armRaise.js";
import { createCurlDetector } from "./detectors/curl.js";
import { createHighKneesDetector } from "./detectors/highKnees.js";
import { createJumpingJackDetector } from "./detectors/jumpingJack.js";
import { createLateralRaiseDetector } from "./detectors/lateralRaise.js";
import { createLungeDetector } from "./detectors/lunge.js";
import { createPushupDetector } from "./detectors/pushup.js";
import { createShoulderPressDetector } from "./detectors/shoulderPress.js";
import { createSquatDetector } from "./detectors/squat.js";

export const exercises = [
  { id: "curl", name: "Bicep Curls", category: "UPPER BODY", difficulty: "Beginner", muscles: "Biceps · Forearms", description: "Keep elbows near your sides and curl your hands upward.", icon: "💪", target: 12, xp: 8, calories: 5 },
  { id: "squat", name: "Squats", category: "LEG POWER", difficulty: "Beginner", muscles: "Quads · Glutes · Core", description: "Sit your hips back, bend your knees, then stand tall.", icon: "⚡", target: 15, xp: 10, calories: 8 },
  { id: "lunge", name: "Lunges", category: "LEG POWER", difficulty: "Intermediate", muscles: "Glutes · Quads", description: "Step into a split stance, lower under control, and return.", icon: "🏃", target: 12, xp: 10, calories: 7 },
  { id: "jumpingJack", name: "Jumping Jacks", category: "CARDIO", difficulty: "Beginner", muscles: "Full body · Cardio", description: "Jump feet apart while raising arms overhead, then return.", icon: "✨", target: 20, xp: 8, calories: 10 },
  { id: "shoulderPress", name: "Shoulder Press", category: "UPPER BODY", difficulty: "Intermediate", muscles: "Shoulders · Triceps", description: "Press both hands overhead and lower to shoulder level.", icon: "🚀", target: 12, xp: 8, calories: 5 },
  { id: "highKnees", name: "High Knees", category: "CARDIO", difficulty: "Beginner", muscles: "Core · Hip flexors", description: "Alternate knee lifts with a tall, steady torso.", icon: "🔥", target: 30, xp: 5, calories: 10 },
  { id: "pushup", name: "Push-ups", category: "UPPER BODY", difficulty: "Advanced", muscles: "Chest · Triceps · Core", description: "Keep a straight body line as you lower and press up.", icon: "🛡️", target: 10, xp: 10, calories: 8 },
  { id: "lateralRaise", name: "Side Lateral Raises", category: "UPPER BODY", difficulty: "Beginner", muscles: "Side deltoids", description: "Raise arms out to the sides, then lower with control.", icon: "🪽", target: 12, xp: 8, calories: 4 },
  { id: "armRaise", name: "Arm Raises", category: "MOBILITY", difficulty: "Beginner", muscles: "Shoulders · Upper back", description: "Raise arms overhead and return to your sides.", icon: "🙌", target: 15, xp: 6, calories: 4 }
];

const factories = {
  curl: createCurlDetector,
  squat: createSquatDetector,
  lunge: createLungeDetector,
  jumpingJack: createJumpingJackDetector,
  shoulderPress: createShoulderPressDetector,
  highKnees: createHighKneesDetector,
  pushup: createPushupDetector,
  lateralRaise: createLateralRaiseDetector,
  armRaise: createArmRaiseDetector
};

export function createDetector(id, thresholds) {
  const factory = factories[id];
  if (!factory) throw new Error(`Unknown exercise detector: ${id}`);
  return factory(thresholds);
}
