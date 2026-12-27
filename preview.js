"use strict";
const $ = selector => document.querySelector(selector);
const videos = { full: $("#performance"), effects: $("#film") };
const player = $("#player"), seek = $("#timeline"), download = $(".download");
const mute = $("#mute"), volume = $("#volume");
const toggle = $("#toggle"), start = $("#start"), full = $("#full"), loop = $("#loopKey");
const keys = [...document.querySelectorAll(".pads button")];
const tabs = [...document.querySelectorAll('[role="tab"]')];
const query = new URLSearchParams(location.search);
const cue = query.get("cue")?.toLowerCase();
const hasCue = /^[qwerty](0|6|7|8|678)$/.test(cue);
const down = new Set();
let view, film;
const clock = seconds => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
const letters = "qwerty", buttons = "06789";
const cueKeys = ["0","6","7","8","678"];
const sections = ["1 Q A", "1 W A", "1 E S", "1 R S", "1 T H", "1 Y A"];
// Exact section changes from the recorded score, in frames at 30 fps.
const changes = [[0,"A"],[45,"S"],[540,"D"],[720,"S"],[900,"A"],[1260,"G"],[1291,"H"],[1440,"S"],[1620,"D"],[1800,"S"],[1809,"D"],[1980,"S"],[1989,"D"],[2340,"F"],[2520,"G"],[2700,"S"],[2745,"D"],[2880,"S"],[2925,"D"],[3060,"F"],[3420,"G"],[3474,"H"],[3600,"H"],[3960,"S"],[4104,"D"],[4140,"J"],[4317,"K"],[4320,"F"],[4323,"G"],[4500,"A"]];
const cues = sections.map((section, i) => {
  const b = document.createElement("button");
  const preview = document.createElement("img");
  preview.alt = "";
  preview.src = letters[i] + ".jpg?v=53f09f0aba";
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
// First frame of each keyboard cue in the 60 fps performance, in ASDFGHJK order.
// 1 Q A includes the opening and entrance. The Scene 1 button starts at 1 Q S.
const cueFrames = [
  [0, 510, 2550],
  [4290, 5310, 5730, 6210, 6815, 7434],
  [8010, 8790, 8970, 10290, 11070],
  [13373, 14070, 14370, 14910, 15630, 16110, 16363],
  [16470, 16770, 17070, 17250, 17610, 18390, 19170, 19554],
  [19890]
];
const sceneStarts = cueFrames.map((frames, i) => frames[i === 0 ? 1 : 0] / 60);
const opening = $("#opening");
opening.onclick = () => jump(0);
const scenes = sceneStarts.map((seconds, i) => {
  const button = document.createElement("button");
  button.type = "button";
  const label = document.createElement("span");
  label.textContent = "Scene " + (i + 1);
  const code = document.createElement("small");
  code.textContent = "1 " + letters[i].toUpperCase();
  const time = document.createElement("time");
  time.textContent = clock(seconds);
  time.dateTime = "PT" + Number(seconds.toFixed(3)) + "S";
  button.title = "Play " + label.textContent + " (" + code.textContent + ") at " + time.textContent;
  label.appendChild(code);
  button.append(cues[i].querySelector("img").cloneNode(), label, time);
  button.addEventListener("click", () => jump(seconds));
  $(".scenes").appendChild(button);
  return button;
});
const showAll = $("#all-subscenes");
const subscenes = cueFrames.flatMap((frames, scene) => {
  const group = document.createElement("div");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Scene " + (scene + 1));
  $("#subscenes").appendChild(group);
  return frames.map((start, i) => {
    const seconds = start / 60;
    const code = "1 " + letters[scene].toUpperCase() + " " + "ASDFGHJK"[i];
    const button = document.createElement("button");
    button.type = "button";
    const time = document.createElement("time");
    time.textContent = clock(seconds);
    time.dateTime = "PT" + Number(seconds.toFixed(3)) + "S";
    button.append(code, time);
    button.title = "Play " + code + " at " + time.textContent;
    button.setAttribute("aria-label", code);
    button.addEventListener("click", () => jump(seconds));
    group.appendChild(button);
    return {seconds, scene, group, button};
  });
});
showAll.onclick = () => {
  const expanded = $("#subscenes").classList.toggle("expanded");
  showAll.setAttribute("aria-expanded", String(expanded));
  showAll.querySelector("span").textContent = expanded ? "Current scene" : "Show all " + subscenes.length;
  (expanded ? $(".subscene-panel") : player).scrollIntoView({block: "nearest"});
};
let currentSubscene;
function markScene(t) {
  // Allow for the browser rounding the frame timestamp to microseconds.
  const next = subscenes.findLast(item => item.seconds <= t + 0.000001);
  if (next === currentSubscene) return;
  currentSubscene?.button.removeAttribute("aria-current");
  currentSubscene?.group.classList.remove("current");
  currentSubscene = next;
  next.group.classList.add("current");
  next.button.setAttribute("aria-current", "true");
  opening.setAttribute("aria-current", String(next.seconds === 0));
  scenes.forEach((button, i) => button.setAttribute("aria-current", String(next.seconds !== 0 && i === next.scene)));
}
let part = -1, currentSection = "", repeating = false, loopStart = 0, timer, frame;
const indexAt = t => Math.min(29, Math.floor(t / 6));
function render() {
  const t = film.currentTime;
  seek.value = t;
  seek.style.setProperty("--position", 100 * t / seek.max + "%");
  $("#clock").textContent = clock(t);
  seek.setAttribute("aria-valuetext", clock(t));
  if (view === "full") return markScene(t);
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
  if (view === "effects" && repeating && !film.seeking && film.currentTime >= loopStart + 6) film.currentTime = loopStart;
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
  const current = film;
  current.play().catch(err => {
    if (current !== film) return;
    if (err.name !== "AbortError") $("#message").textContent = "Playback unavailable. Try downloading the MP4.";
    state();
  });
}
function jump(seconds) {
  if (view === "effects") loopStart = indexAt(seconds) * 6;
  else player.scrollIntoView({block: "nearest"});
  film.currentTime = seconds;
  render();
  play();
}
function press(i) { jump(Math.floor(indexAt(film.currentTime) / 5) * 30 + 6 * i); }
keys.forEach((b, i) => b.addEventListener("click", () => press(i)));
function change() { if (film.paused) play(); else film.pause(); }
start.onclick = play;
toggle.onclick = change;
function soundState() {
  const video = videos.full;
  const silent = video.muted || video.volume === 0;
  const label = silent ? "Unmute" : "Mute";
  mute.title = label;
  mute.setAttribute("aria-label", label);
  mute.querySelector("use").setAttribute("href", silent ? "#silent" : "#speaker");
  volume.value = silent ? 0 : video.volume;
  volume.style.setProperty("--position", 100 * volume.value + "%");
}
mute.onclick = () => {
  const video = videos.full;
  if (video.volume === 0) {
    video.volume = 1;
    video.muted = false;
  } else video.muted = !video.muted;
};
volume.oninput = () => {
  videos.full.volume = +volume.value;
  videos.full.muted = false;
};
videos.full.onvolumechange = soundState;
soundState();
seek.oninput = () => {
  if (view === "effects") loopStart = indexAt(+seek.value) * 6;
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
if (!player.requestFullscreen && !videos.full.webkitEnterFullscreen) full.hidden = true;
full.onclick = fullscreen;
document.onfullscreenchange = () => {
  full.querySelector("use").setAttribute("href", document.fullscreenElement ? "#shrink" : "#expand");
  full.setAttribute("aria-label", document.fullscreenElement ? "Exit fullscreen" : "Fullscreen");
};
function ready() {
  clearTimeout(timer);
  $(".busy").hidden = true;
}
function mediaError() {
  ready();
  $("#message").textContent = "The video could not load. Try downloading the MP4.";
}
function setDuration() {
  const seconds = Number.isFinite(film.duration) ? film.duration : (view === "full" ? 383.5 : 180);
  seek.max = seconds;
  $(".duration").textContent = clock(seconds);
  render();
}
// The inactive movie retains its own position. Ignore late events from it.
for (const video of Object.values(videos)) {
  video.controls = false;
  const active = fn => () => { if (video === film) fn(); };
  video.onclick = active(change);
  video.onwaiting = active(() => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (!video.paused && video === film) $(".busy").hidden = false; }, 450);
  });
  video.onplaying = active(ready);
  video.onplay = video.onpause = active(state);
  video.onseeked = active(render);
  video.ontimeupdate = active(update);
  video.ondurationchange = video.onloadedmetadata = active(setDuration);
  video.onerror = active(mediaError);
}
videos.effects.onended = () => { if (view === "effects" && repeating) jump(loopStart); };
function selectView(next) {
  if (next === view) return;
  if (view) {
    film.pause();
    const url = new URL(location.href);
    url.searchParams.set("tab", next);
    url.searchParams.delete("cue");
    if (next === "effects" && repeating) {
      const slot = indexAt(loopStart);
      url.searchParams.set("cue", letters[Math.floor(slot / 5)].toUpperCase() + cueKeys[slot % 5]);
    }
    history.replaceState(null, "", url);
  }
  down.clear();
  view = next;
  film = videos[view];
  for (const video of Object.values(videos)) video.hidden = video !== film;
  film.preload = "metadata";
  download.href = film.src;
  download.download = view === "full" ? "DMS5-S1-Performance.mp4" : "DMS5-S1.mp4";
  download.title = view === "full" ? "Download the full performance" : "Download the three-minute MP4";
  $("#message").textContent = "";
  if (film.error) mediaError();
  $("main").dataset.view = view;
  const active = "tab-" + view;
  $("#viewer").setAttribute("aria-labelledby", active);
  tabs.forEach(tab => {
    tab.setAttribute("aria-selected", String(tab.id === active));
    tab.tabIndex = tab.id === active ? 0 : -1;
  });
  loop.setAttribute("aria-pressed", String(view === "effects" && repeating));
  part = -1;
  setDuration();
  state();
}
tabs.forEach((tab, i) => {
  tab.onclick = () => selectView(i === 0 ? "full" : "effects");
  tab.onkeydown = e => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const next = tabs[e.key === "Home" ? 0 : e.key === "End" ? 1 : 1 - i];
    next.focus();
    next.click();
  };
});
document.addEventListener("keydown", e => {
  if (e.metaKey || e.altKey || e.ctrlKey || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === "f") fullscreen();
  else if (k === " " && (e.target.tagName !== "BUTTON" || tabs.includes(e.target))) change();
  else if (view !== "effects") return;
  else if (letters.includes(k)) jump(30 * letters.indexOf(k));
  else if (buttons.includes(k)) {
    down.add(k);
    press(["6","7","8"].every(x => down.has(x)) ? 4 : buttons.indexOf(k));
  } else if (k === "l") loop.click();
  else if ((k === "arrowright" || k === "arrowleft") && e.target !== seek) jump(Math.min(29,Math.max(0,part + (k === "arrowright" ? 1 : -1))) * 6);
  else return;
  e.preventDefault();
});
document.addEventListener("keyup", e => down.delete(e.key));
window.addEventListener("blur", () => down.clear());
// A direct cue link starts paused so playback still requires a deliberate tap.
if (hasCue) {
  loopStart = letters.indexOf(cue[0]) * 30 + cueKeys.indexOf(cue.slice(1)) * 6;
  repeating = true;
  videos.effects.currentTime = loopStart;
}
selectView(hasCue || query.get("tab") === "effects" ? "effects" : "full");
