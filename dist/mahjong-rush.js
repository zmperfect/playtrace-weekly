"use strict";

(() => {
  // 0–8 are characters, 9–17 circles, 18–26 bamboos. A rack always holds 12 tiles.
  const suit = id => Math.floor(id / 9);
  const rank = id => id % 9 + 1;
  const name = id => rank(id) + "万筒条"[suit(id)];
  const duration = 90000, chainWindow = 5000, maxMultiplier = 8;

  function value(a, b, c) {
    if (a === b && b === c) return 180;
    if (suit(a) !== suit(b) || suit(a) !== suit(c)) return 0;
    return a !== b && b !== c && a !== c && Math.max(a,b,c) - Math.min(a,b,c) === 2 ? 100 : 0;
  }

  function moves(hand) {
    const sets = [];
    for (let i = 0; i < hand.length - 2; i++) {
      for (let j = i + 1; j < hand.length - 1; j++) {
        if (suit(hand[i]) !== suit(hand[j])) continue;
        for (let k = j + 1; k < hand.length; k++) {
          const base = value(hand[i], hand[j], hand[k]);
          if (base) sets.push({slots:[i,j,k], base, suit:suit(hand[i])});
        }
      }
    }
    return sets;
  }

  // Only refill the three open slots. Keep the other nine in place for the next play.
  function deal(hand, slots, focus, rng) {
    const pool = Array.from({length:108}, (_, i) => i % 27);
    const keep = hand.filter((_, i) => !slots.includes(i));
    for (const tile of keep) pool.splice(pool.indexOf(tile), 1);
    let best = -1, bestHand;
    for (let pass = 0; pass < 16; pass++) {
      const fresh = hand.slice(), available = pool.slice();
      for (const i of slots) fresh[i] = available.splice(Math.floor(rng() * available.length), 1)[0];
      const choices = moves(fresh);
      if (!choices.length) continue;
      const kinds = new Set(choices.map(m => Math.min(...m.slots.map(i => fresh[i])) + "/" + m.base));
      const variety = Math.min(3, kinds.size);
      const other = choices.some(m => m.slots.some(i => !slots.includes(i)));
      const target = focus < 0 || choices.some(m => m.suit === focus);
      const quality = variety + (other ? 1 : 0) + (target ? 2 : 0);
      if (quality > best) { best = quality; bestHand = fresh; }
      if (quality >= 6) break;
    }
    if (bestHand) return bestHand;
    // Even a pathological random source must leave a playable move.
    const fresh = hand.slice();
    if (!keep.length) {
      for (const i of slots) fresh[i] = i;
    } else {
      const anchor = keep[0];
      fresh[slots[0]] = fresh[slots[1]] = anchor;
      fresh[slots[2]] = pool.find(tile => tile !== anchor);
    }
    return fresh;
  }

  function initial(tutorial = true, rng = Math.random) {
    const hand = tutorial ? [1,2,3,13,13,13,18,19,20,3,3,4]
      : deal([], Array.from({length:12}, (_,i) => i), -1, rng);
    const options = moves(hand);
    return {
      hand, options, selected:[], hint:tutorial ? [0,1,2] : options[0].slots,
      live:false, elapsed:0, pending:null, rng,
      score:0, chain:0, bestChain:0, chainUntil:0, groups:0, blasts:0, streak:0, suit:-1
    };
  }

  function suggest(s) {
    if (s.pending || s.elapsed >= duration) return;
    let possible = s.options.filter(m => s.selected.every(i => m.slots.includes(i)));
    if (!possible.length) { possible = s.options; s.selected = []; }
    const priority = m => m.base + (s.suit === m.suit && s.streak ? 100 : 0);
    s.hint = possible.reduce((a,b) => priority(a) >= priority(b) ? a : b).slots;
  }

  function select(s, i) {
    if (s.pending || s.elapsed >= duration || !Number.isInteger(i) || i < 0 || i >= s.hand.length) return;
    s.live = true;
    if (!s.hint.includes(i)) s.hint = [];
    const index = s.selected.indexOf(i);
    if (index !== -1) { s.selected.splice(index, 1); return "drop"; }
    s.selected.push(i);
    if (s.selected.length !== 3) return "pick";
    const tiles = s.selected.map(j => s.hand[j]);
    const base = value(...tiles);
    s.hint = [];
    if (!base) {
      s.pending = {base:0, until:s.elapsed + 250};
      return "miss";
    }
    const color = suit(tiles[0]);
    s.streak = color === s.suit ? s.streak + 1 : 1;
    s.suit = color;
    const bonus = s.streak === 3;
    if (bonus) { s.blasts++; s.streak = 0; }
    s.chain++;
    s.chainUntil = s.elapsed + chainWindow;
    s.bestChain = Math.max(s.bestChain, s.chain);
    const multiplier = Math.min(s.chain, maxMultiplier);
    const award = base * multiplier * (bonus ? 3 : 1);
    s.score += award;
    s.groups++;
    s.pending = {base, multiplier, bonus, award, until:s.elapsed + 180};
    return bonus ? "burst" : "meld";
  }

  function tick(s, ms) {
    if (!s.live || ms <= 0) return;
    s.elapsed = Math.min(duration, s.elapsed + ms);
    if (s.elapsed >= s.chainUntil) s.chain = 0;
    if (s.elapsed === duration) { s.live = false; return; }
    if (!s.pending || s.elapsed < s.pending.until) return;
    const slots = s.selected;
    const success = !!s.pending.base;
    if (success) {
      s.hand = deal(s.hand, slots, s.streak === 2 ? s.suit : -1, s.rng);
      s.options = moves(s.hand);
    }
    s.pending = null;
    s.selected = [];
    return success ? slots : [];
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {value, moves, initial, select, tick, suggest, duration, chainWindow};
    return;
  }

  // The faces are inline vector drawings, including the one-bamboo bird and the flower on one circle.
  const ruby = "#bc271e", jade = "#087356", ink = "#12394b";
  const numerals = "一二三四五六七八九";
  function pip(x,y,r,color) {
    return `<g transform="translate(${x} ${y}) scale(${r/10})" fill="${color}">
      <circle r="10"/><circle r="6" fill="#fff5ce"/><circle r="4.5"/><circle r="1.3" fill="#fff5ce"/>
    </g>`;
  }
  function bamboo(x,y,color) {
    return `<g transform="translate(${x} ${y})" fill="${color}">
      <rect x="-3.4" y="-8.5" rx="2" width="6.8" height="17"/>
      <path d="M-4 -6h8M-4 0h8M-4 6h8" stroke="${color}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M-1 -5v4M-1 1v4" stroke="#fff6cc" stroke-width="1.15"/>
    </g>`;
  }
  function emblem(n, type) {
    if (type === 0) return `<g text-anchor="middle" font-family="STKaiti,KaiTi,STSong,serif" font-weight="900" font-size="35">
      <text x="34" y="48" fill="#122c37">${numerals[n-1]}</text>
      <text x="34" y="80" fill="${ruby}">萬</text></g>`;
    if (n === 1 && type === 1) {
      const petals = Array.from({length:8}, (_,i) =>
        `<path transform="rotate(${i*45})" d="M0 -19Q9 -13 0 -8Q-9 -13 0 -19" fill="${i%2 ? ink : jade}"/>`);
      return `<g transform="translate(33 51)"><circle r="23" fill="#fff5ce" stroke="${ink}" stroke-width="3"/>
        ${petals.join("")}${pip(0,0,8,ruby)}</g>`;
    }
    if (n === 1) return `<path d="M10 70Q34 66 56 73" stroke="${jade}" stroke-width="4" fill="none"/>
      <path d="M29 66l8 -9m5 12l-5 -11" stroke="${ruby}" stroke-width="2" fill="none"/>
      <path d="M54 32l-14 3 6 -9" fill="${ruby}"/>
      <path d="M13 61L6 58Q23 50 25 37C28 14 50 18 46 34C43 44 54 62 25 61L9 77Z" fill="${jade}"/>
      <path d="M14 59Q25 34 40 41Q29 55 14 59" fill="${ink}"/>
      <circle cx="38" cy="29" r="4" fill="#ffecb0"/><circle cx="39" cy="29" r="2" fill="${ink}"/>
      <path d="M26 36Q37 42 45 35" stroke="${ruby}" stroke-width="4" fill="none"/>`;
    let points;
    if (n === 2) points = [[33,35],[33,65]];
    if (n === 3) points = [[17,30],[33,50],[49,70]];
    if (n === 4 || n === 5) {
      points = [[19,33],[47,33],[19,67],[47,67]];
      if (n === 5) points.push([33,50]);
    }
    if (n >= 6) {
      points = [30,50,70].flatMap(y => [[17,y],[49,y]]);
      if (n === 7) points.push([33,50]);
      if (n === 8) points.push([33,30],[33,70]);
      if (n === 9) points.push([33,30],[33,50],[33,70]);
    }
    return points.map(([x,y],i) => {
      const color = type === 1 ? (n < 4 ? [ink,ruby,jade][i] : x === 33 ? ruby : i < 2 ? jade : ink)
        : (x === 33 && n > 2 ? ruby : jade);
      return type === 1 ? pip(x,y,n < 3 ? 13 : n < 5 ? 11 : n === 5 ? 10 : 7.8,color)
        : bamboo(x,y,color);
    }).join("");
  }

  const faces = Array.from({length:27}, (_, id) => {
    const color = [ruby,ink,jade][suit(id)];
    return `<span class="mj-face"><svg viewBox="0 0 66 88" aria-hidden="true">
      <g fill="${color}" font-size="17" font-weight="900">
        <text x="4" y="16" font-family="Arial,sans-serif">${rank(id)}</text>
        <text x="62" y="16" text-anchor="end" font-size="15">${name(id)[1]}</text>
      </g>${emblem(rank(id),suit(id))}</svg></span>`;
  });

  window.mahjongRushFeature = () => {
    const link = element("a", "mj-feature");
    link.href = "#mahjong-rush";
    link.innerHTML = `<span class="mj-fan" aria-hidden="true">${faces[18]}${faces[9]}${faces[4]}</span>
      <span><b>麻将爆分</b><small>单指凑牌 · 90 秒挑战</small></span><strong>试玩 ↗</strong>`;
    return link;
  };

  // Short noise transients through resonant filters make the tile clacks. No audio files required.
  function clatter() {
    let ctx, out, buffer;
    function play(kind) {
      if (!kind) return;
      try {
        if (!ctx) {
          const Context = window.AudioContext || window.webkitAudioContext;
          if (!Context) return;
          ctx = new Context();
          out = ctx.createGain();
          out.connect(ctx.destination);
          buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.22), ctx.sampleRate);
          const signal = buffer.getChannelData(0);
          for (let i=0; i<signal.length; ++i) signal[i] = Math.random() * 2 - 1;
        }
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const hit = (delay, freq, length, level, q = 3) => {
          const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
          const at = ctx.currentTime + delay;
          src.buffer = buffer;
          filter.type = "bandpass";
          filter.Q.value = q;
          filter.frequency.value = freq;
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(level, at + 0.002);
          gain.gain.exponentialRampToValueAtTime(0.001, at + length);
          src.connect(filter).connect(gain).connect(out);
          src.start(at);
          src.stop(at + length);
        };
        if (kind === "miss") return hit(0, 390, 0.16, 1.3, 1);
        hit(0, kind === "drop" ? 1100 : 2200, 0.045, 0.50);
        hit(0.004, 720, 0.08, 0.7);
        if (kind === "burst" || kind === "meld") {
          hit(0.03, 2900, 0.09, 0.6);
          hit(0.07, 1400, 0.1, 0.9);
          hit(0.1, 270, 0.16, 1.5, 1);
          hit(0.19, 2200, 0.08, 0.55);
        }
        if (kind === "burst") {
          hit(0.09, 115, 0.2, 2, 1);
          for (let i=0; i<10; i++) hit(0.09 + Math.random()*0.22, 3500 + Math.random()*2000, 0.06, 0.24);
        }
      } catch { /* The controls stay playable without Web Audio. */ }
    }
    return {play, mute(off) { if (out) out.gain.value = off ? 0 : 1; },
      close() { if (ctx) ctx.close().catch(() => {}); }};
  }

  window.mahjongRush = () => {
    const root = element("section", "mj-game");
    root.id = "mahjong-rush";
    root.setAttribute("aria-label", "麻将爆分");
    root.innerHTML = `
      <div class="mj-menu">
        <a class="mj-back">‹ 棋牌与桌游</a>
        <span>最佳 <b>0</b></span>
        <button class="mj-sound" aria-label="音效" title="音效">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9h4l5-5v16l-5-5H3z"/>
            <path class="mj-on" d="M15 9q3 3 0 6m3-10q7 7 0 14"/>
            <path class="mj-off" d="M16 9l6 6m0-6l-6 6"/>
          </svg>
        </button>
        <button class="mj-help">玩法</button>
        <button class="mj-pause" aria-label="暂停" title="暂停" disabled>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12M16 6v12" stroke-width="4"/></svg>
        </button>
      </div>
      <div class="mj-table">
        <div class="mj-hud">
          <div><small>剩余时间</small><b class="mj-time">1:30</b></div>
          <div><small>得分</small><b class="mj-points">0</b></div>
          <div><small>连击倍率</small><b class="mj-mult">×1</b><span class="mj-streak"><i></i></span></div>
        </div>
        <div class="mj-clock"><i></i></div>
        <div class="mj-call" role="status">
          <div class="mj-fire" aria-hidden="true">${Array.from({length:16},(_,i) =>
            `<i style="--angle:${i*22.5}deg;--reach:${i%2?0.89:1.23}"></i>`).join("")}</div>
          <h1>麻将<em>爆分</em></h1>
          <strong hidden></strong>
          <p>点 3 张同花色连号，或 3 张一样的牌</p>
        </div>
        <div class="mj-grid" role="group" aria-label="手牌，点选三张自动结算，再点已选的牌可取消"></div>
        <div class="mj-bottom">
          <span class="mj-suit" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="mj-goal"></span>
          <button class="mj-hint">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M9 9q0-3 3-3"/></svg>
            提示
          </button>
        </div>
      </div>
      <div class="mj-tips">
        <b>点牌开始，跟着金框试一组。</b>
        <span>顺子 100 分，刻子 180 分。5 秒内再凑一组，连击倍率加 1。</span>
      </div>
      <dialog class="mj-modal" aria-labelledby="mj-dialog-title">
        <small>麻将爆分</small>
        <h2 id="mj-dialog-title"></h2>
        <p class="mj-total"></p>
        <p class="mj-summary"></p>
        <div class="mj-rules">
          <div><span>${faces[1]}${faces[2]}${faces[3]}</span><p><b>顺子 · 100 分</b><br>同花色，数字连续。</p></div>
          <div><span>${faces[13].repeat(3)}</span><p><b>刻子 · 180 分</b><br>三张牌完全相同。</p></div>
          <p>点三张自动结算，原位补牌。再点已选的牌可取消。点「提示」会标出一组，点错不扣分。</p>
          <p>5 秒内再成一组，倍率加 1，最高 ×8。连续出 3 组同花色，第三组额外 ×3！</p>
        </div>
        <div class="mj-actions">
          <button class="mj-reset">重新开始</button>
          <button class="mj-go">继续</button>
        </div>
      </dialog>`;
    const get = sel => root.querySelector(sel);
    get(".mj-back").href = libraryUrl({genre:tabletopTag});
    const menu = get(".mj-menu"), sound = get(".mj-sound"), pause = get(".mj-pause");
    const bestLabel = menu.querySelector("b"), table = get(".mj-table");
    const clock = get(".mj-clock i"), time = get(".mj-time"), score = get(".mj-points");
    const mult = get(".mj-mult"), streak = get(".mj-streak i"), goal = get(".mj-goal");
    const gems = [...root.querySelectorAll(".mj-suit i")], hint = get(".mj-hint");
    const call = get(".mj-call"), title = get("h1"), pop = get(".mj-call strong"), message = get(".mj-call p");
    const grid = get(".mj-grid"), tip = get(".mj-tips b");
    const dialog = get("dialog"), go = get(".mj-go"), again = get(".mj-reset");
    const audio = clatter(), events = new AbortController();
    const listen = (node, type, fn) => node.addEventListener(type, fn, {signal:events.signal});
    const key = "playtrace.mahjongrush.v1";
    const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
    const fmt = n => n.toLocaleString("en-US");
    let state = initial(), frame = 0, stamp, best = 0, audible = true;
    try {
      best = Number(localStorage.getItem(key)) || 0;
      audible = localStorage.getItem(key + ".sound") !== "off";
    } catch {}
    bestLabel.textContent = fmt(best);
    sound.setAttribute("aria-pressed", String(audible));

    const cards = state.hand.map((_, i) => {
      const node = element("button", "mj-tile");
      node.type = "button";
      listen(node, "click", () => pick(i));
      grid.append(node);
      return node;
    });

    function renderTiles(replace = []) {
      const s = state;
      const two = s.selected.length === 2;
      const next = two ? s.options.filter(m => s.selected.every(i => m.slots.includes(i))).flatMap(m => m.slots) : [];
      cards.forEach((btn,i) => {
        const id = s.hand[i], active = s.selected.includes(i);
        const suggested = !active && (s.hint.includes(i) || next.includes(i));
        if (replace.includes(i) || !btn.firstChild) {
          btn.innerHTML = faces[id];
          if (s.live) btn.firstChild.classList.add("mj-in");
        }
        if (active) btn.firstChild.classList.remove("mj-in");
        btn.setAttribute("aria-pressed", String(active));
        btn.setAttribute("aria-label", "第 " + (i+1) + " 张，" + name(id) + (suggested ? "，提示" : ""));
        btn.classList.toggle("mj-lit", suggested);
        btn.classList.toggle("mj-hit", !!(active && s.pending?.base));
        btn.classList.toggle("mj-miss", active && s.pending?.base === 0);
      });
      if (s.pending || !s.live) return;
      const ready = s.options.some(m => s.selected.every(i => m.slots.includes(i)));
      if (!ready) tip.textContent = "这几张凑不成组，再点取消或看提示。";
      else if (s.hint.length || two) tip.textContent = "点金框里的牌凑成一组。";
      else tip.textContent = s.selected.length ? "已选 " + name(s.hand[s.selected[0]]) + "，再点两张。" : "点牌选中，再点取消。";
    }

    function renderTime() {
      const s = state, left = duration - s.elapsed;
      const seconds = Math.ceil(left / 1000);
      const text = Math.floor(seconds/60) + ":" + String(seconds%60).padStart(2,"0");
      if (time.textContent !== text) time.textContent = text;
      clock.style.transform = "scaleX(" + left / duration + ")";
      table.classList.toggle("mj-low", seconds <= 10);
      const life = Math.max(0, s.chainUntil - s.elapsed) / chainWindow;
      streak.style.transform = "scaleX(" + life + ")";
      const factor = "×" + Math.min(maxMultiplier, s.chain || 1);
      if (mult.textContent !== factor) mult.textContent = factor;
    }

    function renderSuit() {
      const s = state, full = s.pending?.bonus;
      gems.forEach((gem,i) => {
        const on = full || i < s.streak;
        gem.classList.toggle("mj-filled", on);
        gem.textContent = on ? "万筒条"[s.suit] : "✦";
      });
      goal.textContent = full ? "同花爆分 ×3！" : s.streak
        ? "再出 " + (3 - s.streak) + " 组" + "万筒条"[s.suit] + "牌 ×3"
        : "连出 3 组同花色 ×3";
    }

    function announce(kind) {
      const s = state, result = s.pending;
      const success = !!result?.base;
      title.hidden = !!result;
      pop.hidden = !result;
      call.classList.remove("mj-win","mj-boom","mj-wrong");
      if (!result) {
        message.textContent = "点 3 张同花色连号，或 3 张一样的牌";
        return;
      }
      if (success) {
        const meld = result.base === 180 ? "刻子" : "顺子";
        pop.textContent = (result.bonus ? "爆分" : meld) + " +" + fmt(result.award);
        message.textContent = s.chain + " 连击 · " + meld + " " + result.base + " × " + result.multiplier +
          (result.bonus ? " × 3 同花" : "");
        score.textContent = fmt(s.score);
      } else {
        pop.textContent = "再试一次";
        message.textContent = "同花色连号，或三张完全相同的牌";
      }
      // Restart the impact on consecutive groups, including identical awards.
      void call.offsetWidth;
      call.classList.add(kind === "burst" ? "mj-boom" : success ? "mj-win" : "mj-wrong");
    }

    function advance(now) {
      if (!state.live || dialog.open) return;
      const hadChain = state.chain;
      const redraw = tick(state, now - stamp);
      stamp = now;
      if (redraw) {
        renderTiles(redraw);
        renderSuit();
      }
      if (hadChain && !state.chain && !state.pending) announce();
      renderTime();
      if (!state.live) present("end");
    }
    function loop(now) {
      if (!root.isConnected) { dispose(); return; }
      // Animation timestamps can precede an input handled in the same frame.
      if (now > stamp) advance(now);
      if (state.live && !dialog.open) frame = requestAnimationFrame(loop);
    }
    function pick(i) {
      if (dialog.open) return;
      const now = performance.now();
      advance(now);
      if (dialog.open || state.pending) return;
      if (!state.live) {
        stamp = now;
        pause.disabled = false;
        frame = requestAnimationFrame(loop);
      }
      const kind = select(state,i);
      if (audible) audio.play(kind);
      renderTiles();
      if (state.pending) {
        announce(kind);
        renderTime();
        renderSuit();
      } else if (call.classList.contains("mj-wrong")) announce();
    }

    function present(mode) {
      if (dialog.open) return;
      cancelAnimationFrame(frame);
      const s = state, end = mode === "end", help = mode === "help";
      const record = end && s.score > best;
      if (record) {
        best = s.score;
        bestLabel.textContent = fmt(best);
        save(key, String(best));
      }
      get("h2").textContent = end ? (record ? "新纪录！" : "本局结束") : help ? "怎么玩" : "已暂停";
      get(".mj-total").hidden = help;
      get(".mj-total").textContent = fmt(s.score) + " 分";
      get(".mj-summary").hidden = help;
      get(".mj-summary").textContent = "成牌 " + s.groups + " 组 · 最长 " + s.bestChain + " 连击 · 爆分 " + s.blasts + " 次";
      get(".mj-rules").hidden = !help;
      go.textContent = end ? "再来一局" : s.live ? "继续" : "知道了";
      again.hidden = !s.live;
      dialog.showModal();
      go.focus({preventScroll:true});
    }
    function interrupt(help = false) {
      if (dialog.open || (!state.live && !help)) return;
      advance(performance.now());
      if (!dialog.open) present(help ? "help" : "pause");
    }
    function resume(restart = false) {
      dialog.close();
      if (restart || state.elapsed >= duration) {
        state = initial(false);
        pause.disabled = true;
        score.textContent = "0";
        tip.textContent = "点牌开始，跟着金框试一组。";
        renderTiles(state.hand.map((_,i) => i));
        renderTime();
        renderSuit();
        announce();
      } else if (state.live) {
        stamp = performance.now();
        frame = requestAnimationFrame(loop);
      }
    }

    listen(hint,"click",() => {
      advance(performance.now());
      if (dialog.open || state.pending) return;
      suggest(state);
      renderTiles();
    });
    listen(sound,"click",() => {
      audible = !audible;
      audio.mute(!audible);
      if (audible) audio.play("pick");
      sound.setAttribute("aria-pressed", String(audible));
      save(key + ".sound", audible ? "on" : "off");
    });
    listen(pause,"click",() => interrupt());
    listen(get(".mj-help"),"click",() => interrupt(true));
    listen(dialog,"cancel",e => { e.preventDefault(); resume(); });
    listen(go,"click",() => resume());
    listen(again,"click",() => resume(true));
    listen(window,"blur",() => interrupt());
    listen(window,"pagehide",() => interrupt());
    listen(document,"visibilitychange",() => { if (document.hidden) interrupt(); });
    listen(document,"keydown",e => {
      if (dialog.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.key === "Escape" && state.live) { e.preventDefault(); interrupt(); }
    });
    function dispose() {
      cancelAnimationFrame(frame);
      events.abort();
      if (dialog.open) dialog.close();
      audio.close();
      window.stopMahjongRush = null;
    }
    window.stopMahjongRush = dispose;
    renderTiles();
    renderSuit();
    renderTime();
    return root;
  };
})();
