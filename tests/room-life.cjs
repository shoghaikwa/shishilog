const fs=require('fs'),assert=require('assert'),s=fs.readFileSync('app.js','utf8');
const part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const {planHome,roomSprite,visitors,loungeLines,ROOM_LINES}=new Function(part('const bedPoses=',"const rp=a=>")+part('const ROOM_LINES=',"// JST start hour")+part('const companionActions=','let visitor,companionHide')+part('const peekDuration','const peekSheet')+part('function deliverySlot','const home={key:')+'return {planHome,roomSprite,visitors,loungeLines,ROOM_LINES}')();
const core=new Function("const self={addEventListener(){}};"+fs.readFileSync('sw.js','utf8')+";return new Set(CORE)")();
const files=new Set();
// Run this test with Node from the repo root. Exercise the scheduling logic
// without a real login, user photos, timers or network access.
const createRoomLife=new Function('window',fs.readFileSync('room-life.js','utf8')+';return window.createRoomLife')({addEventListener(){}});
const stub={querySelector(){return stub},classList:{toggle(){}},addEventListener(){},setAttribute(){},after(){},append(){}};
global.window=stub;
global.document={...stub,body:stub,querySelector:()=>stub,createElement:()=>({...stub,dataset:{}})};
const away=new Function(part('function deliverySlot','function setDeliveryAway')+';return deliverySlot')();
const life=createRoomLife({esc:String,away,weather:()=>({wind:31}),profile:()=>({}),name:()=>'demo'});
const {isSnow,recentRoomWeather}=new Function(part('const isSnow=', 'function applyRoomWeather(')+'return {isSnow,recentRoomWeather}')();
for(const code of [71,73,75,77,85,86])assert(isSnow(code));
for(const code of [0,3,51,57,63,67,80,82,95,null])assert(!isSnow(code));
for(let i=0;i<11;i++)assert(core.has('bg/home/snow'+i+'.webp'));
const visit=new Function(part('function deliverySlot(', 'function setDeliveryAway(')+'return rareVisit')();
const schedules=new Set();
for(let d=20803;d<21168;d++){
  const starts=[];
  let duration=0;
  for(let m=0;m<1440;m++){
    const t=(d*1440+m-540)*60000;
    if(visit(t)){
      assert(!away(Math.floor(t/600000)));
      if(!duration)starts.push(m);
      duration++;
    }else if(duration){assert.equal(duration,3);duration=0}
  }
  assert.equal(starts.length,3);
  assert(starts[0]>=360&&starts[0]<660&&starts[1]>=660&&starts[1]<1020&&starts[2]>=1020&&starts[2]<1380);
  schedules.add(starts.join(','));
}
assert(schedules.size>350);
assert(!fs.readFileSync('room-life.js','utf8').includes('🌈'));
assert(recentRoomWeather({code:71,reading:0},600000,1199999));
assert(!recentRoomWeather({code:71,reading:0},600000,1200000));
assert(!recentRoomWeather({code:71},0,1200000));
assert(recentRoomWeather({code:0},0,1200000));
const seen=new Set();
for(const f of core)assert(fs.existsSync(f),f);
let n=0,naps=0,truncated=0;
for(let day=20803;day<20833;day++)for(let j=0;j<144;j++)for(const sky of ['clear','rain','solo','snow']){
 const epoch=day*144+j-54,h=Math.floor(j/6),rest=h<8||h>=19;
 const [pet,guest]=planHome(epoch,h,sky);n++;
 if(day===20803)assert.deepStrictEqual(planHome(epoch,h,sky),[pet,guest]);
 life.enrich([pet,guest],epoch,h,sky);
 if(sky==='snow'){assert.equal(guest.length,0);assert(pet.every(s=>s.x>=44),JSON.stringify(pet.find(s=>s.x<44)))}
 for(const track of sky==='solo'||sky==='snow'?[pet]:[pet,guest]){
   assert(track.at(-1).end>=600);let t=0;
   for(const step of track){
    assert(step.start===t&&step.end>t);t=step.end;
    const k=step.k;
    if(track===pet)assert.equal(k==='away',h>=8&&h<19);
    if(step.cameo!==undefined){
      assert(!step.moving&&!step.focused&&h>=5&&h<22&&!away(epoch),step.k);
      assert(core.has(life.rare(step.cameo)));
      seen.add(step.cameo);
    }
    if(track===pet){if(k==='away')continue;files.add(roomSprite(k,h)+'.webp');if(step.line==='auto')assert((rest&&loungeLines[k])||ROOM_LINES[k],k);continue}
    assert(visitors[sky].lines[k],k);
    if(sky==='clear'){
      assert(!['blocks','build','wings','fly','train','tracks','loop','flag','plush','dragon','puzzle','fit','moon','finish','ball','shoot'].includes(k),k);
      if(step.cameo===13)assert.equal(life.rare(13),'room-poses/sunny/booking.webp');
    }
    const file=visitors[sky].folder+(rest&&k!=='bed'?'lounge/':'')+k+'.webp'; files.add(file);
    if(step.start>=600)continue;
    if(k==='nap'){naps++;assert(step.end-step.start>=149.99&&!step.moving&&!step.line&&step.end<=600)}
    if(step.focused&&step.end>600)truncated++;
   }
 }
}
for(const f of files)assert(fs.existsSync(f),f);
assert.equal(truncated,0);
// Four former on-duty cameos no longer run inside the empty room.
assert.deepEqual([...seen].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>4+i));
console.log({n,naps,truncated,cameos:seen.size});

// Check all weeks and boundaries, in JST regardless of the host timezone.
require('../garden.js');
const garden=window.ShishiGarden;
const crops=new Set();
for(let week=0;week<8;week++){
  const monday=Date.parse('2026-12-14T00:00:00+09:00')+week*7*86400000;
  const at=(minutes,saved)=>garden.state(monday+minutes*60000,saved);
  const g=at(0);
  crops.add(at(9730).name);
  assert.equal(g.weekday,0);assert.equal(g.src,g.seed);
  for(let d=0;d<7;d++){
    for(const [minute,waters] of [[489,0],[490,1],[1029,1],[1030,2]]){
      const current=at(d*1440+minute);
      assert.equal(current.waters,waters);assert.equal(current.weekday,d);
      if(current.stage<11){assert.equal(current.name,'ひみつの種');assert(!current.ripe);assert(!current.src.includes('crop'));assert(!current.upcoming)}
      assert(core.has(current.src));
    }
  }
  assert.equal(at(4810).stage,7);assert.equal(at(9130).stage,10);
  assert.equal(at(9130,g.monday).src,at(9730).src);
  assert(at(9730).src.includes('crop'));
  assert.equal(at(10080,g.monday).name,g.name);
}
assert.equal(crops.size,8);
console.log('8 crops, daily care, manual and automatic harvest OK');

const bodyAt=new Function(part('function shelfBody(', 'let roomDecorKey=')+'return shelfBody')();
const bodies=['sun','moon','mars','mercury','jupiter','venus','saturn'];
for(const [i,body] of bodies.entries()){
  const midnight=Date.parse('2026-12-20T00:00:00+09:00')+i*86400000;
  assert.equal(bodyAt(midnight-1),bodies[(i+6)%7]);
  assert.equal(bodyAt(midnight),body);
  assert.equal(bodyAt(midnight+7*86400000),body);
  assert(core.has('bg/decor/'+body+'.webp'));
}
for(const name of ['shime','mochi','fan','kadomatsu'])assert(core.has('bg/decor/'+name+'.webp'));
