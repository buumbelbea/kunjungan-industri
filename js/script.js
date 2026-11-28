/* Beyond the Market - Vanilla JavaScript
   1. Navbar & hamburger   2. Scroll reveal   3. Navigasi aktif, timeline, back to top
   4. Lightbox galeri      5. Video player    6. Grafik saham simulasi */

document.documentElement.classList.add("js");

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

/* ---------- 1. NAVBAR & HAMBURGER ---------- */
const header = $("#header");
const hamburger = $("#hamburger");

function setMenu(open) {
  header.classList.toggle("open", open);
  hamburger.setAttribute("aria-expanded", open);
  hamburger.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
}
hamburger.addEventListener("click", () => setMenu(!header.classList.contains("open")));
$$(".menu a, .brand").forEach((link) => link.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

/* ---------- 2. SCROLL REVEAL ---------- */
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  $$(".reveal").forEach((el) => observer.observe(el));
} else {
  $$(".reveal").forEach((el) => el.classList.add("visible"));
}

/* ---------- 3. NAVIGASI AKTIF, TIMELINE, BACK TO TOP ---------- */
const sections = $$("main > section, footer");
const navLinks = $$(".nav-link");
const timeline = $("#timeline");
const toTop = $("#toTop");

function onScroll() {
  header.classList.toggle("scrolled", window.scrollY > 20);
  toTop.classList.toggle("show", window.scrollY > 600);

  // Section aktif = section terakhir yang sudah melewati sepertiga layar
  const line = window.innerHeight / 3;
  let current = sections[0];
  sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s; });
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 5;
  if (atBottom) current = sections[sections.length - 1];

  navLinks.forEach((link) => {
    const active = link.getAttribute("href") === "#" + current.id;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });

  // Garis timeline terisi mengikuti posisi scroll
  const box = timeline.getBoundingClientRect();
  const middle = window.innerHeight * 0.6;
  const progress = Math.min(Math.max((middle - box.top) / box.height, 0), 1);
  timeline.style.setProperty("--progress", progress * 100 + "%");
  $$(".tl-item").forEach((item) => {
    const r = item.getBoundingClientRect();
    item.classList.toggle("passed", r.top + r.height / 2 < middle);
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();
toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));

/* ---------- 4. LIGHTBOX GALERI ---------- */
const photos = $$(".g-button img");
const lightbox = $("#lightbox");
let photoIndex = 0;

function showPhoto(index) {
  photoIndex = (index + photos.length) % photos.length; // berputar dari akhir ke awal
  const photo = photos[photoIndex];
  $("#lbImage").src = photo.src;
  $("#lbImage").alt = photo.alt;
  $("#lbCaption").textContent = photo.alt + " (" + (photoIndex + 1) + "/" + photos.length + ")";
}
$$(".g-button").forEach((button, i) => button.addEventListener("click", () => {
  showPhoto(i);
  lightbox.showModal();
  document.body.style.overflow = "hidden";
}));
$(".lb-close").addEventListener("click", () => lightbox.close());
$(".lb-prev").addEventListener("click", () => showPhoto(photoIndex - 1));
$(".lb-next").addEventListener("click", () => showPhoto(photoIndex + 1));
lightbox.addEventListener("close", () => { document.body.style.overflow = ""; });
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") showPhoto(photoIndex - 1);
  if (e.key === "ArrowRight") showPhoto(photoIndex + 1);
});
// Geser (swipe) di layar sentuh
let touchX = 0;
lightbox.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener("touchend", (e) => {
  const distance = e.changedTouches[0].clientX - touchX;
  if (Math.abs(distance) > 50) showPhoto(photoIndex + (distance < 0 ? 1 : -1));
});

/* ---------- 5. VIDEO PLAYER ---------- */
const video = $("#video");
const player = $("#player");
const playBtn = $("#playBtn");
const seek = $("#seek");

function formatTime(seconds) {
  const s = Math.floor(seconds || 0);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function showVideoError() { $("#videoError").hidden = false; }
function togglePlay() {
  if (video.paused) video.play().catch(showVideoError);
  else video.pause();
}
function updateTime() {
  const total = video.duration || 74; // 74 detik = 1:14
  seek.value = (video.currentTime / total) * 100;
  $("#time").textContent = formatTime(video.currentTime) + " / " + formatTime(total);
}
function updateState() {
  player.classList.toggle("playing", !video.paused);
  playBtn.textContent = video.paused ? "Play" : "Pause";
}
[playBtn, $("#bigPlay"), video].forEach((el) => el.addEventListener("click", togglePlay));
["play", "pause", "ended"].forEach((name) => video.addEventListener(name, updateState));
["timeupdate", "loadedmetadata"].forEach((name) => video.addEventListener(name, updateTime));
video.querySelector("source").addEventListener("error", showVideoError);
seek.addEventListener("input", () => {
  if (video.duration) video.currentTime = (seek.value / 100) * video.duration;
});
$("#muteBtn").addEventListener("click", () => {
  video.muted = !video.muted;
  $("#muteBtn").textContent = video.muted ? "Unmute" : "Mute";
});
$("#fullBtn").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (player.requestFullscreen) player.requestFullscreen();
  else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone
});

