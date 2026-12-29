/* A 400 × 448 sunlit canyon. All terrain is decorative and traversable. */
(() => {
  "use strict";
  window.paintDunes = function paintDunes(c) {
    let seed=71833;
    function random() {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    function path(d,fill,stroke,width=1) {
      const p=new Path2D(d);
      if(fill){c.fillStyle=fill;c.fill(p);}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
    }
    function spot(x,y,rx,ry,color,tilt=0) {
      c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);
      c.fillStyle=color;c.fill();
    }
    function gradient(y,h,a,b) {
      const g=c.createLinearGradient(0,y,0,y+h);
      g.addColorStop(0,a);g.addColorStop(1,b);
      return g;
    }
    function place(x,y,s,f,flip=false) {
      c.save();c.translate(x,y);c.scale(flip?-s:s,s);f();c.restore();
    }
    c.save();
    c.beginPath();c.rect(0,0,400,448);c.clip();
    c.lineJoin=c.lineCap="round";
    c.fillStyle=gradient(0,448,"#ecac64","#f6c77e");c.fillRect(0,0,400,448);
    const light=c.createRadialGradient(195,212,5,195,212,270);
    light.addColorStop(0,"#ffdf8dc9");light.addColorStop(1,"#d2763c33");
    c.fillStyle=light;c.fillRect(0,0,400,448);

    // Wind-blown banks and soft crescents between the wheel tracks.
    for(let i=0;i<85;i++){
      spot(400*random(),448*random(),14+55*random(),2+11*random(),
        i%3?"#fff0a81c":"#bb59341a",-.18);
    }
    for(const [x,y,s] of [[25,88,1],[260,90,1.3],[124,175,.62],[48,298,.74],
      [98,340,.9],[215,310,.85],[307,147,.72],[271,400,.95],[132,113,.65]]){
      place(x,y,s,()=>{
        path("M-6 8 Q20 -7 71 -8 Q24 -1 14 11 Q7 16 -6 8Z","#c772372c");
        path("M-8 9 Q23 -8 72 -8",null,"#fff2bc5e",2);
        path("M14 18 Q30 8 50 8",null,"#fff1bb57",1.6);
      });
    }
    // A broad central avenue, two meandering flanks and a faint cross-track.
    function trail(d,width,opacity) {
      c.save();
      c.globalAlpha*=opacity;
      path(d,null,"#b867352f",width+4);
      path(d,null,"#ffe5a173",width+1.5);
      path(d,null,"#efd096",width);
      path(d,null,"#fbdaa1",width-4);
      c.setLineDash([1.2,3.6]);
      c.lineCap="butt";
      path(d,null,"#a9603852",width*.58);
      c.setLineDash([]);
      c.lineCap="round";
      path(d,null,"#fbdaa1",width*.37);
      c.restore();
    }
    trail("M80 223 C174 208 223 241 320 224",17,.4);
    trail("M204 39 C138 92 71 123 80 224 C87 304 115 332 200 409",30,.9);
    trail("M199 39 C270 91 328 139 320 224 S263 352 200 409",30,.9);
    trail("M199 39 C197 132 211 172 201 233 S189 341 201 409",35,.78);

    // Pebbles are deliberately much smaller than the lightest tank.
    for(let i=0;i<1300;i++){
      const x=400*random(),y=448*random(),r=.2+random()*1.55;
      spot(x,y,r*1.3,r*.63,i%2?"#ad63372a":"#fff5c968",-.21);
      if(i%23===0)spot(x+3,y+1,.85,.6,"#fff9cf9c");
    }
    function stone() {
      spot(1,1.3,5.4,2.5,"#7e39273d");
      path("M-4 1 L-3 -2 L0 -3.3 L3 -2 L4 .5 L2 2 L-2 2Z","#ce7b43","#a05235",.7);
      path("M-3.3 -.4 L-2.5 -2 L0 -3 L2.6 -2 L1 -.5Z","#ffca78");
    }
    function mesa() {
      spot(4,13,30,13,"#9f452d38",-.11);
      path("M-25 -3 L-24 12 L-17 18 L-5 21 L4 18 L13 18 L24 9 L24 -7Z",
        gradient(-7,27,"#ce613c","#a14d36"),"#813d33",1.6);
      path("M-23 -2 L-15 4 L-16 17 L-23 12Z M-14 4 L-4 8 L-5 19 L-14 16Z","#df7548");
      path("M11 2 L23 -6 L22 8 L13 15Z M-4 9 L4 7 L3 16 L-4 20Z","#8d4334");
      path("M-23 9 L-16 13 L-6 16 L5 13 L12 13 L22 6",null,"#f19a576b",1.8);
      path("M-25 -4 L-20 -13 L-8 -15 L-2 -18 L15 -16 L24 -8 L22 -1 L13 5 L5 5 L-5 9 L-18 5Z",
        gradient(-16,25,"#ffb762","#e9874e"),"#9e5035",1.45);
      path("M-23 -4 L-19 -12 L-7 -13 L-2 -16 L13 -14",null,"#ffdb87",2);
      path("M-16 -3 L-11 -9 L-1 -8 L6 -12 L16 -7 L11 0 L-5 4Z","#cb67402e");
      path("M-17 5 L-14 0 L-6 -2 M20 0 L12 -1 L9 -5",null,"#b7583966",1);
    }
    function cactus() {
      spot(2,0,8.5,3.5,"#6f422b50");
      path("M-3 0 L-4 -6 Q-12 -6 -11 -15 Q-10 -19 -7 -16 Q-7 -11 -4 -11 L-4 -22 Q-1 -29 3 -23 L3 -15 Q7 -15 7 -20 Q10 -23 12 -19 Q12 -11 4 -10 L4 0Z",
        gradient(-25,25,"#82c957","#358862"),"#406547",1.45);
      path("M-1.5 -2 L-1.5 -21 M-9 -14 L-8 -11 M9 -18 L8 -15",null,"#cdf172",1.65);
      path("M1 -18 L1 -4",null,"#316a4a",1.25);
      spot(-.5,-24,3,2,"#e75c44");
      spot(-1,-25,1.6,1,"#ffdd71");
    }
    function scrub() {
      spot(0,0,8.5,2.8,"#91522e38");
      path("M-6 0 L-10 -6 L-4 -4 L-3 -10 L0 -4 L5 -11 L5 -4 L10 -5 L6 0Z",
        "#99a544","#827137",1);
      path("M-4 0 L-6 -4 L0 -1 L3 -6 L3 -2 L6 -3 L4 0Z","#dfd75c");
    }
    // Layered buttes stay near corners, leaving both capture circles clear.
    const outcrops=[[-1,4,1.55],[45,-3,1.13],[83,-9,.88],[11,30,1.24],
      [39,31,.7],[-10,58,1.22],[5,124,.87],[-10,141,1.18],
      [345,-11,1.45],[383,5,1.6],[407,34,1.17],[371,40,.7],
      [405,77,.78],[394,125,.74],[409,142,1.13],
      [-8,300,1.24],[8,321,.69],[-6,370,.9],[2,408,1.3],
      [29,418,.91],[11,439,1.65],[59,443,1.1],[92,451,.78],
      [402,294,.74],[398,312,.9],[413,331,1.2],[404,384,1.01],
      [388,414,1.22],[355,426,.82],[397,449,1.4],[331,448,.9]];
    for(const [x,y,s] of outcrops)place(x,y,s,mesa,x>200);
    for(const [x,y] of [[50,69],[80,42],[37,104],[45,161],[12,200],[17,260],
      [40,303],[62,370],[84,407],[138,425],[276,416],[316,371],[366,355],
      [376,272],[386,200],[352,160],[360,86],[335,51],[282,44],[116,42],
      [136,127],[145,283],[252,164],[250,282]]){
      place(x,y,.55+random()*.8,stone);
      place(x+6,y+3,.4+random()*.4,stone);
      if(x<100||x>300)place(x-5,y-3,.55+random()*.54,scrub);
    }
    for(const [x,y,s] of [[69,53,.93],[30,100,1.02],[16,177,.74],[27,284,.82],
      [53,395,1.1],[102,424,.64],[336,407,.9],[372,374,1],[377,173,.79],
      [365,99,.84],[332,37,1.1]]){
      place(x,y,s,cactus,x>200);
      place(x+7,y+1,s*.7,scrub);
    }
    c.restore();
  };
})();
