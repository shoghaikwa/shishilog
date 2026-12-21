// No login or network. Run from the repository root with Node 22+.
const assert=require('node:assert/strict'),fs=require('node:fs');
global.window={};
for(const file of ['plush','garden','journeys'])require('../'+file+'.js');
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
  const data=new Map(),bucket={
    list:async(dir,{offset,limit})=>({data:[...data.keys()].filter(k=>k.startsWith(dir+'/')).sort().slice(offset,offset+limit).map(k=>({name:k.split('/')[1]}))}),
    download:async k=>({data:data.get(k)}),
    upload:async(k,v,options)=>{
      assert.equal(options.upsert,false);
      if(data.has(k))return {error:{statusCode:409}};
      data.set(k,v);return {};
    }
  };
  const a=Plush.vault(bucket),b=Plush.vault(bucket);
  let d=20807;
  Date.now=()=>d*86400000;
  const tag=await Plush.owner('A'),old=d+'-0-i'+tag;
  data.set('room-plush-v1/'+old+'.png',new Blob(['legacy']));
  assert.equal((await a.status('A')).coins,0);
  assert.equal((await a.status('B')).coins,0);
  const tagB=await Plush.owner('B');
  const priorA=(d-1)+'-0-g00'+tag,priorB=d+'-0-g01'+tagB;
  [priorA,priorB].forEach((key,i)=>data.set('room-goods-v1/0'+i+'.json',new Blob([JSON.stringify(key)])));
  assert.deepEqual((await a.list('A')).keys,[]);
  assert.deepEqual((await b.list('B')).keys,[]);
  assert.equal(await b.owns(old,'B'),false);
  assert.equal(await a.owns(old,'A'),false);
  assert.equal(await b.owns(priorA,'B'),false);
  assert.equal(await b.owns(priorB,'B'),false);
  assert.equal(await b.owns(d+'-1-g13'+tagB,'B'),false);
  data.set('room-goods-v2-'+tag+'/00.json',new Blob([JSON.stringify(priorA.replace('-0-', '-c-'))]));
  data.set('room-coins-v1-'+tag+'/20700-0.json',new Blob(['1']));
  assert.equal((await a.status('A')).total,0);
  await assert.rejects(a.draw(d,'A'),/コイン/);
  function visits(day){
    const slots=[];
    for(let i=0;i<144;i++){
      const t=(day*144+i-54)*600000;
      const slot=Plush.offer(t,away);
      if(!slot)continue;
      assert(i>=36&&i<132&&!away(t/600000));
      assert.equal(Plush.offer(t+599999,away),slot);
      slots.push([slot,t]);
    }
    assert.equal(slots.length,24);
    const unique=[...new Map(slots)];
    assert.equal(unique.length,8);
    return unique;
  }
  for(let i=0;i<365;i++)visits(d+i);
  let now;
  Date.now=()=>now;
  const slots=visits(d);
  now=slots[0][1];
  await assert.rejects(a.claim(slots[1][0],'A',away));
  const claims=await Promise.all([a.claim(slots[0][0],'A',away),b.claim(slots[0][0],'A',away)]);
  assert.deepEqual(claims.sort(),[false,true]);
  assert.equal((await b.status('B')).coins,0);
  await b.claim(slots[0][0],'B',away);
  const broken=Plush.vault({...bucket,upload:async()=>({error:{statusCode:500}})});
  await assert.rejects(broken.draw(d,'A'),/保存/);
  assert.equal((await a.status('A')).coins,1);
  const batch=await Promise.all([a.draw(d,'A'),b.draw(d,'B')]);
  assert.equal(await a.owns(batch[1],'A'),false);
  assert.equal(await b.owns(batch[1],'B'),true);
  for(const name of ['A','B'])await assert.rejects(a.draw(d,name),/コイン/);
  for(let i=0;i<30;i++){
    const [slot,t]=visits(d+Math.floor((i+1)/8))[(i+1)%8];
    now=t;
    await Promise.all([a.claim(slot,'A',away),b.claim(slot,'B',away)]);
  }
  d+=4;now=d*86400000;
  assert.equal((await a.status('A')).coins,30);
  for(let i=0;i<29;i++)await Promise.all([a.draw(d,'A'),b.draw(d,'B')]);
  const results=await Promise.allSettled([a.draw(d,'A'),b.draw(d,'A')]);
  const won=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
  assert.equal(new Set(won).size,1);
  for(const r of results)if(r.status==='rejected')assert.match(r.reason.message,/31/);
  await assert.rejects(a.draw(d,'A'),/31/);
  assert.equal((await b.status('B')).coins,1);
  await b.draw(d,'B');
  await assert.rejects(b.draw(d,'B'),/31/);
  const fresh=Plush.vault(bucket);
  const inventory=async name=>(await fresh.list(name)).keys;
  const all=await inventory('A'),theirs=await inventory('B');
  assert.equal(all.length,31);assert(!all.includes(old));
  assert.equal(theirs.length,31);assert(theirs.every(k=>k.endsWith(tagB)));
  assert.equal(new Set(theirs.map(Plush.image)).size,31);
  assert(all.every(k=>k.endsWith(tag)));
  const urls=new Set(all.map(Plush.image));
  assert.equal(urls.size,31);
  assert.equal(new Set(all.map(k=>Plush.traits(k).name)).size,31);
  for(const path of urls)assert(fs.existsSync(path),path);
  console.log('47 trips, 8 ripe fruits, 365 daily schedules, duplicate claim, balance carryover, failed upload, legacy debit, concurrent draws, 31 unique assets per person, migration and ownership OK');
})().catch(e=>{console.error(e);process.exitCode=1});
