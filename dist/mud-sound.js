"use strict";

function mudJumpSound() {
  let ac, out, bed, wind, mud, skid, rumble, motor, noise, impact, duck;
  let muted = true, active = false, dead = false, timer, nextSpit = 0, endTail = 0;
  const last = Object.create(null), voices = new Set();
  const rand = (a,b) => a + Math.random() * (b-a);
  const clamp = n => Math.min(1, Math.max(0, Number(n) || 0));
  function gain(input, value, dest) {
    const g = ac.createGain(); g.gain.value = value;
    if (input) input.connect(g);
    g.connect(dest);
    return g;
  }
  function filter(type, hz, q) {
    const n = ac.createBiquadFilter();
    n.type = type; n.frequency.value = hz; n.Q.value = q;
    return n;
  }
  function target(param, value, time, tau) {
    param.setTargetAtTime(value, time, tau);
  }
  function fade(param, value, tau) {
    const t = ac.currentTime;
    if (typeof param.cancelAndHoldAtTime === 'function') param.cancelAndHoldAtTime(t);
    else { const now = param.value; param.cancelScheduledValues(t); param.setValueAtTime(now,t); }
    target(param, value, t, tau);
  }
  function init() {
    const Context = typeof AudioContext !== 'undefined' ? AudioContext :
                    typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null;
    if (!Context) return false;
    try { ac = new Context({latencyHint:'interactive'}); } catch (_) { ac = new Context(); }
    out = gain(null,0,ac.destination);
    // A bounded, zero-lookahead soft limiter leaves headroom for overlapping impacts.
    const soft = ac.createWaveShaper(), curve = new Float32Array(2049);
    for (let i=0; i<curve.length; i++) curve[i] = .86 * Math.tanh((i/1024-1)*1.45);
    soft.curve = curve; soft.connect(out);
    const dc = filter('highpass',30,-2); dc.connect(soft);
    impact = gain(null,.74,dc); duck = gain(null,1,dc); bed = gain(null,0,duck);
    noise = ac.createBuffer(1, Math.ceil(ac.sampleRate*2.63), ac.sampleRate);
    const a = noise.getChannelData(0);
    for (let i=0; i<a.length; i++) a[i] = Math.random()*2-1;
    const loop = ac.createBufferSource(); loop.buffer = noise; loop.loop = true;
    function layer(hz,q) {
      const f = filter('bandpass',hz,q); loop.connect(f);
      return {hz:f.frequency, vol:gain(f,0,bed).gain};
    }
    rumble = layer(140,.76); skid = layer(810,7); mud = layer(450,.54); wind = layer(1460,.45);
    const osc = ac.createOscillator();
    const h = new Float32Array([0,.79,.29,.44,.12,.26,.07,.1,.035,.059,.021,.035]);
    osc.setPeriodicWave(ac.createPeriodicWave(new Float32Array(h.length),h));
    osc.frequency.value = 36;
    motor = {hz:osc.frequency, vol:gain(osc,0,bed).gain};
    osc.start(); loop.start();
    return true;
  }
  // Percussion: a short attack, a fast pitch fall, and a tapered release. All times in seconds.
  function pulse(type, hz, to, seconds, level, delay=0, attack=.002, q=.7) {
    if (voices.size>=52) return;
    const t=ac.currentTime+delay, end=t+seconds, noisy=type==='noise';
    const src = noisy ? ac.createBufferSource() : ac.createOscillator();
    let n=src;
    if (noisy) { src.buffer=noise; n=filter('bandpass',hz,q); src.connect(n); }
    else src.type=type;
    n.frequency.setValueAtTime(hz,t);
    n.frequency.exponentialRampToValueAtTime(to,t+(noisy ? seconds*.7 : Math.min(.065,seconds*.51)));
    const g=gain(n,0,impact);
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(level,t+attack);
    g.gain.exponentialRampToValueAtTime(level*.21,t+attack+(seconds-attack)*.27);
    g.gain.exponentialRampToValueAtTime(.0001,end);
    g.gain.linearRampToValueAtTime(0,end+.004);
    voices.add(src);
    src.onended=()=>{voices.delete(src);src.disconnect();if(n!==src)n.disconnect();g.disconnect()};
    if (noisy) src.start(t,rand(0,1.8)); else src.start(t);
    src.stop(end+.008);
  }
  const grit = (...p)=>pulse('noise',...p);
  const thud = (...p)=>pulse('sine',...p);
  function scatter(count, span, top, level) {
    for(let i=0;i<count;i++){
      const x=i/count, f=rand(.55,1)*top;
      grit(f,f*rand(.28,.6),rand(.035,.09),level*(1-.55*x),span*(x+rand(0,.6)/count),.001,1.65);
    }
  }
  function hit(name) {
    if (!active || muted || !ac || dead) return;
    const t=ac.currentTime;
    if (t-(last[name]??-1)<(name==='crate' ? .04 : .076)) return;
    last[name]=t;
    switch(name) {
      case 'ready':
        grit(3400,2300,.062,.43,0,.001,3.6);
        pulse('triangle',1720,1040,.061,.15);
        break;
      case 'catch':
        grit(4320,1080,.044,.57,0,.001);
        pulse('triangle',545,152,.057,.39,.003);
        grit(2110,830,.032,.42,.018,.001);
        break;
      case 'perfect':
        // Clear the motor briefly. The first snap, compressed low punch and
        // delayed air wash should stay distinct even on small phone speakers.
        fade(duck.gain,.24,.006); target(duck.gain,1,t+.113,.082);
        grit(5200,930,.086,.64,0,.001);
        pulse('triangle',305,88,.159,.31,.002,.003);
        thud(130,48,.32,.69,.007,.009);
        grit(380,106,.245,.66,.013,.009);
        grit(1360,4940,.197,.42,.016,.021,.48);
        grit(2960,400,.46,.39,.058,.052,.57);
        scatter(5,.13,3200,.145);
        break;
      case 'jump':
        thud(125,54,.21,.35); grit(1940,460,.255,.29,.009,.019);
        break;
      case 'miss':
        grit(720,155,.23,.32,.002,.009); thud(97,49,.165,.17);
        break;
      case 'crate':
        pulse('triangle',273,114,.107,.156);
        grit(1810,510,.097,.39); scatter(6,.15,4700,.218);
        break;
      case 'land':
        thud(109,39,.27,.36,.002,.005); grit(540,139,.17,.34);
        grit(1200,340,.104,.155,.051);
        break;
      case 'splash':
        grit(670,1950,.248,.27,.002,.023); scatter(6,.18,2350,.18);
        break;
      case 'finish':
        endTail=t+.4;
        grit(510,2940,.29,.29,0,.067,.5); grit(2750,500,.36,.28,.086,.041);
        scatter(8,.245,4200,.13);
        break;
    }
  }
  function update(speed, charge, air, boost) {
    if (!active || muted || !ac || dead) return;
    const t=ac.currentTime, v=clamp(speed), x=air?0:clamp(charge), z=clamp(boost);
    const rpm=35+v*32+x*39+z*8+(air?6:0);
    target(motor.hz,rpm+Math.sin(t*22)*(.45+x*1.3),t,.053);
    target(motor.vol,(.046+v*.039+x*.041)*(air ? .52 : 1),t,.035);
    target(rumble.hz,rpm*3.5,t,.055); target(rumble.vol,air ? .015 : .062+v*.07,t,.055);
    target(skid.hz,620+1230*x+39*Math.sin(t*36),t,.026);
    target(skid.vol,.2*x,t,.018);
    target(mud.hz,326+370*x,t,.046); target(mud.vol,x*.16,t,.03);
    target(wind.hz,730+v*1180+z*880,t,.071);
    target(wind.vol,.042*v*v+(air ? .04 : 0)+z*.093,t,.045);
    if(x>.03 && t>=nextSpit){
      grit(rand(490,1490),190,rand(.04,.09),.045+x*.136,0,.003,1.3);
      nextSpit=t+rand(.044,.113)*(1.2-.58*x);
    }
  }
  function unlock() {
    if (dead) return;
    clearTimeout(timer);
    try {
      if (!ac && !init()) return;
      if (ac.state==='closed') return;
      if (!active) {
        endTail = 0; nextSpit = 0;
        for (const key of Object.keys(last)) delete last[key];
      }
      active=true;
      if (ac.state!=='running') ac.resume()?.catch(()=>{});
      fade(out.gain, muted?0:.82,.008);
      fade(bed.gain,1,.024);
    } catch (_) { destroy(); }
  }
  function mute(flag) {
    muted=!!flag;
    if (ac && !dead && active) fade(out.gain,muted?0:.82,.008);
  }
  function suspend() {
    active=false; clearTimeout(timer);
    if(!ac || dead) return;
    fade(bed.gain,0,.012);
    for (const band of [motor,skid,mud,wind,rumble]) fade(band.vol,0,.018);
    const tail=Math.max(0,endTail-ac.currentTime);
    if (tail) target(out.gain,0,ac.currentTime+tail,.01);
    else fade(out.gain,0,.01);
    timer=setTimeout(()=>{
      if(!active && !dead && ac && ac.state!=='closed'){
        for(const src of voices) { try { src.stop(); } catch (_) {} }
        ac.suspend()?.catch(()=>{});
      }
    },Math.ceil(tail*1000)+80);
  }
  function destroy() {
    if(dead) return;
    dead=true; active=false; clearTimeout(timer);
    const ctx=ac;
    if (!ctx) return;
    if (out) fade(out.gain,0,.005);
    const close=()=>{
      for(const src of voices){try{src.stop()}catch(_){}}
      voices.clear();
      if (ctx.state!=='closed') ctx.close?.()?.catch(()=>{});
      ac=out=bed=wind=mud=skid=rumble=motor=noise=impact=duck=null;
    };
    if(ctx.state==='running') timer=setTimeout(close,43);
    else close();
  }
  return {unlock,mute,update,hit,suspend,destroy};
}
