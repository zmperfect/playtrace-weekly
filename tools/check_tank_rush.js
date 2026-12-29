"use strict";

// Run with node tools/check_tank_rush.js. The browser and this suite use the same fixed step.
const assert = require("node:assert/strict");
const {fresh, order, buy, tick, group, income, specs, dt, limit, cap} = require("../dist/tank-rush.js");
const [light, heavy, rockets] = specs;
const point = ({x,y}) => ({x,y});
const send = (g, where, hold=false) => order(g,where.x,where.y,hold);
const at = (g, side, type, x, y) => {
  g.gold[side] = specs[type].price;
  assert.ok(buy(g,type,side));
  const u = g.units.at(-1);
  Object.assign(u,{x,y,cool:Infinity});
  return u;
};
function isolated() {
  const g=fresh();
  g.units.length=0;
  g.nextBuy=g.nextOrder=Infinity;
  g.ai=point(g.bases[1]);
  for (const b of g.bases) b.cool=Infinity;
  return g;
}
function until(g, done, seconds=8) {
  for(let n=0;n<Math.ceil(seconds/dt) && !done();n++) tick(g);
  assert.ok(done(),"condition not reached within "+seconds+" seconds");
}
function frozen(g) {
  const before=JSON.stringify(g);
  tick(g);
  send(g,g.bases[1],true);
  assert.equal(buy(g,0),false);
  assert.equal(buy(g,1,1),false);
  assert.equal(JSON.stringify(g),before);
}

// An invalid command or failed purchase must not start the timer.
{
  const g=fresh();
  g.gold[0]=0;
  const before=JSON.stringify(g);
  tick(g);
  order(g,NaN,0);
  order(g,0,Infinity);
  assert.equal(buy(g,0),false);
  assert.equal(buy(g,specs.length),false);
  assert.equal(g.state,"ready");
  assert.equal(JSON.stringify(g),before);
}

// Prices, class identities, immediate deployment, side-specific spending, population limit.
assert.ok(light.speed>heavy.speed && light.speed>rockets.speed);
assert.ok(heavy.hp>light.hp && heavy.hp>rockets.hp);
assert.ok(rockets.range>light.range && rockets.range>heavy.range);
for(const side of [0,1]) {
  const g=fresh(), enemyBudget=g.gold[1-side];
  const initial=group(g,side).length;
  g.gold[side]=specs.reduce((a,s)=>a+s.price,0);
  specs.forEach((p,type)=>{
    const wallet=g.gold[side];
    assert.equal(buy(g,type,side),true);
    assert.equal(g.state,"playing");
    const u=g.units.at(-1);
    assert.equal(u.side,side);
    assert.equal(u.type,type);
    assert.equal(u.hp,p.hp);
    assert.equal(u.max,p.hp);
    assert.equal(g.gold[side],wallet-p.price);
    assert.equal(g.events.at(-1).kind,"buy");
    assert.equal(g.produced[side],type+1);
  });
  assert.equal(g.gold[side],0);
  assert.equal(g.gold[1-side],enemyBudget);
  assert.equal(group(g,side).length,initial+specs.length);
  g.gold[side]=cap*light.price;
  for(let i=group(g,side).length;i<cap;i++) assert.equal(buy(g,0,side),true);
  assert.equal(group(g,side).length,cap);
  const before=JSON.stringify(g);
  assert.equal(buy(g,0,side),false);
  assert.equal(JSON.stringify(g),before);
}

// Dragging into range must move each class without firing. Releasing at the same
// empty point must start automatic fire, even though the enemy was not tapped.
for(const type of [0,1,2]){
  const g=isolated(), shooter=at(g,0,type,200,238), enemy=at(g,1,1,200,173);
  shooter.cool=0;
  g.ai=point(enemy);
  const dest={x:225,y:211};
  send(g,dest,true);
  assert.equal(g.holding,true);
  until(g,()=>g.time>=.5);
  assert.ok(shooter.x>200 && shooter.y<238);
  assert.equal(g.shots.length,0);
  assert.equal(enemy.hp,enemy.max);
  assert.ok(!g.events.some(e=>e.kind==="fire" || e.kind==="order"));
  send(g,dest);
  assert.equal(g.target,null);
  assert.equal(g.holding,false);
  until(g,()=>g.shots.length>0,1);
  assert.equal(g.shots[0].target,enemy);
  assert.equal(g.shots[0].rocket,type===2);
  until(g,()=>enemy.hp<enemy.max,2);
}

