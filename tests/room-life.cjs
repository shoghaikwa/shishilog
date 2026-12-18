const fs=require('fs'),assert=require('assert'),s=fs.readFileSync('app.js','utf8');
const part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const {planHome,roomSprite,visitors,loungeLines,ROOM_LINES}=new Function(part('const bedPoses=',"const rp=a=>")+part('const ROOM_LINES=',"// JST start hour")+part('const companionActions=','let visitor,companionHide')+part('const peekDuration','const peekSheet')+part('function deliverySlot','const home={key:')+'return {planHome,roomSprite,visitors,loungeLines,ROOM_LINES}')();
const core=new Function("const self={addEventListener(){}};"+fs.readFileSync('sw.js','utf8')+";return new Set(CORE)")();
const files=new Set();
// Run this test with Node from the repo root. Exercise the scheduling logic
// without a real login, user photos, timers or network access.
const createRoomLife=new Function('window',fs.readFileSync('room-life.js','utf8')+';return window.createRoomLife')({addEventListener(){}});
const stub={classList:{toggle(){}},addEventListener(){},setAttribute(){},after(){},append(){}};
global.window=stub;
global.document={...stub,body:stub,querySelector:()=>stub,createElement:()=>({...stub,dataset:{}})};
const away=new Function(part('function deliverySlot','function setDeliveryAway')+';return deliverySlot')();
const life=createRoomLife({away,weather:()=>({wind:31}),profile:()=>({}),name:()=>'demo'});
const seen=new Set();
for(const f of core)assert(fs.existsSync(f),f);
let n=0,naps=0,truncated=0;
for(let day=20803;day<20833;day++)for(let j=0;j<144;j++)for(const sky of ['clear','rain','solo']){
 const epoch=day*144+j-54,h=Math.floor(j/6),rest=h<8||h>=19;
 const [pet,guest]=planHome(epoch,h,sky);n++;
 if(day===20803)assert.deepStrictEqual(planHome(epoch,h,sky),[pet,guest]);
 life.enrich([pet,guest],epoch,h,sky);
 for(const track of sky==='solo'?[pet]:[pet,guest]){
   assert(track.at(-1).end>=600);let t=0;
   for(const step of track){
    assert(step.start===t&&step.end>t);t=step.end;
    const k=step.k;
    if(step.cameo!==undefined){
      assert(!step.moving&&!step.focused&&h>=5&&h<22&&!away(epoch),step.k);
      assert(core.has(life.rare(step.cameo)));
      seen.add(step.cameo);
    }
    if(track===pet){if(k==='away')continue;files.add(roomSprite(k,h)+'.webp');if(step.line==='auto')assert((rest&&loungeLines[k])||ROOM_LINES[k],k);continue}
    assert(visitors[sky].lines[k],k);
    const file=visitors[sky].folder+(rest&&k!=='bed'?'lounge/':'')+k+'.webp'; files.add(file);
    if(step.start>=600)continue;
    if(k==='nap'){naps++;assert(step.end-step.start>=149.99&&!step.moving&&!step.line&&step.end<=600)}
    if(step.focused&&step.end>600)truncated++;
   }
 }
}
for(const f of files)assert(fs.existsSync(f),f);
assert.equal(truncated,0);
assert.equal(seen.size,16);
console.log({n,naps,truncated,cameos:seen.size});

// The train stays on the rug through the last action. Only finished
// projects replace shelf items, including when resuming mid-session.
const stored=new Map();
global.localStorage={setItem:(key,value)=>stored.set(key,JSON.parse(value))};
const train=['train','tracks','loop','flag','walk'].map((k,i)=>({
  k,start:i*10,end:(i+1)*10,focused:i<4
}));
for(const t of [21,35,39.9]){
  life.remember(train,t,t*1000,'clear');
  assert(!stored.has('sl-craft'));
}
life.remember(train,40,40000,'clear');
assert.deepStrictEqual(stored.get('sl-craft'),{n:13,at:40000});
