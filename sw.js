/* keeps the app itself on the phone so it opens without signal; always tries the network first */
const C='shishi-app-20261228225334';
const lounge='alarm brush cake camera game guitar idle movie music noodles pancake photos read sketch star step0 step1 step2 stretch tea toast wash water wave yawn yoga'.split(' ').map(k=>'room-poses/lounge/'+k+'.webp');
const CORE=['post-office.js','bg/route/sign.webp','bg/route/cypress.webp','bg/route/delivery.webp','bg/route/neighbors.webp','bg/route/mail.webp','bg/route/wet.webp','bg/route/splash.webp',
  ...['ride','town','home','coin','off'].flatMap((k,i)=>Array.from({length:[5,32,6,6,9][i]},(_,n)=>'bg/route/'+k+n+'.webp')),
  ...'bento eat side bike map letter box carry stamp sort tea phone salute write stretch ribbon till'.split(' ').map(k=>'room-poses/'+k+'.webp'),
  'bg/room-guide.webp',...'idle tea read wave'.split(' ').map(k=>'room-poses/newyear/'+k+'.webp'),...'kadomatsu shime mochi fan sun moon mars mercury jupiter venus saturn'.split(' ').map(k=>'bg/decor/'+k+'.webp'),
  ...lounge,...Array.from({length:11},(_,i)=>'bg/home/snow'+i+'.webp'),...Array.from({length:7},(_,i)=>'bg/bank/'+i+'.webp'),'room-poses/wave.webp','bg/home/journeys.png','room-poses/bed-quilt.webp','plush.js','journeys.js',...Array.from({length:20},(_,i)=>'bg/play/'+i+'.webp'),'room-life.js','garden.js','bg/garden/seed.svg',
  ...['pose','plant','crop'].flatMap(k=>Array.from({length:k==='pose'?8:16},(_,i)=>'bg/garden/'+k+i+'.webp')),
  ...['prop','rare'].flatMap(k=>Array.from({length:k==='prop'?32:16},(_,i)=>'bg/life/'+k+i+'.webp')),
  ...'paper fold crane plane pot plant sprinkle bloom pencil rainbow duck crepe umbrella binoculars doze nap'.split(' ').map(k=>'room-poses/companion/'+k+'.webp'),
  ...'laptop typing meeting break guidebook route booking dslr clubs polish score lens burger doze nap'.split(' ').map(k=>'room-poses/sunny/'+k+'.webp'),
  ...'yarn knit bunny hug bowl mix cookies bite game win cat cocoa hair reach doze nap'.split(' ').map(k=>'room-poses/companion/lounge/'+k+'.webp'),
  ...'grind drip brew novel rice shape onigiri bite popcorn brush reach doze nap'.split(' ').map(k=>'room-poses/sunny/lounge/'+k+'.webp'),
  ...'album call camera dragon golf guitar icecream laugh letter parcel step0 step1 step2 sushi tea telescope udon walk wave yawn'.split(' ').map(k=>'room-poses/sunny/lounge/'+k+'.webp'),
  ...'album cake camera cheer flowers happy letter music nod parcel salmon step0 step1 step2 sushi tea thanks walk wave yawn'.split(' ').map(k=>'room-poses/companion/lounge/'+k+'.webp'),
...['clock','away','peek',...Array.from({length:9},(_,i)=>'step'+i)].map(id=>'bg/home/'+id+'.webp'),...Array.from({length:32},(_,i)=>'wardrobe/'+(i+1)+'.webp'),'./','index.html','app.css','app.js','wx/sunny.png','wx/partly.png','wx/cloudy.png','wx/rain.png','vendor/supabase.js','vendor/photo-exif.js','memory-map.js','prefectures.json','logo-w.png','mascot.webp','mascot-face.webp','stickers/pm-salute.webp','post-shishi.png','stamp.png','icon.png','icon-faint.png','fonts/zatsu-a.woff2','fonts/zatsu-b.woff2','bg/post-keepsakes.webp','bg/post-day.webp','bg/post-evening.webp','bg/post-night.webp','frame.webp','back.webp','new.png','cheki-back.webp','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('shishi-app-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
