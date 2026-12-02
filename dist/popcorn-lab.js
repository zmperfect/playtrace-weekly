(() => {
  "use strict";

  const duration = 20_000;
  const stagePatterns = [
    [[0, 850]],
    [[0, 510], [0, 820]],
    [[0, 650]],
    [[0, 500], [1, 500], [0, 760]],
    [[0, 480], [0, 740]],
    [[0, 490], [1, 490], [0, 490], [1, 750]]
  ];
  let disposeActive = null;
  window.stopPopcorn = () => disposeActive?.();

  window.popcornLab = function popcornLab() {
    window.stopPopcorn();
    const root = element("section", "popcorn-lab");
    root.id = "popcorn-lab";
    const back = element("a", "guide-back", "返回短平快游戏");
    back.href = libraryUrl({ genre: "短平快" });
    const title = element("h1", "", "左右爆米花");
    const help = element("p", "popcorn-help", "玉米从哪边弹起，就拍哪边。连中三颗，整锅开花。");

    const game = element("div", "popcorn-game");
    const stats = element("div", "popcorn-stats");
    function stat(label, initial) {
      const slot = element("div");
      const value = element("strong", "", initial);
      slot.append(element("span", "", label), value);
      stats.append(slot);
      return value;
    }
    const timer = stat("剩余时间", "20 秒");
    const points = stat("拍中", "0");
    const chain = stat("连拍", "0");
    const stage = element("div", "popcorn-stage");
    stage.tabIndex = -1;
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", "爆米花锅。用左右方向键或按下方按钮拍玉米。");
    const board = element("div", "popcorn-board");
    board.setAttribute("aria-hidden", "true");
    const pan = element("div", "popcorn-pan");
    pan.append(element("i", "popcorn-handle"), element("i", "popcorn-bowl"), element("i", "popcorn-rim"));
    const kernel = element("span", "popcorn-kernel");
    const returning = element("span", "popcorn-kernel popcorn-return");
    const sparks = element("div", "popcorn-sparks");
    board.append(pan, kernel, returning, sparks);
    const cue = element("strong", "popcorn-cue", "准备开锅");
    stage.append(board, cue);
    const pads = element("div", "popcorn-pads");
    function pad(label, side) {
      const btn = element("button", "popcorn-pad", label);
      btn.type = "button";
      btn.dataset.side = side;
      btn.disabled = true;
      btn.addEventListener("pointerdown", event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        hit(side);
      });
      btn.addEventListener("click", event => {
        if (event.detail === 0) hit(side);
      });
      pads.append(btn);
      return btn;
    }
    const left = pad("← 拍左边", "left");
    const right = pad("拍右边 →", "right");
    const footer = element("div", "popcorn-footer");
    const action = element("button", "popcorn-action", "开始 20 秒试玩");
    const sound = element("button", "popcorn-sound", "静音");
    action.type = sound.type = "button";
    sound.setAttribute("aria-pressed", "false");
    footer.append(action, sound);
    const report = element("p", "popcorn-report", "用 ← → 方向键，或点左右按钮。");
    report.setAttribute("role", "status");
    game.append(stats, stage, pads, footer, report);
    root.append(back, title, help, game);

    const events = new AbortController();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let state = "ready", muted = false, audio = null;
    let started = 0, elapsed = 0, nextCue = 0, deadline = 0, frame = 0;
    let side = "", score = 0, streak = 0, best = 0;
    let group = 0, beat = 0, flipped = 0;

    function unlockSound() {
      if (muted) return;
      try {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio ||= new Audio();
        if (audio.state === "suspended") audio.resume().catch(() => {});
      } catch { /* The visual cues also carry the full rhythm. */ }
    }
    function popTone(step) {
      if (muted || !audio || audio.state !== "running") return;
      const now = audio.currentTime;
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime([440, 554, 740][step], now);
      osc.frequency.exponentialRampToValueAtTime([680, 830, 1110][step], now + 0.04);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.15, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
      osc.connect(gain).connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    }

    function clearKernel() {
      side = "";
      delete stage.dataset.side;
      kernel.getAnimations().forEach(animation => animation.cancel());
    }
    function showKernel(now) {
      const pattern = stagePatterns[group % stagePatterns.length];
      if (beat === 0) flipped = Math.random() < 0.5 ? 0 : 1;
      const [offset, delay] = pattern[beat];
      side = (offset ^ flipped) ? "right" : "left";
      beat++;
      if (beat === pattern.length) { beat = 0; group++; }
      nextCue = now + delay;
      deadline = nextCue - 30;
      stage.dataset.side = side;
      cue.textContent = side === "left" ? "← 左边" : "右边 →";
      if (!reduced.matches) {
        const startX = side === "left" ? "45%" : "-45%";
        kernel.animate([
          { transform: `translate(${startX}, 26px) scale(.72)` },
          { transform: "translate(0, 0) scale(1)" }
        ], { duration: 120, easing: "ease-out" });
      }
    }
    function scatter(third) {
      sparks.replaceChildren();
      if (reduced.matches) return;
      const count = third ? 16 : 4;
      const width = stage.clientWidth, height = stage.clientHeight;
      for (let i = 0; i < count; i++) {
        const flake = element("i");
        sparks.append(flake);
        const distance = (third ? 43 : 9) * (0.7 + Math.random() * 0.5);
        const angle = (i + Math.random()) / count * Math.PI + Math.PI;
        const x = Math.cos(angle) * distance * width / 100;
        const y = Math.sin(angle) * distance * height / 60;
        const flight = flake.animate([
          { opacity: 1, transform: "translate(0, 0) scale(.65)" },
          { opacity: 1, offset: .55, transform: `translate(${x * .75}px, ${y}px) rotate(${i * 17}deg)` },
          { opacity: 0, transform: `translate(${x}px, ${y * .77 + 12}px) rotate(${i * 29}deg)` }
        ], { duration: third ? 430 : 230, easing: "ease-out", fill: "forwards" });
        flight.onfinish = () => flake.remove();
      }
    }
    function resetStreak(message) {
      clearKernel();
      streak = 0;
      chain.textContent = "0";
      cue.textContent = message;
    }
    function hit(input) {
      if (state !== "playing") return;
      const now = performance.now() - started;
      if (now >= duration) { finish(); return; }
      if (!side) return;
      if (now >= deadline || input !== side) {
        resetStreak(now >= deadline ? "慢了一拍" : "拍错边了");
        return;
      }
      if (!reduced.matches) {
        const dx = (input === "left" ? -1 : 1) * stage.clientWidth * .3;
        returning.getAnimations().forEach(animation => animation.cancel());
        returning.animate([
          { opacity: 1, transform: `translate(${dx}px, -30px) scale(.95)` },
          { opacity: 1, offset: .5, transform: `translate(${dx * .36}px, -45px) scale(.8)` },
          { opacity: 0, transform: "translate(0, 0) scale(.45)" }
        ], { duration: 155, easing: "ease-in" });
      }
      clearKernel();
      score++;
      streak++;
      best = Math.max(best, streak);
      points.textContent = String(score);
      chain.textContent = String(streak);
      const step = (streak - 1) % 3;
      cue.textContent = ["啪！", "啪、啪！", "三连开花！"][step];
      popTone(step);
      scatter(step === 2);
    }
    function setState(value) {
      state = value;
      stage.dataset.state = value;
      left.disabled = right.disabled = value !== "playing";
    }
    function finish() {
      cancelAnimationFrame(frame);
      setState("over");
      clearKernel();
      timer.textContent = "0 秒";
      cue.textContent = "出锅！";
      report.textContent = `拍中 ${score} 颗，最高连拍 ${best} 颗。按任意字母、数字或方向键再来。`;
      action.textContent = "再开一锅";
    }
    function tick() {
      if (!root.isConnected) { dispose(); return; }
      const now = performance.now() - started;
      if (now >= duration) { finish(); return; }
      const timeText = Math.ceil((duration - now) / 1000) + " 秒";
      if (timer.textContent !== timeText) timer.textContent = timeText;
      if (side && now >= deadline) resetStreak("掉了一颗");
      if (now >= nextCue) showKernel(now);
      frame = requestAnimationFrame(tick);
    }
    function pause() {
      if (state !== "playing") return;
      elapsed = performance.now() - started;
      if (elapsed >= duration) { finish(); return; }
      cancelAnimationFrame(frame);
      setState("paused");
      action.textContent = "继续这局";
      cue.textContent = "已暂停";
      report.textContent = "计时已暂停。";
    }
    function start() {
      unlockSound();
      if (state !== "paused") {
        elapsed = score = best = streak = beat = group = 0;
        nextCue = 250;
        points.textContent = chain.textContent = "0";
        clearKernel();
        sparks.replaceChildren();
      }
      started = performance.now() - elapsed;
      setState("playing");
      cue.textContent = side ? (side === "left" ? "← 左边" : "右边 →") : "听锅响";
      action.textContent = "暂停";
      report.textContent = "用 ← → 方向键，或点左右按钮。";
      stage.focus({ preventScroll: true });
      tick();
    }
    action.addEventListener("click", () => state === "playing" ? pause() : start());
    sound.addEventListener("click", () => {
      muted = !muted;
      sound.setAttribute("aria-pressed", String(muted));
      if (muted) audio?.suspend().catch(() => {});
      else unlockSound();
    });
    window.addEventListener("keydown", event => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      const key = event.key;
      const target = event.target;
      if (target instanceof Element && (target.closest("dialog, input, select, textarea, [contenteditable=true]") ||
          (target.closest("a, button") && (key === " " || key === "Enter")))) return;
      if (state === "playing" && (key === "ArrowLeft" || key === "ArrowRight")) {
        event.preventDefault();
        hit(key === "ArrowLeft" ? "left" : "right");
      } else if ((state === "over" || state === "ready") && (key.length === 1 || key.startsWith("Arrow") || key === "Enter")) {
        event.preventDefault();
        start();
      }
    }, { signal: events.signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); }, { signal: events.signal });
    window.addEventListener("blur", pause, { signal: events.signal });
    window.addEventListener("hashchange", () => { if (location.hash !== "#popcorn") dispose(); }, { signal: events.signal });
    window.addEventListener("pagehide", event => { if (event.persisted) pause(); else dispose(); }, { signal: events.signal });
    function dispose() {
      cancelAnimationFrame(frame);
      clearKernel();
      sparks.replaceChildren();
      events.abort();
      if (audio && audio.state !== "closed") audio.close().catch(() => {});
      audio = null;
      if (disposeActive === dispose) disposeActive = null;
    }
    disposeActive = dispose;
    setState("ready");
    return root;
  };
})();
