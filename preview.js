"use strict";
const $ = selector => document.querySelector(selector);
const film = $("#film"), player = $("#player"), seek = $("#timeline");
const toggle = $("#toggle"), start = $("#start"), full = $("#full"), loop = $("#loopKey");
const keys = [...document.querySelectorAll(".pads button")];
const clock = seconds => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
const letters = "qwerty", buttons = "06789";
const sections = ["1 Q A", "1 W A", "1 E S", "1 R S", "1 T H", "1 Y A"];
// Exact section changes from the recorded score, in frames at 30 fps.
const changes = [[0,"A"],[45,"S"],[540,"D"],[720,"S"],[900,"A"],[1260,"G"],[1291,"H"],[1440,"S"],[1620,"D"],[1800,"S"],[1809,"D"],[1980,"S"],[1989,"D"],[2340,"F"],[2520,"G"],[2700,"S"],[2745,"D"],[2880,"S"],[2925,"D"],[3060,"F"],[3420,"G"],[3474,"H"],[3600,"H"],[3960,"S"],[4104,"D"],[4140,"J"],[4317,"K"],[4320,"F"],[4323,"G"],[4500,"A"]];
const cues = sections.map((section, i) => {
  const b = document.createElement("button");
  const preview = document.createElement("img");
  preview.alt = "";
  preview.src = letters[i] + ".jpg?v=65f0ff470f";
  const time = document.createElement("time");
  time.textContent = clock(i * 30);
  time.dateTime = "PT" + i * 30 + "S";
  b.append(preview, section, time);
  b.title = "Play " + section + " (" + letters[i].toUpperCase() + ")";
  b.setAttribute("aria-label", b.title);
  b.addEventListener("click", () => jump(i * 30));
  $(".cues").appendChild(b);
  return b;
});
let part = -1, currentSection = "", repeating = false, loopStart = 0, timer, frame;
const indexAt = t => Math.min(29, Math.floor(t / 6));
function render() {
  const t = film.currentTime;
  seek.value = t;
  seek.style.setProperty("--position", t / 1.8 + "%");
  $("#clock").textContent = clock(t);
  seek.setAttribute("aria-valuetext", clock(t));
  const idx = indexAt(t);
  let n = changes.length - 1;
  while (n > 0 && changes[n][0] > t*30) n--;
  if (idx === part && currentSection === changes[n][1]) return;
  currentSection = changes[n][1];
  part = idx;
  const chapter = Math.floor(part / 5);
  $("#count").textContent = "0" + (chapter + 1) + " / 06";
  cues.forEach((b, i) => {
    b.setAttribute("aria-current", String(i === chapter));
    b.childNodes[1].textContent = i === chapter ? sections[i].slice(0,4) + currentSection : sections[i];
  });
  keys.forEach((b, i) => b.setAttribute("aria-pressed", String(i === part % 5)));
}
function update() {
  if (repeating && !film.seeking && film.currentTime >= loopStart + 6) film.currentTime = loopStart;
  render();
}
function tick() {
  update();
  if (!film.paused) frame = requestAnimationFrame(tick);
}
function state() {
  const paused = film.paused;
  start.hidden = !paused;
  toggle.querySelector("use").setAttribute("href", paused ? "#play" : "#pause");
  const label = paused ? "Play" : "Pause";
  toggle.setAttribute("aria-label", label);
  toggle.title = label + " (space)";
  cancelAnimationFrame(frame);
  if (!paused) tick();
  else { ready(); render(); }
}
function play() {
  $("#message").textContent = "";
  film.play().catch(err => {
    if (err.name !== "AbortError") $("#message").textContent = "Playback unavailable. Try downloading the MP4.";
    state();
  });
}
function jump(seconds) {
  loopStart = indexAt(seconds) * 6;
  film.currentTime = seconds;
  render();
  play();
}
function press(i) { jump(Math.floor(indexAt(film.currentTime) / 5) * 30 + 6 * i); }
keys.forEach((b, i) => b.addEventListener("click", () => press(i)));
function change() { if (film.paused) play(); else film.pause(); }
start.onclick = play;
toggle.onclick = film.onclick = change;
// Keep this tab on its current cue while the whole reel plays separately.
$(".full-preview").addEventListener("click", () => film.pause());
$(".full-preview").addEventListener("auxclick", e => { if (e.button === 1) film.pause(); });
seek.oninput = () => {
  loopStart = indexAt(+seek.value) * 6;
  film.currentTime = +seek.value;
  render();
};
loop.onclick = () => {
  repeating = !repeating;
  loopStart = indexAt(film.currentTime) * 6;
  loop.setAttribute("aria-pressed", String(repeating));
  if (repeating && film.ended) jump(loopStart);
};
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (player.requestFullscreen) await player.requestFullscreen();
    else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen();
  } catch { $("#message").textContent = "This browser could not switch to fullscreen."; }
}
if (!player.requestFullscreen && !film.webkitEnterFullscreen) full.hidden = true;
full.onclick = fullscreen;
document.onfullscreenchange = () => {
  full.querySelector("use").setAttribute("href", document.fullscreenElement ? "#shrink" : "#expand");
  full.setAttribute("aria-label", document.fullscreenElement ? "Exit fullscreen" : "Fullscreen");
};
function ready() {
  clearTimeout(timer);
  $(".busy").hidden = true;
}
film.onwaiting = () => {
  clearTimeout(timer);
  timer = setTimeout(() => { if (!film.paused) $(".busy").hidden = false; }, 450);
};
film.onplaying = ready;
film.onplay = film.onpause = state;
film.onseeked = render;
film.ontimeupdate = update;
film.onended = () => { if (repeating) jump(loopStart); };
film.onerror = () => {
  ready();
  $("#message").textContent = "The video could not load. Try downloading the MP4.";
};
const down = new Set();
document.addEventListener("keydown", e => {
  if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return;
  const k = e.key.toLowerCase();
  if (letters.includes(k)) jump(30 * letters.indexOf(k));
  else if (buttons.includes(k)) {
    down.add(k);
    press(["6","7","8"].every(x => down.has(x)) ? 4 : buttons.indexOf(k));
  } else if (k === "l") loop.click();
  else if (k === "f") fullscreen();
  else if (k === " " && e.target.tagName !== "BUTTON") change();
  else if ((k === "arrowright" || k === "arrowleft") && e.target !== seek) jump(Math.min(29,Math.max(0,part + (k === "arrowright" ? 1 : -1))) * 6);
  else return;
  e.preventDefault();
});
document.addEventListener("keyup", e => down.delete(e.key));
window.addEventListener("blur", () => down.clear());
film.controls = false;
state();
// A direct cue link starts paused so playback still requires a deliberate tap.
const linked = new URLSearchParams(location.search).get("cue")?.toLowerCase();
if (/^[qwerty](0|6|7|8|678)$/.test(linked)) {
  const at = letters.indexOf(linked[0]) * 30 + ["0","6","7","8","678"].indexOf(linked.slice(1)) * 6;
  function selectCue() {
    loopStart = at;
    repeating = true;
    loop.setAttribute("aria-pressed","true");
    film.currentTime = at;
    render();
  }
  if (film.readyState >= 1) selectCue();
  else film.addEventListener("loadedmetadata", selectCue, {once:true});
}
