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
  assert.equal((await a.status('A')).coins,1);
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
  now=slots[1][1];
  await assert.rejects(broken.claim(slots[1][0],'A',away));
  assert.deepEqual(await a.pair('A','B'),[2,1]);
  for(let i=0;i<31;i++)for(const owner of [tag,tagB]){
    const n=String(i).padStart(2,'0');
    data.set('room-toys-v1-'+owner+'/'+n+'.json',new Blob([JSON.stringify(d+'-c-g'+n+owner)]));
  }
  for(let i=0;i<498;i++)data.set('room-coins-v1-'+tag+'/'+(20600+Math.floor(i/8))+'-'+i%8+'.json',new Blob(['1']));
  assert.deepEqual(await b.pair('B','A'),[1,500]);
  assert.equal(await a.claim(slots[1][0],'A',away),true);
  assert.deepEqual(await a.pair('A','B'),[501,1]);
  [0,10,30,50,100,200,500].forEach((n,i)=>{
    const {src,goal}=Plush.bank(n);
    assert(fs.existsSync(src));
    assert.equal(src,'bg/bank/'+i+'.webp');
    if(n)assert.equal(Plush.bank(n-1).goal,n);
    if(i===6)assert.equal(goal,undefined);
  });
  const fresh=Plush.vault(bucket);
  const inventory=async name=>(await fresh.list(name)).keys;
  const all=await inventory('A'),theirs=await inventory('B');
  assert(await fresh.owns(all[0],'A'));assert(!await fresh.owns(all[0],'B'));
  assert.equal(all.length,31);assert(!all.includes(old));
  assert.equal(theirs.length,31);assert(theirs.every(k=>k.endsWith(tagB)));
  assert.equal(new Set(theirs.map(Plush.image)).size,31);
  assert(all.every(k=>k.endsWith(tag)));
  const urls=new Set(all.map(Plush.image));
  assert.equal(urls.size,31);
  assert.equal(new Set(all.map(k=>Plush.traits(k).name)).size,31);
  for(const path of urls)assert(fs.existsSync(path),path);
  console.log('47 trips, 8 ripe fruits, 365 daily schedules, duplicate claim, lifetime totals, failed upload, 501 coins, seven stages, 31 unique assets per person, migration and ownership OK');
})().catch(e=>{console.error(e);process.exitCode=1});
