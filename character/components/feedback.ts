// Shared character-view response to opening a reading.
let audio: AudioContext | undefined;
export function chime() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  for (const [i, hz] of [660, 990].entries()) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + i * 0.07;
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.05, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);
    osc.connect(gain).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.26);
  }
}
export function hop() {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  document
    .getElementById("editor")
    ?.animate(
      [
        { transform: "translateY(0)" },
        { transform: "translateY(-5px) rotate(-4deg)" },
        { transform: "translateY(0)" },
      ],
      { duration: 320, easing: "ease-out" },
    );
}
