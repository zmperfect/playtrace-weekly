/* Original miniature armour for the sand basin. Drawn facing east. */
(() => {
  "use strict";
  const ink="#202135",steel="#515773",ivory="#fff6cf",gold="#ffc83e";
  const colors=[
    ["#184880","#1a8bed","#52d5ff","#adfaff"],
    ["#812341","#de384c","#ff7159","#ffc779"]
  ];
  function rect(c,x,y,w,h,r,fill,edge=ink,width=1.2){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke();}
  }
  function dot(c,x,y,r,fill,line=ink,lw=1){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke();}
  }
  function path(c,d,fill,line=ink,width=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p);}
  }
  function stripe(c,x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
  function tank(c,u){
    const [low,body,lit,glint]=colors[u.side],heavy=u.type===1,truck=u.type===2;
    const l=heavy?14:truck?13:11,w=heavy?10.7:9;
    c.save();
    c.lineCap="round";c.lineJoin="round";
    c.scale(1+u.flash*.075,1-u.flash*.035);
    c.save();c.translate(1.8,3);c.rotate(u.hull);
    rect(c,-l-1,-w-1,2*l+2,2*w+2,5,"#58241f61",null);
    c.restore();
    c.save();c.rotate(u.hull);
    for(const sign of [-1,1]){
      const y=sign*(w-1.7);
      rect(c,-l,-2.4+y,2*l,4.8,1.6,"#383644",ink,1.5);
      for(let i=-l+2+(u.motion%3);i<l-1;i+=3)stripe(c,i,y-1.6,1.15,3.1,"#858692");
    }
    rect(c,-l+1,3.5-w,2*l-2,2*w-7,2,low);
    rect(c,-l+2,3.3-w,2*l-4,2*w-8.5,2,u.flash>.5?ivory:body,null);
    for(const sign of [-1,1]){
      rect(c,-l+1,sign*(w-3.2)-1.1,2*l-3,2.2,.9,lit,low,.55);
      dot(c,l-2.2,sign*(w-4.2),1.05,ivory,null);
      dot(c,-l+2,sign*(w-4.2),.75,gold,null);
    }
    for(let k=0;k<3;k++) stripe(c,-l+2.4+1.55*k,-3,.85,6,ink);
    if(truck){
      rect(c,l-7,-6,5.7,12,1.4,lit);
      rect(c,l-5.6,-4.3,2,8.6,.7,ink,null);
    }
    c.restore();
    c.save();c.rotate(u.angle);c.translate(-u.kick*2,0);
    if(truck){
      rect(c,-11,-7.4,16,14.8,2.2,low);
      for(const y of [-4.5,0,4.5]){
        rect(c,-10,y-1.7,16,3.4,1,steel,ink,.85);
        rect(c,-8,y-1.25,11,2.5,.9,glint,null);
        path(c,"M2 "+(y-1.7)+"h3l3 1.7-3 1.7H2Z",gold,ink,.65);
        stripe(c,-7,y-1.45,2,3,body);
      }
    }else{
      for(const y of heavy?[-2.5,2.5]:[0]){
        rect(c,3,y-1.35,heavy?15:13,2.7,.6,"#b5bed0",ink,1.1);
        rect(c,heavy?15:13,y-1.85,4,3.7,.7,steel,ink,.9);
      }
      const a=heavy?8:6;
      rect(c,-a,-a,a*2+1,a*2,heavy?3:5,low,ink,1.4);
      rect(c,-a+.5,-a+.5,a*2-1,a*2-3,heavy?2.6:4,u.flash>.5?ivory:lit,null);
      rect(c,-a+1,-a+2,a*2-2,a*2-4,heavy?2:4,body,null);
      dot(c,-1,-1,heavy?4.3:3.45,low,ink,.7);
      dot(c,-1.4,-1.6,heavy?3.65:2.9,lit,null);
      path(c,"M-2 -3.5L.8 -1.4 -2 .8",null,ivory,1.5);
      if(heavy)stripe(c,4,-5,1.45,9,ivory);
    }
    c.restore();c.restore();
  }
  function hq(c,u,t){
    const [low,body,lit,pale]=colors[u.side],f=u.side?1:-1;
    c.save();c.lineJoin="round";
    rect(c,-34,-18,72,47,9,"#703b2c6b",null);
    rect(c,-36,-22,72,46,7,ink,ink,2.2);
    rect(c,-36,-24,72,42,7,"#797383",ink,1.8);
    rect(c,-34,-23,68,39,5,"#bfb7a8",null);
    for(const x of [-34,19]){
      rect(c,x,-19,15,35,3,low,ink,1.7);
      rect(c,x,-21,15,31,3,body);
      rect(c,x+1,-20,13,8,2,lit,null);
      for(let i=0;i<4;i++)stripe(c,x+3,-9+i*4,9,2,low);
      stripe(c,x+2,11,11,2,pale);
      dot(c,x+7,-16,2.6,Math.sin(4*t)>0?ivory:gold);
    }
    rect(c,-20,-21,40,43,5,low,ink,1.8);
    rect(c,-20,-24,40,38,4,u.flash>.4?ivory:body,ink,1.8);
    rect(c,-18,-22,36,28,3,lit,null);
    rect(c,-16,-20,32,25,3,body,null);
    rect(c,-12,f>0?10:-27,24,12,2,ink);
    for(let i=0;i<4;i++)stripe(c,-10,(f>0?11:-26)+i*2.6,20,1.3,steel);
    for(let i=0;i<4;i++)stripe(c,-10+i*5.3,f>0?20:-27,2.6,2,gold);
    c.save();c.translate(0,-4);c.rotate(u.angle);
    rect(c,0,-2.5,25-u.kick*4,5,1,"#aebcd2",ink,1.6);
    rect(c,20-u.kick*4,-3.4,7,6.8,1.2,steel,ink,1.5);
    c.restore();
    dot(c,0,-3,14,low,ink,1.7);dot(c,0,-5,12.4,lit,ink,1.4);dot(c,0,-5,9.6,body,null);
    path(c,"M0 -13L2.5 -8L8 -7L4 -3L5 2L0 -.5L-5 2L-4 -3L-8 -7L-2.5 -8Z",ivory,low,1);
    c.save();c.translate(26,-15);stripe(c,-1,-17,2,18,ink);
    c.rotate(.09*Math.sin(5*t));path(c,"M0 -17L17 -12L0 -6Z",body,ink,1.6);
    dot(c,0,-17,1.9,gold);c.restore();c.restore();
  }
  function mine(c,m,t){
    const col=m.owner<0?["#744216","#e88e20",gold]:colors[m.owner];
    c.save();c.lineJoin="round";
    dot(c,0,3,23,"#633c2744",null);
    for(const [x,y,r] of [[-18,5,6],[14,-8,9],[4,-15,6],[17,7,8],[-11,-10,9],[5,10,8]]){
      dot(c,x,y,r,"#885533",ink,1.3);dot(c,x,y-2,r-1,"#c79158",null);
    }
    for(const [x,y,s] of [[-11,4,.83],[10,6,.82],[0,0,1.08]]){
      c.save();c.translate(x,y);c.rotate(x*.045);c.scale(s,s);
      path(c,"M-9 -9L0 -23L9 -9L7 4L0 9L-7 4Z","#ef851b","#633708",1.6);
      path(c,"M-8 -9L0 -21L8 -9L0 -5Z","#ffec64",null);
      path(c,"M-8 -9L0 -5V7L-6 3Z","#ffc428",null);
      path(c,"M-7 -9L0 -21V-6Z","#fffab6",null);c.restore();
    }
    const a=3+2*Math.sin(4*t+m.x);
    path(c,"M-15 -15v"+(-a)+"m0 "+a+"v"+a+"m0 "+(-a)+"h"+a+"m"+(-a)+" 0h"+(-a),null,"#ffffdc",1.7);
    rect(c,-17,9,34,16,5,col[0],ink,1.25);
    c.fillStyle=ivory;c.font="900 11px sans-serif";c.textAlign="center";
    c.fillText(m.contested?"争夺":m.owner<0?"矿 +2":m.owner?"红 +2":"蓝 +2",0,21);
    c.restore();
  }
  window.TankArt={tank,hq,mine,colors};
})();
