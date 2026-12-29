/* Original tabletop pieces for 十回合征服. All shapes are in local cell coordinates. */
window.TenArt = (() => {
  "use strict";
  const ink = "#20243a", light = "#fff6c7", gold = "#ffc746", bronze = "#c67529",
    iron = "#657999", ice = "#d5eef5", white = "#fffdf0", leather = "#924633";
  const teams = [
    {dark:"#123d81", mid:"#1276dd", bright:"#33cfff", shine:"#a4f9ff"},
    {dark:"#90203a", mid:"#e53945", bright:"#ff7657", shine:"#ffcd99"},
    {dark:"#665735", mid:"#967747", bright:"#fff0bb", shine:white}
  ];
  // Reuse fixed paths. Flags animate by transforming the cloth around its mast.
  const geometry = new Map();
  function draw(c,side,fn,flip=false) {
    c.save();
    try {
      c.lineJoin = c.lineCap = "round";
      if (flip) c.scale(-1,1);
      const paint = (d,f,s=ink,w=1.75) => {
        let p=geometry.get(d);
        if(!p) { p=new Path2D(d); geometry.set(d,p); }
        if(f) { c.fillStyle=f; c.fill(p); }
        if(s) { c.strokeStyle=s; c.lineWidth=w; c.stroke(p); }
      };
      const fill = (d,f) => paint(d,f,null);
      const line = (d,s=ink,w=1.25) => paint(d,null,s,w);
      function oval(x,y,w,h,f,s=null,k=1.6) {
        c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2);
        c.fillStyle=f; c.fill();
        if(s) { c.lineWidth=k; c.strokeStyle=s; c.stroke(); }
      }
      fn({c,p:teams[side] || teams[2],paint,fill,line,oval});
    } finally { c.restore(); }
  }

  function base({oval,p,fill,line},size) {
    oval(0,14,size+2,4.6,"rgba(35,28,39,.27)");
    oval(0,13,size,4.6,p.dark,ink);
    oval(0,10.9,size,4.5,p.mid,ink,1.3);
    line("M-13 13 Q-5 16 7 14.6",p.bright,1.4);
    fill("M-2 15 L0 13.5 2 15 0 16.6Z",light);
  }

  function guard({c,p,paint,fill,line,oval},t) {
    // Steel blade, rolled guard and leather grip.
    paint("M7 10 L12 -1 17 1 12 12Z",leather);
    paint("M11 -1 L19 -17 24 -21 24 -14 17 1Z",ice);
    fill("M14 -1 L23 -19 23 -14 16 0Z",iron);
    line("M13 -4 L20 -16",white,1.5);
    paint("M9 -5 L20 0 19 3 8 -1Z",gold,ink,1.4);
    paint("M-12 11 L-14 -4 4 -7 12 5 8 12Z",p.dark);
    paint("M-5 4 L6 3 Q13 4 10 11 L0 11Z",iron);
    line("M3 6 Q7 5 8 8",ice,2);
    oval(11,3,4.4,4,iron,ink);
    line("M9 2 Q11 0 13 2",ice,1.5);
    // Helmet crest, deliberately swept away from the blade.
    c.save(); c.translate(-4,-17); c.rotate(.065*Math.sin(t*3));
    paint("M-2 2 Q-6 -4 -17 0 Q-14 -10 -5 -8 Q1 -8 3 0Z",p.mid);
    fill("M-15 -2 Q-10 -11 0 -5 Q-7 -6 -15 -2",p.bright);
    c.restore();
    paint("M-8 -16 L-8 -20 -1 -20 1 -16Z",gold);
    paint("M-16 -4 Q-18 -18 -4 -18 Q8 -19 10 -6 L9 0 2 5 -12 2Z",ice);
    fill("M-15 -5 Q-15 -15 -6 -17 Q-11 -14 -9 -6 L-8 0 -13 1Z",iron);
    fill("M-4 -16 Q4 -17 7 -11 Q1 -14 -4 -13Z",white);
    paint("M-11 -7 L11 -9 10 -1 4 4 -9 3Z",ink,ink,1);
    line("M-5 -4.5 L-.4 -3 M7 -4 L9 -4.8",light,1.75);
    paint("M-14 -5 L-7 -6 -5 0 1 1 1 6 -12 3Z",iron,ink,1.2);
    line("M-5 1 L0 2",ice);
    paint("M-14 -9 L1 -10 1 -17 4 -17 6 -10 11 -11 12 -8 6 -7 5 1 2 1 1 -7 -14 -6Z",gold,ink,1.25);
    line("M-7 -8 L1 -9 M3 -15 L4 -11",light);
    // Shield with a large enamel field and a raised four-point boss.
    c.translate(-1.5,1.5);
    paint("M-22 -3 L-12 -7 -1 -3 Q0 9 -11 15 Q-22 11 -22 -3Z",gold);
    paint("M-19 -1 L-12 -4 -4 -1 Q-4 7 -11 12 Q-19 8 -19 -1Z",p.mid,p.dark,1);
    fill("M-19 -1 L-12 -4 -11 11 Q-18 7 -19 -1",p.bright);
    fill("M-12 -2 L-10 2 -6 3 -10 5 -11 9 -13 5 -17 4 -13 2Z",white);
    line("M-20 -3 L-12 -6 -5 -3",light,1.2);
  }

  function archer({c,p,paint,fill,line,oval},t) {
    // Quiver and fletching, visible above the trailing edge of the hood.
    paint("M-20 -6 L-11 -10 -4 8 -14 11Z",leather);
    paint("M-17 -7 L-23 -12 -23 -18 -18 -15 -15 -8Z M-14 -8 L-17 -17 -15 -22 -11 -18 -11 -8Z",white);
    line("M-20 -14 L-16 -8 M-14 -17 L-13 -8",bronze,1.6);
    c.save(); c.translate(-7,-2); c.rotate(Math.sin(3*t)*.06);
    paint("M0 0 Q-8 1 -16 10 L-9 10 -12 14 Q-1 13 3 7Z",p.mid);
    fill("M-12 8 L-3 3 -7 8Z",p.bright);
    c.restore();
    paint("M-10 2 L3 0 7 11 -11 12Z",p.dark);
    line("M-8 6 L4 9",leather,3.6);
    oval(6,10,4,2.8,leather,ink);
    paint("M-17 -7 Q-17 -14 -11 -18 L-13 -22 Q-3 -26 4 -20 Q10 -17 11 -9 L5 2 -9 4 Q-16 1 -17 -7Z",p.mid);
    fill("M-16 -8 Q-14 -16 -8 -17 L-11 -21 Q-1 -24 4 -18 Q-7 -18 -13 -7Z",p.bright);
    fill("M-15 -6 Q-13 -10 -7 -10 L-4 1 -10 2Z",p.dark);
    paint("M-9 -6 Q-6 -15 3 -17 Q11 -15 11 -8 L8 -3 -1 1 -7 -1Z",ink,p.shine,1.8);
    line("M0 -10 L2 -9 M6 -10 L8 -11",light,1.8);
    paint("M-11 -1 L9 -5 7 1 -3 5 -10 3Z",p.bright);
    line("M-7 0 L4 -2",p.shine,1.15);
    // Drawn bow. The grip remains still while the top and bottom tips taper.
    line("M11 -19 L-12 -3 11 12",ink,2);
    line("M11 -19 L-12 -3 11 12",light,.9);
    paint("M9 -21 Q22 -16 20 -4 Q22 7 10 13 L13 7 Q19 1 16 -4 Q19 -10 12 -16Z",gold);
    line("M13 -17 Q20 -12 18 -6",light,1.5);
    paint("M5 4 L13 -2 17 2 8 8Z",leather);
    oval(16,0,3.4,3.2,bronze,ink,1.3);
    line("M-12 -3 L21 -4",ink,3.4);
    line("M-12 -3 L21 -4",gold,1.55);
    paint("M18 -8 L25 -4 18 0Z",white,ink,1.4);
    oval(-12,-2,4,3.6,leather,ink);
    line("M-14 -3 L-11 -4",gold,1.4);
  }

  function rider({c,p,paint,fill,line,oval},t) {
    // Short pennon and the rider's steel sallet.
    c.save(); c.translate(-10,-6); c.rotate(.04*Math.sin(4*t));
    paint("M3 -11 Q-6 -19 -14 -14 L-10 -11 -13 -7 Q-6 -10 3 -5Z",p.mid);
    line("M-11 -14 Q-6 -15 -1 -12",p.bright,2);
    c.restore();
    paint("M-16 -8 Q-16 -20 -6 -21 Q3 -21 4 -12 L0 -4 -11 -2Z",ice);
    fill("M-15 -8 Q-15 -16 -9 -19 L-10 -10 -7 -5Z",iron);
    paint("M-9 -12 L5 -14 4 -8 -2 -4 -10 -6Z",ink);
    line("M-7 -9 L-3 -9",light,1.9);
    paint("M-15 -12 L-7 -15 4 -16 6 -13 -8 -11Z",p.bright,ink,1.2);
    paint("M-11 -20 Q-5 -28 -1 -25 L-4 -20Z",p.bright);
    paint("M-12 -7 Q-20 -3 -22 7 L-12 9 -2 1Z",p.mid);
    line("M-12 -5 L-18 3",p.bright,2);
    // Large ivory horse head, dark mane, bridle and saddle cloth.
    paint("M-17 11 L-17 2 -4 -1 Q-2 -14 8 -16 L18 -10 13 11Z",leather);
    paint("M-6 4 L-6 -1 -9 -1 -4 -5 -6 -6 Q2 -11 6 -15 L4 -7Z",ink);
    paint("M-16 2 Q-6 5 -2 -2 L3 9 -8 13 -17 9Z",p.mid);
    fill("M-15 4 L-5 6 -9 11 -15 8Z",p.bright);
    line("M-16 8 L-8 12 1 8",gold,1.8);
    paint("M-4 9 Q3 2 3 -9 L7 -13 5 -21 12 -16 17 -20 17 -13 Q21 -10 21 -6 L24 0 Q26 6 19 7 L12 4 11 12 1 12Z",white);
    fill("M4 -7 Q4 2 -1 9 L6 11 10 4 8 0 13 3 10 -5Z","#ceb290");
    fill("M17 -1 Q23 -3 24 1 Q25 5 20 6 L16 4Z","#d99678");
    oval(21,1,1.3,1,ink);
    oval(14,-7,1.65,1.8,ink);
    line("M12 -10 L15 -9",ink,1.4);
    line("M4 -10 L17 -14 M7 -12 L12 0 19 5 M15 3 L21 -4",leather,2.3);
    paint("M-4 8 Q4 8 10 3 L14 6 10 13 -1 12Z",p.mid);
    fill("M0 9 L10 5 7 9 2 11Z",p.bright);
    line("M-8 -2 Q-2 6 11 0",ink,1.3);
    oval(11,0,2,2,gold,ink,1);
    oval(-9,-2,4,3.3,iron,ink);
    line("M-11 -3 L-8 -4",ice,1.6);
  }
  function unit(c,type,side,t=0) {
    draw(c,side,a=>{
      base(a,18);
      [guard,archer,rider][type](a,t);
    },side===1);
  }
  function flag({c,p,paint,fill,line,oval},x,y,scale,t) {
    c.save(); c.translate(x,y); c.scale(scale,scale);
    line("M0 -1 V19",ink,2.8);
    line("M0 0 V18",gold,1.15);
    c.transform(1,.085*Math.sin(3.2*t),0,1,0,0);
    paint("M0 0 Q6 -2 11 1 L19 0 16 5 19 10 Q14 12 9 9 Q4 7 0 9Z",p.mid,ink,1.55);
    fill("M1 1 Q6 -1 11 2 L17 1 15 4 Q6 1 1 4Z",p.bright);
    fill("M7 1 L10 4.5 7 8 4 4.5Z",p.shine);
    oval(0,-1,1.75,1.75,gold,ink,1);
    c.restore();
  }

  function castle(c,side,t=0) {
    draw(c,side,a=>{
      const {p,paint,fill,line,oval}=a;
      oval(0,14,26,4,"rgba(35,28,39,.27)");
      flag(a,-3,-24,.94,t);
      paint("M-23 14 L-23 -1 H23 V14Z",iron);
      for(const x of [-18,18]) {
        c.save(); c.translate(x,0);
        paint("M-6 14 L-6 -2 -8 -5 V-11 H-4 V-8 H-1.5 V-11 H2 V-8 H4 V-11 H8 V-5 L6 -2 V14Z",ice);
        fill("M1 -3 L7 -6 5 -2 5 13 1 13Z",iron);
        fill("M-7 -7 H7 V-5 L4 -3 H-5Z",p.mid);
        line("M-6 -7 L4 -7",p.shine,1.3);
        line("M-1 0 V4",ink,2.6);
        line("M-5 8 H-2 M3 6 H5",iron);
        paint("M-7 14 V11 H7 V14Z",p.dark,ink,1.45);
        c.restore();
      }
      paint("M-12 15 V-7 L-14 -9 V-17 H-9 V-14 H-5 V-17 H5 V-14 H9 V-17 H14 V-9 L12 -7 V15Z",ice);
      fill("M7 -7 L11 -8 V14 H7Z",iron);
      line("M-10 2 H-6 M-7 2 V4 M6 1 H10 M7 8 H10 M-10 8 H-8",iron,1.3);
      paint("M-13 -12 H13 V-8 L0 -2 -13 -8Z",p.mid,ink,1.4);
      fill("M-12 -11 H0 V-3 L-12 -9Z",p.bright);
      paint("M-7 -13 L-3 -10 0 -15 3 -10 7 -13 5 -6 H-5Z",gold,ink,1.4);
      line("M-4 -7 H3",light,1.4);
      paint("M-7 14 V6 C-7 -4 7 -4 7 6 V14Z",light);
      paint("M-5 14 V7 C-5 0 5 0 5 7 V14Z",leather,ink,1.35);
      line("M0 4 V12 M-4 8 H4",ink);
      oval(2.3,10,1,1,gold);
      paint("M-13 16 L-11 13 H11 L13 16Z",iron,ink,1.4);
      line("M-9 14 H6",ice);
    });
  }

  function mine(c,owner,t=0) {
    draw(c,owner,a=>{
      const {paint,fill,line,oval}=a;
      oval(0,12,20,4,"rgba(35,28,39,.3)");
      flag(a,2,-21,1,t);
      paint("M-21 8 L-16 -1 -6 -4 3 0 12 -2 21 8 16 13 -11 14Z","#795444");
      fill("M-20 8 L-16 0 -5 -3 2 2 12 -1 18 5 8 8 -9 10Z","#b28054");
      for (const [x,y,r,k] of [[-3,-2,-.24,1.08],[9,3,.55,.82],[-12,5,-.78,.63],[-2,8,.25,.5]]) {
        c.save(); c.translate(x,y); c.rotate(r); c.scale(k,k);
        paint("M-7 3 L-7 -5 -1 -11 6 -7 8 2 2 8 -4 7Z",gold,ink,1.95/k);
        fill("M-6 -5 L-1 -10 5 -7 1 -3Z","#fff79b");
        fill("M1 -3 L5 -7 7 2 2 7Z","#ef9327");
        fill("M-6 3 L1 -3 2 7 -4 6Z","#ffe735");
        line("M-6 -4 L1 -2 5 -6",light,1.6);
        c.restore();
      }
      c.save(); c.translate(-13,-10); c.scale(1,1+.16*Math.sin(t*3));
      fill("M0 -5 Q0 -1 4 0 Q0 1 0 5 Q-1 1 -4 0 Q-1 -1 0 -5",white);
      c.restore();
    });
  }

  return {unit,castle,mine};
})();
