const assert=require('node:assert/strict'),fs=require('node:fs');
global.window={};
require('../plush.js');
require('../post-office.js');
const {PostOffice:O,Plush:P}=window;
const start=Date.parse('2026-12-23T08:00:00+09:00'),end=start+11*3600000;
const ledger={values:[22,25],days:[{20809:22},{20809:25}],level:0};
const before=O.balance(ledger,end-1),after=O.balance(ledger,end);
assert.equal(before.gross,49);
assert.equal(after.gross-before.gross,P.salary(20810)+after.bonus);
assert.equal(after.amount,after.gross-before.gross);
assert.equal(after.active,0);
assert.equal(after.tier,1);
assert.equal(O.balance(ledger,start+86400000).active,1);
assert.equal(O.balance({...ledger,level:1},end).cash,after.gross-25);
assert.equal(O.balance({...ledger,level:1},end).tier,1);
assert.equal(O.balance(ledger,end+23*3600000).gross,after.gross);
const core=new Function('const self={addEventListener(){}};'+fs.readFileSync('sw.js','utf8')+';return CORE')();
assert.equal(new Set(core).size,core.length);
for(const file of core)assert(fs.existsSync(file),file);
for(const r of O.rooms)assert(core.includes(r.src));
assert.equal(O.selectedRoom(1),1);
assert.equal(O.selectedRoom(1,{level:1,id:0}),0);
assert.equal(O.selectedRoom(2,{level:1,id:0}),2);
assert.equal(O.selectedRoom(1,{level:1,id:2}),1);
assert.equal(O.selectedRoom(2,{level:2,id:1}),1);
assert.equal(O.towns.length,32);
for(const [id] of O.towns.entries())assert(core.includes('bg/route/town'+id+'.webp'));
assert(core.includes('bg/route/sign.webp'));
assert(core.includes('bg/route/delivery.webp'));
assert(core.includes('bg/route/wet.webp')&&core.includes('bg/route/splash.webp'));
assert.equal(O.route(start+36000,0).idx,1);
const stories=new Set(),themes=new Set();
for(let d=0;d<55;d++){
  if(O.holiday(20810+d))continue;
  for(let i=0;i<33;i++){
    const at=sec=>O.route(start+d*86400000+i*36000+sec*1000,0);
    const a=at(1),b=at(11),c=at(33);
    assert(a.delivery&&b.delivery&&c.delivery);
    assert.equal(a.item,b.item);
    assert.equal(a.item,c.item);
    assert.notEqual(a.item,a.goal[0]);
    assert.equal(new Set([a.say,b.say,c.say]).size,3);
    stories.add(a.item);
    if(a.item===a.goal[1][0])themes.add(a.goal[0]);
  }
}
assert.equal(themes.size,7);
assert.equal(stories.size,19);
assert(!O.route(start+14400000,0).delivery);
const routes=new Set();
for(let d=0;d<371;d++){
  if(O.holiday(20810+d))continue;
  const houses=[];
  for(let i=0;i<33;i++){
    const time=start+d*86400000+i*36000;
    const sorting=O.route(time,0),moving=O.route(time+11000,0),arrived=O.route(time+21000,0);
    assert(sorting.departing&&!arrived.departing);
    assert.equal(moving.pose,'ride');
    assert.equal(sorting.town,arrived.town);
    assert.equal(moving.town,arrived.town);
    assert.notEqual(sorting.from,arrived.town);
    if(i)assert.equal(sorting.from,houses.at(-1));
    assert.equal(arrived.place,O.towns[arrived.town][0]);
    houses.push(arrived.town);
  }
  assert.equal(new Set(houses.slice(0,32)).size,32);
  assert.equal(houses[0],houses[32]);
  routes.add(houses.join(','));
}
assert.equal(routes.size,365);
for(const sheet of ['neighbors','mail'])assert(core.includes('bg/route/'+sheet+'.webp'));
const guests=new Set();
for(let i=0;i<32;i++)guests.add(O.route(start+i*36000,0).guest);
assert.equal(guests.size,32);
assert.deepEqual(O.tipSchedule(20811,0),[]);
for(let tier=0;tier<7;tier++){
  for(const d of [20812,20813,20814,20815]){
    const slots=O.tipSchedule(d,tier);
    assert(slots.length>=3&&slots.length<=6);
    for(const {at,value,idx} of slots){
      const r=O.route(at,tier);
      assert(r.customer&&r.live&&r.delivery);
      assert.equal(r.idx,idx);assert.equal(r.tip,value);
      assert.equal(r.delivered,idx+1);
      assert.equal(O.route(at-1,tier).delivered,idx);
    }
  }
}
const opening=Date.parse('2026-12-25T08:00:00+09:00');
const book={values:[0,0],days:[{},{}],level:0};
const initial=O.balance(book,opening);
let sum=0;
for(const {at,value} of O.tipSchedule(initial.day,initial.active)){
  assert.equal(O.balance(book,at-1).todayTips,sum);
  sum+=value;
  assert.equal(O.balance(book,at).todayTips,sum);
  assert.equal(O.balance(book,at).cash,initial.cash+sum);
}
const tomorrow=O.balance(book,opening+86400000);
assert.equal(tomorrow.todayTips,0);
assert.equal(tomorrow.tips,sum);
assert.equal(tomorrow.cash,initial.cash+sum+tomorrow.amount);
const scenes=new Set();
for(let tier=0;tier<7;tier++){
  assert(core.includes(O.ride(tier)));
  assert.equal(O.route(start-1,tier).live,false);
  assert.equal(O.route(start,tier).live,true);
  assert.equal(O.route(end,tier).done,true);
  assert.equal(O.route(end,tier).live,false);
  let prev=0,lastView;
  for(let n=0;n<39600;n++){
    const r=O.route(start+n*1000,tier);
    assert(r.live&&r.progress>=0&&r.progress<=1);
    assert(r.delivered>=prev&&r.delivered<=prev+1&&r.delivered<=r.count);
    const view=O.streetView(r,true);
    if(lastView){
      const delta=view.block-lastView.block+view.pan-lastView.pan;
      assert(delta>=-1e-9&&delta<.15,'street jumped at '+tier+' / '+n);
      assert.equal(view.left,view.block===lastView.block?lastView.left:lastView.right);
    }
    lastView=view;
    prev=r.delivered;
    scenes.add(r.pose);
    if(n>=14400&&n<16200)assert(r.title.includes('お昼休み'));
  }
  assert.equal(prev,O.route(end,tier).count);
}
for(const k of scenes){
  if(['ride','walk','leave'].includes(k))continue;
  assert(core.includes((k.startsWith('rare')?'bg/life/':'room-poses/')+k+'.webp'),k);
}
assert.equal(new Set(Array.from({length:49},(_,i)=>O.route(start+(i+12)*86400000,0).goal[0])).size,7);
const slots=new Map();
for(let day=20810;day<30810;day++)for(let i=0;i<6;i++){
  const key=day+'-'+i;
  slots.set(P.reward(key),key);
}
assert.deepEqual([...slots.keys()].sort((a,b)=>a-b),[1,3,5,10,30,100]);
(async()=>{
  const files=new Set();
  const bucket={
    list:async(path,{offset,limit})=>({data:[...files].filter(x=>x.startsWith(path+'/')).sort().slice(offset,offset+limit).map(x=>({name:x.split('/')[1]}))}),
    upload:async(path,data,{upsert})=>{
      assert(!upsert);
      if(files.has(path))return {error:{statusCode:409}};
      files.add(path);return {};
    }
  };
  const a=P.vault(bucket),b=P.vault(bucket);
  Date.now=()=>start;
  await assert.rejects(a.upgrade('A','B',1));
  const tag=await P.owner('A');
  for(const [n,key] of slots)files.add('room-coins-v1-'+tag+'/'+key+(n===1?'':'-'+n)+'.json');
  assert.equal((await a.status('A')).coins,149);
  await assert.rejects(a.upgrade('A','B',2));
  const both=await Promise.all([a.upgrade('A','B',1),b.upgrade('B','A',1)]);
  assert.deepEqual(both.sort(),[false,true]);
  assert.equal(O.balance(await b.ledger('B','A'),start).cash,126);
  assert.equal(await b.upgrade('B','A',1),false);
  assert.equal(await a.upgrade('A','B',2),true);
  await assert.rejects(a.upgrade('A','B',3));
  assert.equal(O.balance(await a.ledger('A','B'),start).cash,56);
  Date.now=()=>end+1000*86400000;
  for(let n=3;n<7;n++)assert(await b.upgrade('B','A',n));
  assert.equal((await a.ledger('A','B')).level,6);
  assert.equal(O.balance(await a.ledger('A','B'),Date.now()).next,undefined);
  console.log('7 shifts, '+scenes.size+' actions, 6 currencies, simultaneous renovations and salary verified');
})().catch(e=>{console.error(e);process.exitCode=1});
const leave=Date.parse('2026-12-29T00:00:00+09:00');
for(let i=0;i<6;i++){
  const morning=leave+(i*24+9)*3600000;
  const d=Math.floor((morning+32400000)/86400000);
  assert(O.holiday(d));
  assert(!O.route(morning,2).live);
  assert.deepEqual(O.tipSchedule(d,2),[]);
  const evening=O.balance(ledger,morning+36000000);
  assert.equal(evening.amount,P.salary(d));
  assert.equal(evening.todayTips,0);
  assert.equal(evening.bonus,0);
}
assert(O.route(leave-12*3600000,0).live);
assert(O.route(Date.parse('2027-01-04T08:00:00+09:00'),0).live);
