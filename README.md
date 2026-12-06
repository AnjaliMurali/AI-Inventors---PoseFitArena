# POSEFIT ARENA

A React + Vite webcam fitness game. TensorFlow.js MoveNet estimates pose keypoints locally in the browser; separate exercise detectors count complete movement cycles and drive the workout HUD.

## Requirements

- Node.js 18 or newer
- A webcam and a modern Chrome, Edge, or Firefox browser
- Camera permission; webcam access requires `localhost` or HTTPS

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Build and tests

```bash
npm test
npm run build
npm run preview
```

## Features

- Responsive gaming dashboard, exercise setup, live workout, progress, and leaderboard pages
- Nine independently implemented movement detectors with confidence-gated MoveNet landmarks
- Webcam permission/error handling, mirrored video and canvas skeleton, 3-2-1 countdown, pause/resume, repetition and timed goals
- Rep XP, target bonus, levels, daily challenges, streaks, achievements, personal bests, exercise statistics, and local workout history
- Generated audio cues, mute control, animated completion feedback, and a clearly labeled sample leaderboard
- Persistent statistics in LocalStorage; no user account or server backend is required

## Limitations

The detectors are heuristic fitness-game feedback, not a medical device or certified form coach. Camera angle, lighting, clothing, occlusion, and movement style affect accuracy. They require the exercise's relevant landmarks to remain visible and may still miss or misclassify movements. Use controlled movement and stop if you feel pain.

Camera frames and pose data are processed in the browser and are not uploaded or saved. The leaderboard profiles are demo data. Calorie figures are rough estimates, not measured energy expenditure. MoveNet model assets may need to download the first time the workout mode is opened.

## Troubleshooting

- Allow camera access and close other applications that might be using the camera.
- Use `http://localhost:5173` rather than an insecure LAN IP.
- If MoveNet does not load, check the network connection and WebGL support.
- Stand far enough away for all landmarks required by the selected exercise to appear in the preview.
