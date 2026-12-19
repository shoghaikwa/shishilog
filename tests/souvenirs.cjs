// No login or network. Run from the repository root with Node 22+.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.window={};
for(const file of ['plush-model','item-model','plush','garden','journeys'])require('../'+file+'.js');
const {Plush,ShishiGarden,Journeys}=window;
const app=fs.readFileSync('app.js','utf8');
const away=new Function(app.slice(app.indexOf('function deliverySlot('),app.indexOf('function setDeliveryAway('))+'return deliverySlot')();
const visited=new Set();
for(let d=20807;d<20854;d++){
  const first=Array.from({length:18},(_,i)=>d*144+i).find(away);
  const arrival=(first+1)*600000;
  assert.equal(Journeys.state(d,arrival-1,away).day,d-1);
  const t=Journeys.state(d,arrival,away);
  assert.equal(t.day,d);assert(t.line&&t.spot&&t.souvenir&&t.item);
  assert(fs.existsSync(Journeys.print(t).match(/src="([^"]+)"/)[1]));
  visited.add(t.region);
}
assert.equal(visited.size,47);
for(let i=0;i<8;i++){
  const at=Date.parse('2026-12-20T08:10:00+09:00')+604800000*i;
  assert.equal(ShishiGarden.state(at-1).src,'bg/garden/plant7.webp');
  assert.equal(ShishiGarden.state(at).src,'bg/garden/plant'+(8+i)+'.webp');
  assert.equal(ShishiGarden.state(at).name,'ひみつの種');
}
(async()=>{
  const stored=new Set();
  const v=Plush.vault({list:async(_,o)=>({data:[...stored].filter(k=>k.includes(o.search)).map(name=>({name}))})});
  const a=await v.slots(20807,'A'),b=await v.slots(20807,'B');
  assert.equal(new Set([...a,...b]).size,4);
  assert(a.every(k=>Plush.traits(k).item));
  const old=a[0].replace('-i','-');
  assert(!Plush.traits(old).item);
  stored.add(old+'.png');
  assert.deepEqual(await v.slots(20807,'A'),[a[1]]);
  stored.add(a[1]+'.png');
  assert.equal((await v.slots(20807,'A')).length,0);
  assert.equal((await v.slots(20807,'B')).length,2);
  assert.equal((await v.slots(20808,'A')).length,2);
  const seeds=new Set();
  for(let day=20807;day<20807+36600;day++)for(const template of [...a,...b]){
    const key=day+template.slice(5);
    const {rand}=Plush.traits(key);
    seeds.add([rand(),rand(),rand(),rand()].join(','));
  }
  assert.equal(seeds.size,146400);
  console.log('47 trips, 8 ripe fruits, independent quota and 146400 distinct latent inputs OK');
})().catch(e=>{console.error(e);process.exitCode=1});
