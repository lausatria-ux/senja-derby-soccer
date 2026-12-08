// Browser entry point: wires input, match simulation, rendering and toolbar controls.
import { StadiumAudio } from "./audio.js";
import { Input } from "./input.js";
import { Match } from "./match.js";
import { drawGame } from "./render.js";

const canvas = document.querySelector("#pitch");
const ctx = canvas.getContext("2d");
const input = new Input(canvas);
const audio = new StadiumAudio();
const match = new Match();
const params = new URLSearchParams(location.search);
const scene = params.get("scene");
if (scene) match.applyScene(scene);

const kickoffButton = document.querySelector("#kickoffBtn");
const pauseButton = document.querySelector("#pauseBtn");
const lengthSelect = document.querySelector("#lengthSelect");
const levelSelect = document.querySelector("#levelSelect");

function startFromToolbar() {
  audio.unlock();
  match.startMatch(Number(lengthSelect.value), Number(levelSelect.value));
  audio.whistle(false);
  pauseButton.textContent = "Pause";
}
kickoffButton.addEventListener("click", startFromToolbar);
pauseButton.addEventListener("click", () => {
  if (match.phase === "play" || match.phase === "goal") {
    match.paused = !match.paused;
    pauseButton.textContent = match.paused ? "Resume" : "Pause";
    if (match.paused) match.setBanner("PAUSED", "Take a breath — the derby waits", 999);
    else match.bannerTimer = 0;
  }
});
canvas.addEventListener("pointerdown", () => audio.unlock(), { once: true });

let previous = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - previous) / 1000);
  previous = now;
  if (input.wasPressed("enter") && (match.phase === "menu" || match.phase === "fulltime")) startFromToolbar();
  if (input.wasPressed("p")) pauseButton.click();
  if (input.wasPressed("m")) {
    const muted = audio.toggleMute();
    match.setBanner(muted ? "SOUND OFF" : "SOUND ON", "Generated whistle, kicks and crowd", 0.8);
  }
  if (!scene) match.update(dt, input, audio);
  drawGame(ctx, match, now / 1000);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the browser console; gameplay does not depend on it.
window.senjaDerby = { match, startFromToolbar };
