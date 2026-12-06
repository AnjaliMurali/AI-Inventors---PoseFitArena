import { useCallback, useEffect, useRef, useState } from "react";

export function usePoseEngine(videoRef, active) {
  const detectorRef = useRef(null);
  const rafRef = useRef(0);
  const busyRef = useRef(false);
  const [status, setStatus] = useState("Idle");
  const [pose, setPose] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let lastPublished = 0;
    async function setup() {
      if (!active) {
        setStatus("Idle");
        return;
      }
      setPose(null);
      try {
        if (!detectorRef.current) {
          setStatus("Loading AI model…");
          const tf = await import("@tensorflow/tfjs-core");
          await import("@tensorflow/tfjs-backend-webgl");
          const poseDetection = await import("@tensorflow-models/pose-detection");
          await tf.setBackend("webgl");
          await tf.ready();
          const detector = await poseDetection.createDetector(
            poseDetection.SupportedModels.MoveNet,
            { modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING, enableSmoothing: true }
          );
          if (cancelled) { detector.dispose(); return; }
          detectorRef.current = detector;
        }
        setStatus("AI ready");
        const loop = async () => {
          if (cancelled) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2 && detectorRef.current && !busyRef.current) {
            busyRef.current = true;
            try {
              const poses = await detectorRef.current.estimatePoses(video);
              const now = performance.now();
              if (!cancelled && now - lastPublished >= 100) {
                lastPublished = now;
                setPose(poses[0] || null);
                setStatus(poses[0] ? "Tracking pose" : "Find your position in frame");
              }
            } catch (e) { console.error("Pose estimation:", e); }
            busyRef.current = false;
          }
          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch (e) {
        console.error(e);
        setStatus("Model failed to load");
      }
    }
    setup();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, [active, videoRef]);

  useEffect(() => () => {
    detectorRef.current?.dispose();
    detectorRef.current = null;
  }, []);

  return { pose, status };
}

export function useCamera(videoRef) {
  const streamRef = useRef(null);
  const requestIdRef = useRef(0);
  const [cameraError, setCameraError] = useState("");
  const start = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setCameraError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access requires HTTPS or localhost and a supported browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      if (requestId !== requestIdRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return false;
      }
      streamRef.current = stream;
      if (!videoRef.current) throw new Error("The camera preview is not ready.");
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      return true;
    } catch (e) {
      if (requestId !== requestIdRef.current) return false;
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setCameraError(e.name === "NotAllowedError"
        ? "Camera permission was denied. Allow camera access in your browser."
        : e.message?.includes("HTTPS")
          ? e.message
          : "Could not open a camera. Check that one is connected and not being used elsewhere.");
      return false;
    }
  }, [videoRef]);
  const stop = useCallback(() => {
    requestIdRef.current += 1;
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, [videoRef]);
  useEffect(() => () => stop(), [stop]);
  return { start, stop, cameraError, hasCamera: !!streamRef.current };
}