// Tapping a specific opponent or HQ overrides a closer auto-target. A dead
// target must be released, not counted twice if two shells arrive in one tick.
{
  const g=isolated(), shooter=at(g,0,2,200,180);
  at(g,1,0,165,180);
  const enemy=at(g,1,1,247,157);
  shooter.cool=0;
  send(g,enemy);
  tick(g);
  assert.equal(g.target,enemy);
  assert.equal(g.shots[0].target,enemy);
  const shell=g.shots[0];
  enemy.hp=1;
  g.shots.push({...shell});
  until(g,()=>!g.units.includes(enemy));
  assert.equal(g.kills[0],1);
  assert.equal(g.target,null);
  send(g,g.bases[1]);
  assert.equal(g.target,g.bases[1]);
  until(g,()=>g.shots.some(s=>s.target===g.bases[1]));
  send(g,g.mines[1]);
  assert.equal(g.target,null);
  assert.deepEqual(g.goal,point(g.mines[1]));
  order(g,-100,-100);
  assert.ok(g.goal.x>0 && g.goal.y>0);
}

// Isolate impact geometry from projectile travel. Splash cannot hurt allies or
// distant enemies, and a conventional shell hits just its primary target.
for(const rocket of [false,true]){
  const g=isolated(), target=at(g,1,0,185,210), neighbor=at(g,1,0,215,210);
  const other=at(g,1,0,305,210), ally=at(g,0,0,185,240);
  g.shots.push({...point(target),target,side:0,rocket,power:rockets.damage});
  tick(g);
  assert.ok(target.hp<target.max);
  assert.equal(neighbor.hp<neighbor.max,rocket);
  assert.equal(ally.hp,ally.max);
  assert.equal(other.hp,other.max);
  assert.equal(g.events.at(-1).kind,"hit");
}

// A neutral mine pays neither side. Capture, contest, vacate, neutralize, capture
// for the other side. Check the actual payout rather than just the user-facing rate.
{
  const g=isolated(), [m]=g.mines, rates=[income(g,0),income(g,1)];
  assert.equal(m.owner,-1);
  const blue=at(g,0,0,m.x,m.y), red=at(g,1,0,m.x+150,m.y);
  g.ai=point(red);
  send(g,{x:m.x+6,y:m.y-6});
  assert.deepEqual(g.goal,point(m));
  until(g,()=>m.owner===0);
  assert.ok(income(g,0)>rates[0]);
  assert.equal(income(g,1),rates[1]);
  assert.equal(g.taken,1);
  const waitForPay=()=>{
    const next=g.nextPay, funds=[...g.gold], rates=[income(g,0),income(g,1)];
    until(g,()=>g.nextPay>next);
    assert.deepEqual(g.gold,funds.map((f,i)=>f+rates[i]));
    assert.equal(g.events.filter(e=>e.kind==="pay").at(-1).amount,rates[0]);
  };
  waitForPay();
  red.x=m.x+30;g.ai=point(red);
  tick(g);
  assert.equal(m.contested,true);
  const level=m.level;
  waitForPay();
  assert.equal(m.level,level);
  assert.equal(m.owner,0);
  blue.x=m.x+130;
  send(g,blue);
  until(g,()=>m.owner===-1);
  assert.equal(m.contested,false);
  assert.equal(income(g,0),rates[0]);
  assert.equal(income(g,1),rates[1]);
  until(g,()=>m.owner===1);
  assert.ok(income(g,1)>rates[1]);
  assert.equal(g.raid,1);
  waitForPay();
  assert.deepEqual(g.events.filter(e=>e.kind==="capture").map(e=>e.side),[0,1]);
}

