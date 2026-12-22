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
  data.set('room-goods-v2-'+tag+'/00.json',new Blob([JSON.stringify(priorA.replace('-0-', '-c-'))]));
  data.set('room-coins-v1-'+tag+'/20700-0.json',new Blob(['1']));
  assert.equal((await a.status('A')).coins,1);
  const minutes=new Set();
  function visits(day){
    const slots=[];
    for(let i=0;i<1440;i++){
      const t=(day*1440+i-540)*60000;
      const slot=Plush.offer(t,away);
      if(!slot)continue;
      assert(!away(Math.floor(t/600000)));minutes.add(i);
      assert.equal(Plush.offer(t+59999,away),slot);
      slots.push([slot,t]);
    }
    assert.equal(slots.length,120);
    const unique=[...new Map(slots)];
    assert.equal(unique.length,6);
    return unique;
  }
  for(let i=0;i<1500;i++)visits(d+i);
  assert.equal(new Set([...minutes].map(m=>Math.floor(m/60))).size,24);
  assert(minutes.has(0)&&minutes.has(1439));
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
  now=slots[1][1];
  await assert.rejects(broken.claim(slots[1][0],'A',away));
  assert.deepEqual(await a.pair('A','B'),[4,3]);
  for(let i=0;i<31;i++)for(const owner of [tag,tagB]){
    const n=String(i).padStart(2,'0');
    data.set('room-toys-v1-'+owner+'/'+n+'.json',new Blob([JSON.stringify(d+'-c-g'+n+owner)]));
  }
  for(let i=0;i<498;i++)data.set('room-coins-v1-'+tag+'/'+(20600+Math.floor(i/8))+'-'+i%8+'.json',new Blob(['1']));
  assert.deepEqual(await b.pair('B','A'),[3,502]);
  assert.equal(await a.claim(slots[1][0],'A',away),true);
  assert.deepEqual(await a.pair('A','B'),[503,3]);
  assert.equal(Plush.reward(slots[0][0]),3);
  require('../den.js');
  const D=window.SecretDen,at=Date.parse('2026-12-22T19:00:00+09:00');
  assert.equal(Plush.payroll(at-1).total,0);
  let total=0;const histogram=[0,0,0,0,0,0];
  for(let i=0;i<10000;i++){
    const amount=Plush.salary(20809+i);
    assert(amount>=1&&amount<=5);histogram[amount]++;
    if(i<365){
      total+=amount;const t=at+i*86400000;
      assert.equal(Plush.payroll(t).total,total);
      assert.equal(Plush.payroll(t+86400000-1).total,total);
    }
  }
  assert(histogram[1]>5500&&histogram[5]>50&&histogram[5]<150);
  const paid=D.world(at,[12,15],away);
  assert.equal(paid.sum,27+Plush.salary(20809));
  assert.equal(paid.next.remaining,30-paid.sum);
  const early=D.world(at-1,[15,8],away);
  assert(D.stage(early,0,0).includes('z0 mine'));
  assert.equal(early.next.remaining,7);
  assert(!D.stage(D.world(at-1,[15,35],away),0,0).includes('z0 mine'));
  const cast=new Set();
  let quiet=0;
  for(let i=0;i<7*24*60;i++){
    const t=at+i*60000;
    const state=D.world(t,[10,1490],away);
    assert.equal(state.max,2);
    if(!state.action.cast.length&&!Plush.offer(t,away))quiet++;
    for(const k of state.action.cast){
      assert(!/^(girl|boy):/.test(k));
      if(k.startsWith('m'))assert(!Plush.offer(t,away));
      if(!cast.has(k))assert(fs.existsSync(D.actor(k)),D.actor(k));
      cast.add(k);
    }
  }
  assert(quiet>0&&cast.has('m3'));
  for(const [i,[threshold]] of D.levels.entries()){
    const state=D.world(at-1,[threshold,0],away);
    assert.equal(state.level,i);
    assert.equal(state.sum,threshold);
    const next=D.levels[i+1];
    if(next){
      assert.equal(state.next.title,next[1]);
      assert.equal(state.next.remaining,next[0]-threshold);
      assert(fs.existsSync(state.next.src));
    }else assert.equal(state.next,null);
    if(i)assert.equal(D.world(at-1,[0,threshold-1],away).level,i-1);
  }
  console.log('Trips, crops, 365 days of mole visits, three-coin claims, salary rollover, underground rooms OK',histogram,[...cast]);
})().catch(e=>{console.error(e);process.exitCode=1});
