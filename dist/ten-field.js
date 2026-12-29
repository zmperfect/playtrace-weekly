/* 十回合征服 · Static 7 × 7 board. All positions are in logical canvas pixels. */
(() => {
  "use strict";
  window.paintMarchField = function paintMarchField(c) {
    let seed = 714;
    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function path(d, fill, edge, width = 1) {
      const p = new Path2D(d);
      if (fill) { c.fillStyle = fill; c.fill(p); }
      if (edge) { c.lineWidth = width; c.strokeStyle = edge; c.stroke(p); }
    }
    function oval(x, y, w, h, color, angle = 0) {
      c.beginPath();
      c.ellipse(x, y, w, h, angle, 0, 2 * Math.PI);
      c.fillStyle = color;
      c.fill();
    }
    function gradient(y, h, ...colors) {
      const g = c.createLinearGradient(0, y, 0, y + h);
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      return g;
    }
    function place(x, y, size, draw) {
      c.save(); c.translate(x, y); c.scale(size, size);
      draw();
      c.restore();
    }
    function grass() {
      path("M-4 0Q-4 -2 -7 -4Q-3 -4 -1 -2Q-2 -6 0 -7Q1 -6 1 -2Q4 -5 6 -4Q3 -2 3 0Z", "#50944791");
      path("M-2 0L-4 -2L0 -1L2 -4L2 0Z", "#daf57b");
    }
    function flower() {
      oval(1, 1.9, 3.5, 1.6, "#46864477");
      for (let i = 0; i < 5; i++) {
        const a = i * 2 * Math.PI / 5;
        oval(Math.cos(a)*1.85, Math.sin(a)*1.65, 1.5, 1.33, "#fffde6", a);
      }
      oval(0, 0, 1.4, 1.2, "#fcb933");
    }
    function stone() {
      oval(.8, 1.7, 4.6, 1.6, "#4566414f");
      path("M-4 0L-2 -2L1 -2.6L3 -1L4 1L0 2L-3 1.5Z", "#a6b390", "#7a966c", .75);
      path("M-3 0L-1.8 -1.8L.9 -2.3L2 -.6L1 .4Z", "#f0edc6");
    }
    function tree() {
      oval(2, 9, 12, 4, "#316a4470", -.14);
      path("M-2 4L-2 10Q0 12 3 10L2 4Z", "#a77244", "#655937", 1.2);
      path("M-10 -2Q-11 -8 -6 -9C-4 -17 6 -16 8 -8C15 -3 12 6 6 6Q1 10 -5 7Q-14 6 -10 -2Z",
        gradient(-14, 21, "#adce3b", "#61b931", "#258654"), "#448640", 1.35);
      path("M-10 1Q-12 -4 -8 -8Q-6 -8 -5 -9Q-3 -14 1 -13Q7 -12 6 -6Q11 -3 8 0Q5 2 2 0Q-1 5 -6 2Z", "#8bcf41");
      path("M-8 -5Q-7 -8 -4 -8Q-3 -13 2 -11Q5 -10 4 -8L0 -7L-1 -4L-5 -4Z", "#c7ed5d");
      oval(-5, .3, 1.9, 1, "#b4de57", .48);
      oval(7, 2.7, 2.4, 1.2, "#51b934", -.47);
    }
    // The winding path closes the gap between the two castles and the bridge.
    function road() {
      const d = "M330 30 C282 32 300 69 256 78 S210 135 210 190";
      path(d, null, "#7b9c4259", 24);
      path(d, null, "#d9c57c", 21);
      path(d, null, "#f8dc91", 18);
      path(d, null, "#ffedb175", 11);
      for (const [x,y] of [[309,35],[292,53],[282,67],[258,78],[239,85],[224,101],[217,118],[211,146],[210,165]]) {
        const angle = rand() - .6;
        oval(x, y + .7, 4.7, 2.3, "#d1a36294", angle);
        oval(x - .5, y - .3, 4.3, 1.94, "#fff1c0", angle);
        oval(x + 5, y + 2.7, 1.55, 1, "#cb9d5f9e");
        oval(x - 5, y - 1, 1.4, .84, "#fff7c7");
      }
    }
    function river() {
      c.fillStyle = gradient(179, 62, "#2997bd", "#51d5e9", "#35b9ed", "#45c9ee", "#a4f5ea");
      c.fillRect(0, 179, 420, 62);
      for (let i = 0; i < 134; i++) {
        oval(rand()*420, 184 + rand()*53, 1 + rand()*10, .5 + rand()*1.8,
          i % 3 ? "#0b87d02e" : "#a0fcec69", -.04);
      }
      for (const x of [0, 120, 240, 360]) {
        for (const [a,b] of [[13,198],[40,205],[17,221],[42,229]]) {
          place(x+a+rand()*6-3, b+rand()*6-3, .66+rand()*.49, () => {
            path("M-7 0Q-3 -3 0 0T7 0", null, "#d3ffffc9", 1.8);
            oval(10, -1, 1.4, .92, "#d3ffffb9");
          });
        }
      }
      // Irregular, sunlit lips along both shores. Preserve full-size water cells.
      for (const y of [180, 240]) {
        let bank = "M-4 0";
        for (let i = 0; i < 27; i++) bank += "q8 " + (rand()*9-4) + " 16 0";
        c.save(); c.translate(0, y);
        if (y === 240) c.scale(1, -1);
        path(bank, null, "#ecfff4b0", 12);
        path(bank, null, "#a47e44", 9);
        path(bank, null, "#edd187", 7);
        path(bank, null, "#73ad43", 3);
        c.translate(0, -1.5);
        path(bank, null, "#b4e865", 3);
        c.restore();
      }
    }
    function island() {
      const rim = "M-25 -6Q-25 -20 -11 -23Q1 -28 13 -22Q24 -19 24 -8Q30 2 22 11Q20 19 9 21Q-9 26 -20 16Q-28 11 -25 -6Z";
      oval(0, 3, 29, 26, "#177fbd79");
      path(rim, "#af853d", "#ddfff8", 3);
      c.save(); c.translate(0, -2.5);
      path(rim, "#efc272", "#bb8747", 1);
      path(rim, "#ffdf90", "#ffeeb7", 2);
      c.scale(.9, .88);
      path(rim, gradient(-22, 44, "#bfeb68", "#99d24c"), "#e5ed75", 1.6);
      c.restore();
      oval(0, 1, 19, 17, "#f6dc86");
      oval(-1, 0, 17, 15, "#ffe6a0");
      place(-18, -9, .65, grass);
      place(18, 8, .58, grass);
      place(-16, 13, .7, stone);
      place(17, -13, .6, stone);
    }
    function bridge() {
      c.fillStyle = "#146b8c66";
      c.fillRect(-22, -27, 46, 58);
      for (const x of [-18, 18]) {
        c.fillStyle = "#70452c";
        c.fillRect(x-2.5, -34, 5, 68);
      }
      for (let i = -3; i <= 3; i++) {
        c.save(); c.translate(0, i*9.3); c.rotate((rand()-.5)*.05);
        path("M-20 -4L19 -4L20 -2L20 4L17 5L-19 5L-21 2Z",
          gradient(-4, 9, "#ffdc88", i%2 ? "#dc9047" : "#ebb058", "#bc7233"), "#764329", 1.35);
        path("M-18 -2.7L13 -2.7M-9 1Q0 -1 9 1", null, "#fee6a3bf", 1);
        for (const x of [-16,16]) oval(x, 0, 1.15, 1.15, "#8c532f");
        c.restore();
      }
      for (const x of [-20, 20]) {
        path("M"+x+" -28v56", null, "#754326", 4);
        path("M"+x+" -28v56", null, "#eeb060", 1.75);
        for (const y of [-27, 0, 27]) {
          oval(x, y, 4.7, 5.3, "#744831");
          oval(x, y-1.2, 3.7, 3.2, "#ffde86");
          oval(x, y-1, 2, 1.64, "#c68241");
        }
      }
    }
    c.save();
    c.beginPath(); c.rect(0, 0, 420, 420); c.clip();
    c.lineCap = c.lineJoin = "round";
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        c.fillStyle = (x+y)%2 ? "#9bd85c" : "#b2e469";
        c.fillRect(x*60, y*60, 60, 60);
        const side = rand() > .5 ? 10 : 49;
        place(x*60+side, y*60+9+rand()*44, .55+rand()*.49, grass);
      }
    }
    for (let i = 0; i < 720; i++) {
      oval(rand()*420, rand()*420, .7+rand()*2.5, .45+rand()*1.2,
        i%2 ? "#fff9a445" : "#5bac4340", -.31);
    }
    road();
    c.save(); c.translate(420, 420); c.rotate(Math.PI); road(); c.restore();
    river();
    for (const x of [90, 330]) place(x, 210, 1, island);
    place(210, 210, 1, bridge);
    for (const [x,y] of [[43,105],[72,77],[23,167],[152,167],[250,169],[352,145],[372,73],
      [408,249],[283,256],[74,251],[111,334],[145,401],[338,365],[253,336],[14,342]]) {
      place(x, y, .85, stone);
      place(x+5, y+2, .53, stone);
    }
    for (const [x,y] of [[50,42],[109,73],[163,108],[258,33],[343,111],[383,158],
      [46,253],[78,292],[245,285],[271,387],[348,316],[374,268],[27,380]]) {
      place(x-3,y+1,.81,grass);
      place(x,y,1,flower);
      place(x+4,y-4,.67,flower);
    }
    for (const [x,y,s] of [[5,6,1],[24,5,.75],[7,22,.8],[99,3,.67],[4,92,.84],[8,109,.56],
      [409,9,1.15],[390,5,.75],[416,29,.7],[415,140,.95],[402,147,.62],
      [3,285,.93],[12,297,.64],[4,400,.78],[13,413,1.05],[32,416,.7],
      [303,419,.86],[415,325,.78],[414,390,.7],[400,411,1.07],[417,415,.86]]) {
      place(x, y, s, tree);
    }
    // Continuous two-tone lines keep the seven columns legible on small screens.
    for (let p = 0; p <= 420; p += 60) {
      c.fillStyle = "#3b703853";
      c.fillRect(p-1, 0, 1, 420); c.fillRect(0, p-1, 420, 1);
      c.fillStyle = "#ffffdf70";
      c.fillRect(p, 0, 1, 420); c.fillRect(0, p, 420, 1);
    }
    c.restore();
  };
})();