// A lethal HQ hit on the final frame resolves before the time limit.
for(const result of ["lost","won","timeout"]){
  const g=isolated();
  send(g,g.mines[0]);
  g.time=limit-dt;
  g.nextPay=Infinity;
  if(result!=="timeout"){
    const target=g.bases[result==="lost"?0:1];
    g.shots.push({...point(target),target,side:1-target.side,rocket:false,power:target.hp+1});
  }
  tick(g);
  assert.equal(g.state,result);
  assert.ok(Math.abs(g.time-limit)<1e-6);
  frozen(g);
}

// A wipe grants one free light tank at home, never repeated during cooldown.
{
  const g=isolated();
  g.nextPay=Infinity;
  const gold=g.gold[0];
  send(g,g.bases[1]);
  until(g,()=>group(g,0).length===1);
  assert.equal(group(g,0)[0].type,0);
  assert.equal(g.target,null);
  assert.ok(g.goal.y>g.mines[0].y);
  assert.equal(g.gold[0],gold);
  const next=g.regroup;
  g.units.length=0;
  tick(g);
  assert.equal(group(g,0).length,0);
  until(g,()=>group(g,0).length>0,next+1);
  assert.ok(g.time>=next);
  assert.equal(g.events.filter(e=>e.kind==="backup").length,2);
}

// Repeat several purchase plans and move cadences. Outcomes are diagnostics,
// never fixed expectations about the number of seconds or victories.
const plans=[[0],[1],[2],[1,2,0],[0,1,0,2],[2,1,1]];
const routes={
  idle: g=>g.goal,
  defend: g=>g.goal,
  rush: g=>g.bases[1],
  left: g=>g.taken ? g.bases[1] : g.mines[0],
  right: g=>g.taken ? g.bases[1] : g.mines[1],
  leftRight: g=>g.taken>=2 ? g.bases[1] : g.mines[g.taken],
  rightLeft: g=>g.taken>=2 ? g.bases[1] : g.mines[1-g.taken],
  holdLeft: g=>g.time<25 ? g.mines[0] : g.bases[1],
  holdRight: g=>g.time<25 ? g.mines[1] : g.bases[1]
};
function simulate(route,plan,delay) {
  const g=fresh(), initial=[group(g,0).length,group(g,1).length];
  let backup=0, next=0;
  send(g,routes[route](g));
  for(let i=0;g.state==="playing";i++){
    assert.ok(i<=Math.ceil(limit/dt));
    if(g.time+1e-7>=next && route!=="idle"){
      buy(g,plan[g.produced[0]%plan.length]);
      send(g,routes[route](g));
      next+=delay;
    }
    tick(g);
    for(const e of g.events) if(e.kind==="backup")backup++;
    g.events.length=0;
    if(i%30===0 || g.state!=="playing"){
      for(const side of [0,1]){
        const n=group(g,side).length;
        assert.ok(n<=cap);
        assert.equal(n,initial[side]+g.produced[side]+(side?0:backup)-g.kills[1-side]);
        assert.ok(Number.isFinite(g.gold[side]) && g.gold[side]>=0);
      }
      for(const u of g.units) assert.ok(u.hp>0 && u.hp<=u.max && Number.isFinite(u.x+u.y));
      for(const m of g.mines) assert.ok(Math.abs(m.level)<=1 && [-1,0,1].includes(m.owner));
    }
  }
  assert.ok(["lost","won","timeout"].includes(g.state));
  if(g.state==="won") assert.equal(g.bases[1].hp,0);
  if(g.state==="lost") assert.equal(g.bases[0].hp,0);
  if(g.state==="timeout") assert.equal(g.time,limit);
  frozen(g);
  return g;
}
const stats=[];
let count=0;
for(const route of Object.keys(routes)){
  const results=[];
  const row={route,won:0,lost:0,timeout:0};
  for(const delay of route==="idle"?[1]:[1,2,3]){
    for(const plan of route==="idle"?[[]]:plans){
      const g=simulate(route,plan,delay);
      results.push(g);
      row[g.state]++;
      count++;
    }
  }
  row.meanSeconds=Math.round(results.reduce((s,g)=>s+g.time,0)/results.length);
  row.meanEnemyHP=Math.round(results.reduce((s,g)=>s+g.bases[1].hp,0)/results.length);
  stats.push(row);
}
console.table(stats);
console.log("Tank Rush passed.",count,"full games.");
