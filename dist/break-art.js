// Original 420px garden board and pieces. Everything is drawn in local coordinates.
(() => {
  'use strict';
  const ink = '#393348', white = '#fffbe7';
  const path = d => new Path2D(d);
  function paint(c, p, fill, stroke, width = 1.6) {
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p); }
  }
  function draw(c, d, ...args) { paint(c, path(d), ...args); }
  function oval(c, x, y, rx, ry, ...args) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    paint(c, p, ...args);
  }
  function box(c, x, y, w, h, r, ...args) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    paint(c, p, ...args);
  }
  function gradient(c, y, h, top, bottom) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  }
  function begin(c) {
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
  }
  function shadow(c, y, w, h) { oval(c, 0, y, w, h, '#203c3860'); }
  function terrain(c) {
    begin(c);
    let seed = 25471;
    function rand() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
    c.fillStyle = gradient(c, 0, 420, '#8bc957', '#75bd53');
    c.fillRect(0, 0, 420, 420);
    for (let i = 0; i < 155; i++) {
      const x = rand() * 420, y = rand() * 420;
      oval(c, x, y, 8 + rand() * 37, 4 + rand() * 17, rand() < .5 ? '#c9eb6135' : '#3585531a');
    }
    for (let i = 0; i < 315; i++) {
      const x = rand() * 420, y = rand() * 420;
      c.save(); c.translate(x, y);
      const s = .44 + rand() * .76;
      c.scale(s, s);
      draw(c, 'M-4 2 Q-4 -1 -7 -3 Q-2 -3 -1 0 Q-1 -4 2 -6 L2 -1 Q5 -4 7 -3 L4 2 Z', i % 3 ? '#5aa34c' : '#b3df58');
      draw(c, 'M-2 2 Q-2 -1 -4 -2 L0 1 L3 -2 L2 2 Z', '#c5ed70');
      if (i % 6 === 0) {
        c.translate(-3, -4);
        const color = i % 18 ? '#fff9d8' : '#ff967d';
        for (let j = 0; j < 5; j++) {
          c.rotate(Math.PI * .4);
          oval(c, 0, -2.4, 1.75, 2.15, color);
        }
        oval(c, 0, 0, 1.9, 1.9, '#fcb43f');
      }
      c.restore();
    }
    // Additional leafy clusters grow out of the margins, away from tower centres.
    for (let i = 0; i < 33; i++) {
      c.save();
      c.translate(rand() * 420, i % 2 ? 420 : 0);
      if (i % 2) c.rotate(Math.PI);
      for (let j = 0; j < 3; j++) {
        c.save(); c.rotate(j - 1 + rand() * .52);
        const s = .4 + rand() * .6;
        c.scale(s, s);
        draw(c, 'M0 0 Q-8 9 0 17 Q9 10 0 0Z', j === 1 ? '#73bc46' : '#429252', '#4c9040', 1);
        draw(c, 'M0 1 L0 13', null, '#a3d756', 1.4);
        c.restore();
      }
      c.restore();
    }
    const road = path('M-30 90 H364 Q390 90 390 116 V184 Q390 210 364 210 H56 Q30 210 30 236 V304 Q30 330 56 330 H450');
    paint(c, road, null, '#5b9c40', 51);
    paint(c, road, null, '#a87b4b', 46);
    paint(c, road, null, '#d8a768', 43);
    c.save(); c.translate(0, 2);
    paint(c, road, null, '#ffe5a0', 39);
    c.translate(0, -2);
    paint(c, road, null, '#efc27f', 37);
    paint(c, road, null, '#f5cc89', 26);
    c.restore();
    const transform = c.getTransform();
    c.lineWidth = 35;
    for (let i = 0; i < 370; i++) {
      const x = rand() * 420, y = rand() * 420;
      const pt = transform.transformPoint({ x, y });
      if (c.isPointInStroke(road, pt.x, pt.y)) {
        oval(c, x, y, 1 + rand() * 3.3, .65 + rand() * 1.1, i % 3 ? '#dcad69' : '#ffe4a4');
      }
    }
    function chevron(x, y, a, strong = false) {
      c.save(); c.translate(x, y); c.rotate(a);
      draw(c, 'M-4 -7 L3 0 L-4 7', null, strong ? '#b36439' : '#c086494f', strong ? 8 : 6);
      draw(c, 'M-4 -8 L3 -1 L-4 6', null, strong ? '#fff7c8' : '#ffe7ad', strong ? 5 : 3.8);
      c.restore();
    }
    for (const x of [90, 210, 330]) {
      chevron(x, 90, 0); chevron(x, 210, Math.PI); chevron(x, 330, 0);
    }
    chevron(390, 150, Math.PI / 2); chevron(30, 270, Math.PI / 2);
    chevron(11, 90, 0, true); chevron(22, 90, 0, true);
    c.restore();
  }
  function crate(c, cracked) {
    begin(c);
    const dark = '#613d35', caramel = '#e79540', honey = '#ffca67';
    shadow(c, 19, 23, 6);
    box(c, -21, -21, 42, 44, 5, '#955432', dark, 2.5);
    box(c, -21, -22, 42, 40, 4, gradient(c, -22, 40, honey, caramel), dark, 2);
    box(c, -15, -16, 30, 29, 1, '#a35b31', dark);
    for (const y of [-14, -5, 4]) {
      box(c, -14, y, 28, 7, 1, '#cf7632');
      draw(c, 'M-12 '+ y +' h24', null, '#e89441', 1.2);
    }
    draw(c, 'M-17 9 L10 -18 H17 V-12 L-10 15 H-17 Z', caramel, dark);
    draw(c, 'M-15 9 L11 -17 H15 M-17 -20 H17 M-19 -17 V10', null, '#ffe599', 2);
    for (const x of [-17, 17]) for (const y of [-18, 14]) {
      oval(c, x, y, 1.8, 1.8, '#594447');
      oval(c, x - .35, y - .5, .8, .8, '#f4e3c1');
    }
    if (cracked) {
      draw(c, 'M-6 -22 L1 -10 L-3 -4 L6 2 L4 7 L11 18 M5 2 L12 -3 L20 -2', null, '#ffcf70', 5);
      draw(c, 'M-7 -22 L0 -10 L-4 -4 L5 2 L3 7 L10 18 M4 2 L11 -3 L20 -2', null, '#512637', 3.5);
    }
    c.restore();
  }
  function tower(c, level, angle = 0, recoil = 0) {
    begin(c);
    const [bright, mid, dark] = [
      ['#b8fbfe', '#3ec4e8', '#215887'],
      ['#ffef85', '#ff993b', '#983b37'],
      ['#f4b5ff', '#b779f8', '#65359b'],
      ['#fff699', '#ff536a', '#a42157']
    ][level - 1];
    const r = 12 + level * 1.5;
    shadow(c, 20, 23, 6);
    box(c, -20, -12, 40, 34, 9, '#56546c', ink, 2.5);
    box(c, -20, -17, 40, 33, 9, gradient(c, -15, 31, '#eae8cd', '#928ba1'), ink, 2);
    for (let x of [-15, 15]) for (let y of [-12, 11]) oval(c, x, y, 2.3, 2.3, dark, ink, 1);
    oval(c, 0, 0, r, r, dark, ink, 2);
    oval(c, 0, -3, r - 1, r - 2, mid, ink, 1.5);
    draw(c, 'M-9 -7 Q-7 -12 0 -12', null, bright, 3.6);
    c.save(); c.rotate(angle); c.translate(-recoil * 5, 0);
    const h = 4.3 + level * .69;
    box(c, 1, -h, 21, h * 2, 2, gradient(c, -h, h * 2, '#ccc9d2', '#585477'), ink, 2);
    box(c, 17, -h - 1.3, 7, h * 2 + 2.6, 2.3, dark, ink, 1.8);
    box(c, 18.2, -h, 3.5, h + 1, 1.6, bright);
    oval(c, 0, 0, 8.5, 8.5, mid, ink, 2);
    oval(c, 0, 0, 4.6, 4.6, bright, dark, 1.5);
    if (level >= 3) {
      draw(c, 'M6 -5 L10 -2 V2 L6 5 M11 -5 L15 -2 V2 L11 5', null, bright, 1.6);
    }
    c.restore();
    // The badge stays upright while aiming.
    oval(c, -14, 15, 10.2, 10.2, dark, ink, 2);
    oval(c, -14, 15, 8.8, 8.8, dark, bright, 1.4);
    c.font = '900 14px Arial, sans-serif';
    c.fillStyle = white; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(level), -14, 15.7);
    c.restore();
  }
  function enemy(c, type, t = 0) {
    begin(c);
    const tank = type === 'tank', fast = type === 'fast';
    const [lit, shell, rim] = tank ? ['#bfbfff', '#7563b9', '#4d3d8e'] :
      fast ? ['#fff074', '#ff942c', '#aa3b29'] : ['#ff998e', '#ef4654', '#9d2942'];
    const size = tank ? 1.26 : fast ? .78 : 1;
    const phase = t * (tank ? 10 : fast ? 23 : 16);
    c.scale(size, size);
    shadow(c, 9, 14, 4);
    for (let i = -1; i <= 1; i++) {
      const dx = i * 7, dy = Math.sin(phase + i * 2.4) * 1.4;
      oval(c, dx + dy, 8 + dy, 2.7, 3, ink);
    }
    c.translate(0, Math.cos(phase) * (tank ? .6 : 1.25));
    if (fast) {
      c.rotate(-.11);
      draw(c, 'M-3 0 Q-17 -1 -15 -11 Q-5 -13 0 -3Z', '#fffde5', ink, 1.5);
    }
    draw(c, 'M6 -4 Q5 -10 1 -13 M9 -4 Q9 -10 12 -12', null, ink, 1.55);
    oval(c, 1, -13, 1.7, 1.7, ink);
    oval(c, 12, -12, 1.7, 1.7, ink);
    oval(c, -2, 0, 12, 9, rim, ink, 2);
    draw(c, 'M-14 3 Q-14 -10 -5 -10 Q4 -11 7 -1 Q1 7 -14 3Z', shell, ink, 1.65);
    draw(c, 'M-11 -3 Q-9 -8 -5 -8', null, lit, 2.5);
    if (tank) {
      draw(c, 'M-13 2 L-15 -6 L-7 -12 L2 -10 L6 -3 L-4 2Z', shell, ink, 1.8);
      draw(c, 'M-12 -6 L-7 -9 L0 -8', null, lit, 2);
      oval(c, -7, -3, 1.75, 1.75, '#ffc466', ink, 1);
    } else if (fast) {
      draw(c, 'M-8 -8 L-5 3 M-2 -9 L1 2', null, ink, 2.6);
    } else {
      oval(c, -8, -.6, 2.2, 2.2, ink);
      oval(c, -3, -5, 1.7, 1.7, ink);
    }
    oval(c, 6, 1, 8.3, 7.6, tank ? '#474261' : '#433048', ink);
    for (const x of [3.3, 10.1]) {
      oval(c, x, 0, 2.7, 3.5, tank ? '#ffe674' : white);
      oval(c, x + 1, .6, 1.15, 2.1, ink);
    }
    if (tank) {
      draw(c, 'M0 -3 L7 -1 L14 -4 M4 5 L9 4', null, ink, 2);
      draw(c, 'M3 5 L7 4 L10 5', null, white, 1.3);
    } else if (fast) {
      draw(c, 'M0 -4 L6 -2 M8 -2 L14 -5', null, ink, 2.4);
      draw(c, 'M4 4 Q7 8 11 3', null, white, 1.5);
    } else {
      oval(c, 7, 5, 1.3, 1.6, '#ff9f94');
    }
    c.restore();
  }
  function base(c, t = 0) {
    begin(c);
    shadow(c, 21, 24, 5);
    const wall = gradient(c, -6, 28, '#fff5d6', '#c4997a');
    draw(c, 'M-1 -7 V-24', null, ink, 2.3);
    const wave = Math.sin(t * 4) * 1.5;
    draw(c, 'M0 -24 Q7 -21 16 '+ (-23 + wave) +' L12 -18 L16 '+ (-14 + wave) +' Q8 -16 0 -14Z', '#ff5565', ink, 1.6);
    draw(c, 'M3 -21 L7 -19 L3 -17 Z', white);
    box(c, -16, -8, 32, 30, 3, wall, ink, 2.3);
    draw(c, 'M-14 -4 L-1 -15 L13 -4Z', '#348bc1', ink, 1.8);
    for (let x of [-16, 16]) {
      c.save(); c.translate(x, 0);
      box(c, -6, -3, 12, 25, 2, wall, ink, 2);
      draw(c, 'M-8 -1 L0 -15 L8 -1Z', '#3b9cd1', ink, 1.8);
      draw(c, 'M-5 -3 L0 -12 L-1 -3Z', '#9be7f8');
      box(c, -1.8, 3, 3.6, 7, 1.8, ink);
      draw(c, 'M-5 16 H4 M0 16 V20', null, '#9e735f', 1.2);
      c.restore();
    }
    draw(c, 'M-8 22 V13 C-8 2 8 2 8 13 V22Z', '#77423e', ink, 2);
    draw(c, 'M0 8 V21 M-6 13 H6 M-6 19 H6', null, ink, 1.3);
    oval(c, 0, 0, 4, 4, '#ffce46', ink, 1.5);
    oval(c, -1, -1, 1.7, 1.7, white);
    c.restore();
  }
  window.BreakArt = { terrain, crate, tower, enemy, base };
})();
