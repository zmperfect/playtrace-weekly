"use strict";

// Original cut-paper illustrations. Only game-owned IDs and colours are used.
const laneArt = (() => {
  const ink="#121934", milk="#fff6d7", pink="#ff4978", sun="#ffcf44", mint="#61f6db";
  const path=(d,f,s="none",w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const dot=(x,y,r,c,s="none",w=3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`;
  const pair=shape=>shape+`<g transform="translate(120) scale(-1 1)">${shape}</g>`;
  const svg=(vb,data,aspect="xMidYMid meet")=>`<svg aria-hidden="true" viewBox="${vb}" preserveAspectRatio="${aspect}" xmlns="http://www.w3.org/2000/svg">${data}</svg>`;
  const bolt=path("M63 2 44 25H57L53 39 76 15H62Z",sun,ink);
  const palettes=[
    ["#ec451d","#ff9f38","#ffec83"],["#ee2c65","#ff6b4a","#ffdc70"],
    ["#6570ee","#e8e8ff","#70ecff"],["#0c8e9e","#4ee4c6","#c3ffa4"],
    ["#7934ab","#a094ff","#ff83da"],["#2856ca","#54b4ff","#e0fdff"],
    ["#f48836","#fff6e7","#fff269"],["#7123ae","#794de6","#f7a0fd"],
    ["#2977d3","#f8d339","#5bffff"]
  ];
  const ear=(kind,c)=>{
    if(kind===2)return pair(path("M35 40 Q-1 -4 30 0Q49 4 53 40Z",c,ink,4)+path("M37 32 26 8Q33 2 45 33Z",pink));
    if(kind===6||kind===4)return pair(dot(30,31,15,ink)+dot(30,31,9,kind===4?"#aa8de6":"#f68171"));
    if(kind===5)return pair(path("M34 46 6 16 32 19 22 9 58 27Z",milk,ink,4));
    if(kind===3)return pair(path("M39 19 44 2Q69 2 80 32L52 27Z",c,ink));
    if(kind===8)return pair(path("M41 42 Q-14 6 17 8L48 25 42 2 61 26Z",c,ink,4)+path("M37 30 14 14 35 21Z",ink));
    return pair(path("M20 52 10 8 22 10 50 30Z",kind===7?ink:c,ink,4)+path("M25 41 17 16 39 29Z",kind===7?"#da98ff":pink,ink,2));
  };
  function face(i) {
    const [shade,c,light]=palettes[i];
    const round=i===4||i===6||i===3;
    const head=round?"M60 17 Q101 15 102 60 Q103 84 60 90 Q17 84 18 60 Q19 15 60 17Z":
      "M60 19 Q91 17 98 46L108 57 98 57 108 68 91 69 94 76 60 91 26 76 29 69 12 68 22 57 12 57 22 46 Q29 17 60 19Z";
    const fur= i===3?"#82f0d2":c;
    let body=pair(path("M60 75 25 79 2 104 60 114Z",shade,ink,4)+path("M60 106 12 79 22 73 60 88Z",light,ink,4));
    let base=ear(i,c)+path(head,fur,ink,4);
    base+=path("M25 51Q29 27 53 23L43 30 48 32Z",milk);
    base+=pair(path("M60 73 25 56 31 66 24 66 60 89Z",i===7?"#43397a":milk));
    if(i===0)base+=pair(path("M53 21 60 42 60 21ZM32 30 47 37 39 25ZM21 44 39 50 20 53ZM17 66 40 60 24 59Z",ink));
    if(i===1)base+=pair(path("M60 66 37 43 19 38 22 57 15 65 36 70 60 85Z",milk)+path("M29 57 40 60 36 63Z",shade));
    if(i===5||i===8)base+=pair(path("M60 56 18 29 30 55 23 52 40 71 60 67Z",ink));
    if(i===4||i===6)base+=pair(path("M24 55Q26 32 48 44L54 57Q33 84 24 55Z",ink));
    if(i===7)base+=pair(path("M24 41 37 56 56 53 50 64 28 59Z",pink));
    if(i===3)base+=pair(path("M22 52 6 39 8 59 29 69Z",c,ink,4));
    const eyeColor=i===1||i===0?sun:mint;
    if(i===2||i===4||i===0){
      base+=path("M18 39 54 42 60 46 67 42 102 39 93 62 71 66 60 54 50 66 27 62Z",ink,ink,2)+
        pair(path("M24 44 53 47 46 54 30 53Z",eyeColor)+path("M29 44 34 44 41 56 37 56Z",milk));
    }else{
      base+=pair(path("M27 43 55 51Q34 73 27 43Z",eyeColor,ink,3)+dot(42,53,4,ink)+dot(43,51,1.3,milk));
    }
    if(i===5||i===8)base+=path("M49 60 60 52 71 60 60 81Z",sun,ink,3)+path("M60 57V76L68 60Z","#f97632");
    else if(i===3)base+=path("M24 63Q58 86 96 63L81 78 60 88 34 76Z",ink)+pair(path("M35 70 44 73 40 78Z M47 74 57 76 51 81Z",milk));
    else base+=path("M52 64 68 64 60 71Z",ink,ink,2)+path("M60 70 53 75M60 70 67 75","none",ink,3);
    const gear=[
      bolt,
      path("M54 23 60 17 66 23 60 36Z",milk),
      pair(dot(20,54,10,shade,ink,4)+dot(19,54,5,mint))+path("M15 40Q60 2 105 40","none",ink,5),
      path("M44 29 54 31 60 40 66 31 76 29 60 24Z",ink),
      path("M14 40Q25 6 59 9Q87 8 98 32L120 36 88 40 56 34Z",sun,ink,4)+path("M38 20H51L45 24 47 29H34Z",ink),
      path("M39 14 51 19 63 3 82 11 67 20 71 29 50 34Z",sun,ink),
      pair(dot(17,51,13,pink,ink,4)+dot(17,51,7,sun,ink))+path("M15 41Q20 -4 65 6Q105 6 106 43","none",ink,6),
      path("M65 20Q50 25 64 37Q43 37 49 24L57 18Z",milk)+pair(path("M30 65 8 70M33 69 15 77","none",ink,2)),
      pair(dot(38,22,8,ink)+dot(38,22,5,mint))+path("M46 21H74","none",ink,4)
    ];
    return `<g transform="rotate(${[5,-7,6,-6,5,-4,7,-6,5][i]} 60 55)">${body+base+gear[i]}</g>`;
  }
  function portrait(i) {
    const [dark,,light]=palettes[i];
    let bg=path("M0 0H120V100H0Z",dark)+dot(63,53,47,light);
    for(let x=0;x<10;x++)bg+=path(`M${x*25-90} 102 l90 -106h9l-70 106Z`,"#ffffff30");
    for(let y=0;y<4;y++)for(let x=0;x<5-y;x++)bg+=pair(dot(4+x*5,97-y*5,1.6,"#15193455"));
    return svg("0 0 120 100",bg+face(i),"xMidYMid slice");
  }
  const stars=path("M37 35l1 -5 1 5 5 1 -5 1 -1 5 -1 -5 -5 -1Z M130 43l1 -3 1 3 3 1 -3 1 -1 3 -1 -3 -3 -1Z",milk);
  function scene(i){
    const [sky,surface,neon]=[
      ["#f36f5d","#faaf65","#ffe399"],["#6b53d7","#df79bc","#ffc8ae"],["#1289cc","#45c4ce","#fff2b0"]
    ][i];
    let scenery=path("M0 0H180V254H0Z",sky)+dot(88,118,59,neon)+stars+
      path("M-5 93 63 94 73 102 -6 100 M45 112 199 102V117Z M12 130 180 125V145Z",surface);
    for(let layer=0;layer<2;layer++){
      for(let j=0;j<14;j++){
        const x=j*15-8-layer*6;
        const h=19+((i+11)*(j+1)*(layer+4)*7)%54;
        const y=166+layer*18-h;
        scenery+=path(`M${x} ${y}h12v${h}h-12Z`,layer?"#333566":"#69417388");
        for(let k=0;k<h/8-1;k++)if((j+k)%3)scenery+=path(`M${x+3} ${y+3+k*7}h5v3h-5Z`,neon);
      }
    }
    const rig=[
      path("M17 176 33 66H47L63 176H51L39 98 28 176M16 88 134 50 140 56 18 103 M38 69 130 55 40 42 22 89","none",ink,5)+path("M115 63V97M120 63V97","none",ink,2)+path("M102 96H136V114H102Z",sun,ink,4)+path("M8 174 142 168 119 195H41Z",ink),
      path("M51 181 83 92H80V82H87L90 31 94 82H101V92H97L129 181H114L90 121 66 181Z",ink)+path("M65 136H115M72 153H108M71 98H108M73 75H107","none",ink,5)+path("M70 88H110L103 98H77Z",milk,ink,3)+dot(90,31,6,milk)+dot(90,31,15,"#ffffff44"),
      path("M23 177V59H36V177M129 177V84H139V177M0 159 180 137V147L0 174Z",ink)+path("M-3 112 29 60Q81 161 134 84L182 111","none",ink,4)+
      [45,60,75,90,105,120].map((x,j)=>path(`M${x} ${[86,105,114,116,112,102][j]}V${154-j*2}`,"none",ink,2)).join("")
    ];
    scenery+=rig[i]+path("M0 177H180V258H0Z",ink);
    for(let j=0;j<8;j++)scenery+=path(`M${j*34-36} 255 90 176 ${j*34-28} 255Z`,surface+"70");
    scenery+=path("M0 184H180M0 196H180M0 218H180","none",surface+"70",2);
    return svg("0 0 180 254",scenery,"xMidYMid slice");
  }
  return {portrait,scene,colors:i=>palettes[i]};
})();
