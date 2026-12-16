"use strict";

// Original one-button exercise. All distances are in the 480 × 180 viewBox.
function airmailExercise() {
  const panel = element("section", "airmail");
  panel.setAttribute("aria-label", "周刊原创试玩 · 穿云邮差");
  const route = [[2, 55], [4.2, 126], [6.5, 55], [8.8, 108], [11.35, 72]];
  const round = 12;
  const field = document.createElementNS(svgNamespace, "svg");
  field.setAttribute("viewBox", "0 0 480 180");
  field.setAttribute("aria-hidden", "true");
  field.innerHTML = `
    <path fill="#9edcd4" d="M0 0h480v180H0z"/>
    <circle cx="381" cy="46" r="30" fill="#ffe8a5"/>
    <path fill="#e4f6de" d="M10 65q5-13 22-12a23 23 0 0143 3q8-2 15 9zM224 36q6-10 20-8a16 16 0 0130 1q9-2 17 7zM388 92q8-15 23-12a22 22 0 0140 2q13-1 19 10z"/>
    <path fill="#70b9ac" d="M0 170L80 112l33 18 51-38 87 68 61-48 40 25 54-37 74 60v20H0z"/>
    <path fill="#3b877c" d="M0 153l36-18 104 39 78-26 20 10 54-26 89 36 99-36v48H0z"/>
    <path fill="#22534d" d="M0 164l68-10 92 26H0zm320 16 160-25v25z"/>
    <path class="airmail-route" fill="none" stroke="#204844" stroke-width="2" stroke-dasharray="4 7" opacity=".42"/>
    <g class="airmail-plane" stroke="#153d3c" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-23 -11L18 0 -16 4Z" fill="#fffaf0"/>
      <path d="M-16 4l2 9 32-13z" fill="#ffc451"/>
      <path d="M-8 2l-4 8L18 0z" fill="#fc7147"/>
    </g>`;
  const plane = field.querySelector(".airmail-plane");
  const trail = field.querySelector(".airmail-route");
  const rings = route.map(([, y]) => {
    const ring = document.createElementNS(svgNamespace, "g");
    ring.innerHTML = `<ellipse cy="${y}" rx="12" ry="26" fill="none" stroke="#23423b" stroke-width="8"/>
      <ellipse cy="${y}" rx="12" ry="26" fill="none" stroke="currentColor" stroke-width="5"/>`;
    field.insertBefore(ring, plane);
    return ring;
  });
  const score = element("span");
  const bar = element("meter");
  bar.max = 1;
  bar.setAttribute("aria-label", "剩余风力");
  const status = element("div", "airmail-status");
  status.append(element("strong", "", "穿云邮差"), score);
  const gauge = element("div", "airmail-gauge");
  const power = element("span");
  gauge.append(power, bar);
  const pad = element("button", "airmail-pad");
  pad.type = "button";
  const result = element("p", "airmail-hint");
  result.setAttribute("role", "status");
  panel.append(element("p", "airmail-label", "周刊原创试玩 · 12 秒"), status, field, gauge, pad, result);

  let elapsed, altitude, speed, wind, rest, next, points, stalls, running, held, last;
  function reset() {
    elapsed = speed = rest = next = points = stalls = 0;
    altitude = 96;
    wind = 1;
    running = held = false;
    rings.forEach(ring => ring.style.color = "#fff297");
    result.textContent = "按住升高，松开滑翔回气。风力用光会停吹 1 秒。";
    paint();
  }
  function paint() {
    const x = at => 80 + (at - elapsed) * 94;
    plane.setAttribute("transform", `translate(80 ${altitude}) rotate(${speed * .24})`);
    rings.forEach((ring, i) => ring.setAttribute("transform", `translate(${x(route[i][0])} 0)`));
    trail.setAttribute("d", "M80 " + altitude + route.slice(next).map(([at,y]) => " L" + x(at) + " " + y).join(""));
    score.textContent = points + "/5 环 · " + (round - elapsed).toFixed(1) + " 秒";
    bar.value = wind;
    power.textContent = rest > 0 ? "停吹 " + rest.toFixed(1) + " 秒" : "风力 " + Math.round(wind * 100) + "%";
    pad.textContent = running ? (held ? "松开回气" : "按住上升") : (elapsed ? "再飞一次" : "按住起飞 · 空格或触屏");
    pad.dataset.held = held ? "yes" : "no";
  }
  function advance(dt) {
    elapsed = Math.min(round, elapsed + dt);
    rest = Math.max(0, rest - dt);
    const soaring = held && !rest;
    wind = Math.min(1, wind + dt * (soaring ? -.54 : .46));
    if (wind <= 0) {
      rest = 1;
      wind = 0;
      stalls++;
    }
    speed += ((soaring ? -88 : 50) - speed) * (1 - Math.exp(-9 * dt));
    altitude = Math.max(14, Math.min(163, altitude + speed * dt));
    if (next < route.length && elapsed >= route[next][0]) {
      const hit = Math.abs(altitude - route[next][1]) <= 23;
      rings[next++].style.color = hit ? "#92ff61" : "#fa714c";
      if (hit) points++;
    }
  }
  function tick(now) {
    if (!panel.isConnected) return;
    if (document.hidden) held = false;
    let dt = document.hidden ? 0 : Math.min(.15, (now - last) / 1000);
    last = now;
    while (dt > 0) {
      const step = Math.min(dt, .01);
      advance(step);
      dt -= step;
    }
    if (elapsed >= round) {
      running = held = false;
      result.textContent = `穿过 ${points} 个环，停吹 ${stalls} 次。` +
        (stalls ? "试试在风力耗尽前松手。" : points === 5 ? "全中！这次你提前多久松了手？" : "还有惯性，快到环心时就可以松手。");
    } else requestAnimationFrame(tick);
    paint();
  }
  function press() {
    if (!running) {
      stopVideo();
      if (panel.getBoundingClientRect().top < 66) panel.scrollIntoView({ block: "center" });
      reset();
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
    held = true;
  }
  const release = () => { held = false; };
  pad.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    pad.setPointerCapture(event.pointerId);
    pad.focus({ preventScroll: true });
    press();
  });
  for (const name of ["lostpointercapture", "pointercancel", "pointerup", "blur"]) pad.addEventListener(name, release);
  pad.addEventListener("keydown", event => {
    if (!["Space", "Enter"].includes(event.code)) return;
    event.preventDefault();
    if (!event.repeat) press();
  });
  pad.addEventListener("keyup", event => {
    if (["Space", "Enter"].includes(event.code)) release();
  });
  reset();
  return panel;
}
