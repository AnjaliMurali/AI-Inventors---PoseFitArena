let muted = false;
let context;

export function setMuted(value) {
  muted = value;
}

export function playTone(kind = "rep") {
  if (muted || typeof window === "undefined") return;
  const frequencies = { countdown: 440, rep: 660, xp: 880, achievement: 1046, finish: 523 };
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    context ||= new AudioContext();
    if (context.state === "suspended") context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequencies[kind] || frequencies.rep;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + (kind === "achievement" ? 0.45 : 0.18));
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.5);
  } catch (error) {
    console.warn("Audio feedback is unavailable:", error);
  }
}
