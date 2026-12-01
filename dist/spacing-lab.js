(() => {
  "use strict";

  const width = 400, size = 26, reach = 54, speed = 115;
  const windup = 0.14, extension = 0.08, recovery = 0.38;
  const step = 1 / 120;
  const names = ["青方", "橙方"];
  const keySets = [["KeyA", "KeyD", "KeyF"], ["ArrowLeft", "ArrowRight", "ArrowUp"]];
  let active = null;
  function pauseActive() { active?.pause(); }
  window.addEventListener("blur", pauseActive);
  window.addEventListener("pagehide", pauseActive);
  window.addEventListener("hashchange", pauseActive);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseActive(); });

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  window.spacingLab = function () {
    const root = node("details", "", "spacing-lab");
    root.append(node("summary", "双人试玩 · 第三次退半步"));
    const body = node("div", "", "spacing-body");
    const help = node("p", "两人共用一个屏幕。方块相碰前可以进退，出拳后要等收招才能移动。每局先碰到对方得 1 分，同时碰到算平局。");
    const score = node("p", "", "spacing-score");
    const stage = node("div", "", "spacing-stage");
    stage.style.setProperty("--square-width", size / width * 100 + "%");
    stage.style.setProperty("--reach-width", reach / size * 100 + "%");
    stage.tabIndex = -1;
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", "双人方块对局");
    const pads = node("div", "", "spacing-pads");
    const actions = node("div", "", "spacing-actions");
    const start = node("button", "开始第一局"), reset = node("button", "重置比分");
    start.type = reset.type = "button";
    const status = node("p", "", "spacing-status");
    status.setAttribute("role", "status");
    actions.append(start, reset);
    body.append(help, score, stage, pads, actions, status);
    root.append(body);

    let playing = false, rounds = 0, draws = 0;
    let frame = 0, lastTime = 0, clock = 0, remainder = 0;
    const wins = [0, 0];
    const held = new Map();
    const fighters = names.map((name, i) => {
      const sprite = node("div", "", "spacing-fighter");
      sprite.dataset.player = String(i + 1);
      const figure = node("span", "", "spacing-square");
      sprite.append(figure, node("span", "", "spacing-reach"), node("span", name, "spacing-label"));
      stage.append(sprite);
      const pad = node("div", "", "spacing-pad");
      pad.setAttribute("role", "group");
      pad.setAttribute("aria-label", name + "操作");
      pad.append(node("strong", name + (i === 0 ? " · A / D / F" : " · ← / → / ↑")));
      const buttons = ["左移", "右移", "出拳"].map((label, action) => {
        const btn = node("button", label);
        btn.type = "button";
        btn.setAttribute("aria-label", name + label);
        btn.addEventListener("pointerdown", e => {
          if (e.button !== 0 || !playing) return;
          e.preventDefault();
          btn.setPointerCapture(e.pointerId);
          press(e.pointerId, i, action);
        });
        btn.addEventListener("lostpointercapture", e => held.delete(e.pointerId));
        btn.addEventListener("pointerup", e => held.delete(e.pointerId));
        btn.addEventListener("pointercancel", e => held.delete(e.pointerId));
        btn.addEventListener("click", e => {
          if (!playing || e.detail !== 0) return;
          // Keyboard activation of an on-screen movement button takes one step.
          if (action === 2) attack(i);
          else if (phase(fighters[i]) === "ready") {
            fighters[i].x += (action === 0 ? -1 : 1) * size / 2;
            keepApart();
            paint();
          }
        });
        pad.append(btn);
        return btn;
      });
      pads.append(pad);
      return { x: 0, attackAt: -Infinity, sprite, buttons };
    });

    function phase(fighter) {
      const dt = clock - fighter.attackAt;
      if (dt < windup) return "windup";
      if (dt < windup + extension) return "out";
      if (dt < windup + extension + recovery) return "recover";
      return "ready";
    }
    function attack(i) {
      if (phase(fighters[i]) === "ready") fighters[i].attackAt = clock;
    }
    function press(token, player, action) {
      if (held.has(token)) return;
      held.set(token, player * 3 + action);
      if (action === 2) attack(player);
    }
    function keepApart() {
      const [l, r] = fighters;
      for (const f of fighters) f.x = Math.max(size / 2, Math.min(width - size / 2, f.x));
      if (r.x - l.x >= size) return;
      const mid = Math.max(size, Math.min(width - size, (r.x + l.x) / 2));
      l.x = mid - size / 2;
      r.x = mid + size / 2;
    }
    function paint() {
      const labels = { ready: "", windup: " · 起手", out: " · 出拳", recover: " · 收招" };
      fighters.forEach((f, i) => {
        const state = phase(f);
        f.sprite.style.left = (100 * f.x / width) + "%";
        f.sprite.dataset.phase = state;
        f.sprite.lastChild.textContent = names[i] + labels[state];
      });
    }
    function places() {
      clock = remainder = 0;
      fighters.forEach((f, i) => {
        f.x = i === 0 ? 140 : 260;
        f.attackAt = -Infinity;
      });
      paint();
    }
    function buttons() {
      for (const f of fighters) for (const b of f.buttons) b.disabled = !playing;
      start.disabled = playing;
      reset.disabled = !playing && !rounds;
    }
    function scoreboard() {
      score.textContent = "第 " + Math.min(rounds + 1, 5) + " / 5 局　青方 " + wins[0] + " 分 · 橙方 " + wins[1] + " 分 · 平局 " + draws;
    }
    function stop() {
      playing = false;
      held.clear();
      cancelAnimationFrame(frame);
      if (active?.root === root) active = null;
      buttons();
    }
    function pause() {
      if (!playing) return;
      stop();
      start.textContent = "重开本局";
      status.textContent = "本局已暂停。点「重开本局」回到起点，已得分数保留。";
    }
    function finish(leftHit, rightHit) {
      const winner = leftHit ? 0 : 1;
      const tie = leftHit && rightHit;
      const caught = phase(fighters[1 - winner]) === "recover";
      if (tie) draws++;
      else wins[winner]++;
      const result = tie ? "同时碰到，本局平局。" : names[winner] + (caught ? "趁对方挥空收招时得分。" : "先碰到对方，得 1 分。");
      rounds++;
      stop();
      scoreboard();
      start.textContent = rounds === 5 ? "再打五局" : "开始下一局";
      status.textContent = "第 " + rounds + " 局，" + result + (rounds === 5 ? " 五局结束。" : "");
    }
    function advance() {
      clock += step;
      const inputs = Array.from(held.values());
      fighters.forEach((f, i) => {
        if (phase(f) !== "ready") return;
        const dx = Number(inputs.includes(3 * i + 1)) - Number(inputs.includes(3 * i));
        f.x += dx * speed * step;
      });
      keepApart();
      if (fighters[1].x - fighters[0].x - size > reach) return;
      const leftHit = phase(fighters[0]) === "out";
      const rightHit = phase(fighters[1]) === "out";
      if (leftHit || rightHit) finish(leftHit, rightHit);
    }
    function tick(now) {
      if (!playing) return;
      if (!root.isConnected || !root.open || document.hidden) { pause(); return; }
      remainder += Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      while (remainder >= step && playing) {
        advance();
        remainder -= step;
      }
      paint();
      if (playing) frame = requestAnimationFrame(tick);
    }
    function resetSession() {
      stop();
      wins.fill(0);
      rounds = draws = 0;
      places();
      buttons();
      scoreboard();
      start.textContent = "开始第一局";
      status.textContent = "按住左移或右移靠近，试试短短一拳能碰到多远。";
    }
    start.addEventListener("click", () => {
      pauseActive();
      if (rounds === 5) resetSession();
      places();
      active = { root, pause };
      playing = true;
      stage.focus({ preventScroll: true });
      buttons();
      status.textContent = "本局开始。";
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    });
    root.addEventListener("keydown", e => {
      if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
      for (let player = 0; player < keySets.length; player++) {
        const action = keySets[player].indexOf(e.code);
        if (action >= 0) {
          e.preventDefault();
          if (!e.repeat) press(e.code, player, action);
          return;
        }
      }
    });
    root.addEventListener("keyup", e => held.delete(e.code));
    root.addEventListener("focusout", e => { if (playing && !root.contains(e.relatedTarget)) pause(); });
    root.addEventListener("toggle", () => { if (!root.open) pause(); });
    reset.addEventListener("click", resetSession);
    resetSession();
    return root;
  };
})();