/* ---------- 6. GRAFIK SAHAM (DATA SIMULASI) ---------- */
// Angka acak dengan "seed" tetap, sehingga grafik selalu sama setiap dibuka
let seed = 11;
function random() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
function createData(count) {
  const data = [];
  let close = 1000;
  for (let i = 0; i < count; i++) {
    const open = close;
    close = Math.round(open + (random() - 0.48) * 55);
    const high = Math.round(Math.max(open, close) + random() * 18);
    const low = Math.round(Math.min(open, close) - random() * 18);
    data.push({ open, high, low, close });
  }
  return data;
}
// Moving Average: rata-rata harga penutupan n periode terakhir
function movingAverage(data, n) {
  return data.map((_, i) => {
    if (i < n - 1) return null;
    return data.slice(i - n + 1, i + 1).reduce((sum, d) => sum + d.close, 0) / n;
  });
}
// RSI metode Wilder
function calculateRSI(data, n) {
  const result = data.map(() => null);
  let gain = 0, loss = 0;
  for (let i = 1; i < data.length; i++) {
    const change = data[i].close - data[i - 1].close;
    const up = Math.max(change, 0), down = Math.max(-change, 0);
    if (i <= n) { gain += up / n; loss += down / n; }
    else { gain = (gain * (n - 1) + up) / n; loss = (loss * (n - 1) + down) / n; }
    if (i >= n) result[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return result;
}

const allData = createData(90);
const SHOWN = 60; // 30 data pertama dipakai untuk "pemanasan" perhitungan indikator
const data = allData.slice(-SHOWN);
const ma5 = movingAverage(allData, 5).slice(-SHOWN);
const ma20 = movingAverage(allData, 20).slice(-SHOWN);
const rsi = calculateRSI(allData, 14).slice(-SHOWN);
const options = { ma: true, rsi: true };
const chart = $("#chart");
let selected = SHOWN - 1;
let geometry = {};

function describe(i) {
  const d = data[i];
  $("#readout").textContent = "Hari ke-" + (i + 1) + " · Buka " + d.open + " · Tertinggi " + d.high +
    " · Terendah " + d.low + " · Tutup " + d.close + " · MA5 " + Math.round(ma5[i]) +
    " · MA20 " + Math.round(ma20[i]) + " · RSI " + rsi[i].toFixed(1);
}

function drawChart() {
  const width = chart.parentElement.clientWidth;
  const priceH = width < 600 ? 250 : 340;
  const rsiH = options.rsi ? 110 : 0;
  const height = priceH + rsiH + 24;
  const right = 40;
  const step = (width - right) / SHOWN;
  const max = Math.max(...data.map((d) => d.high)) + 10;
  const min = Math.min(...data.map((d) => d.low)) - 10;
  const x = (i) => i * step + step / 2;
  const y = (v) => 10 + (max - v) / (max - min) * (priceH - 20);
  const yRsi = (v) => priceH + 16 + (100 - v) / 100 * (rsiH - 20);

  const line = (x1, y1, x2, y2, color, dash) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-dasharray="${dash || ""}"/>`;
  const label = (px, py, text) => `<text x="${px}" y="${py}">${text}</text>`;
  const path = (values, scale, color) => {
    const points = values.map((v, i) => v === null ? null : x(i) + "," + scale(v)).filter(Boolean);
    return `<polyline points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="1.8"/>`;
  };

  let svg = "";
  for (let g = 0; g <= 4; g++) {
    const value = min + (max - min) * g / 4;
    svg += line(0, y(value), width - right, y(value), "#3a252b") + label(width - right + 6, y(value) + 4, Math.round(value));
  }
  data.forEach((d, i) => {
    const up = d.close >= d.open;
    const color = up ? "#86c3a5" : "#e47883";
    const top = y(Math.max(d.open, d.close));
    const bottom = y(Math.min(d.open, d.close));
    const w = Math.max(step * 0.62, 2);
    svg += line(x(i), y(d.high), x(i), top, color) + line(x(i), bottom, x(i), y(d.low), color);
    svg += `<rect x="${x(i) - w / 2}" y="${top}" width="${w}" height="${Math.max(bottom - top, 1)}" fill="${up ? "#180d11" : color}" stroke="${color}"/>`;
  });
  if (options.ma) svg += path(ma5, y, "#e8b86d") + path(ma20, y, "#9db4e8");
  if (options.rsi) {
    [70, 30].forEach((v) => {
      svg += line(0, yRsi(v), width - right, yRsi(v), "#8a6a70", "4 4") + label(width - right + 6, yRsi(v) + 4, v);
    });
    svg += label(2, priceH + 14, "RSI 14") + path(rsi, yRsi, "#ebc6bb");
  }
  [1, 15, 30, 45, 60].forEach((day) => {
    svg += `<text x="${x(day - 1)}" y="${height - 4}" text-anchor="${day === 1 ? "start" : "middle"}">H${day}</text>`;
  });
  svg += `<line id="cursor" x1="${x(selected)}" x2="${x(selected)}" y1="0" y2="${height - 18}" stroke="#f8e9df" opacity=".4"/>`;

  chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  chart.setAttribute("height", height);
  chart.innerHTML = svg;
  geometry = { step, x };
  describe(selected);
}

function pickDay(e) {
  const offset = e.clientX - chart.getBoundingClientRect().left;
  selected = Math.min(Math.max(Math.floor(offset / geometry.step), 0), SHOWN - 1);
  $("#cursor").setAttribute("x1", geometry.x(selected));
  $("#cursor").setAttribute("x2", geometry.x(selected));
  describe(selected);
}
chart.addEventListener("pointermove", pickDay);
chart.addEventListener("pointerdown", pickDay);
$$(".toggle").forEach((button) => button.addEventListener("click", () => {
  const key = button.dataset.key;
  options[key] = !options[key];
  button.setAttribute("aria-pressed", options[key]);
  drawChart();
}));
window.addEventListener("resize", drawChart);
drawChart();
onScroll(); // hitung ulang setelah tinggi grafik diketahui
