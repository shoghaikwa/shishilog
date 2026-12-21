const assert=require('node:assert/strict'),fs=require('node:fs');
global.window={};
require('../plush.js');
require('../toybox.js');
const {ToyBox:T}=window;
const at=Date.parse('2026-12-21T08:00:00+09:00');
const assets=new Set(),actions=new Set();
for(let i=0;i<31;i++){
  const item={key:'20808-c-g'+String(i).padStart(2,'0')+'a'.repeat(24),at};
  assert(!T.current(item,at-1));
  assert(T.current(item,at+86399999));
  assert(!T.current(item,at+86400000));
  assert(!T.plan(item,at+26000,'clear',false));
  const variants=new Set();
  for(let k=0;k<500;k++){
    const placed=at+k*12345;
    variants.add(T.plan({...item,at:placed},placed+16000,'clear',false).variant);
  }
  assert.equal(variants.size,8);
  for(const h of [8,18,19,21,22,23,27,29,31]){
    const start=at+(h-8)*3600000;
    for(const sky of ['clear','rain','snow','cloud']){
      for(const t of [0,3,6,11,16,21,25]){
        const frame=T.plan(item,start+t*1000,sky,sky==='snow',start);
        if(h>=22&&h<29){assert(!frame);continue}
        const {actor,guest,phrase,effect}=frame;
        assert.equal(Number(actor.split('/').pop().split('.')[0])>=8,h>=19);
        assets.add(actor);
        if(guest)assets.add(guest);
        if(t===6){assert(phrase);actions.add(effect)}
        if(t===11){
          assert.equal(!!phrase,sky!=='cloud');
          if(sky==='cloud')assert(!guest);
          else assert(guest.includes({clear:'sunny',rain:'companion',snow:'snow'}[sky]));
        }
      }
    }
  }
}
assert(!T.current({key:'bad',at},at));
for(let i=0;i<20;i++)assets.add(T.art(i));
for(const file of assets)assert(fs.existsSync(file),file);
assert(actions.size>=14);
console.log('31 toys, 8 variations, shifts, guests, delayed start, expiry and '+assets.size+' assets OK');
