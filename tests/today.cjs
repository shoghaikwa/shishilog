// Run from the project root. No real profile, photo or network required.
const assert=require('node:assert/strict'),read=n=>require('fs').readFileSync(n,'utf8');
const room=read('room-life.js'),app=read('app.js');
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const profile={};
const today=new Function('env','day','esc','button','keyFor',
  slice(room,'  const names=', '  const pose=')+slice(room,'  const whispers=', '  const secrets=')+
  slice(room,'  function peers(', '  function availableGift(')+
  slice(room,'  const pairs=', '  let homeKey=')+
  'return {pairs,daily}')({profile:()=>profile},()=>date,String,(key,face)=>face,k=>'sl'+k+'_A');
let date=0;
assert.equal(today.pairs.length,31);
for(;date<today.pairs.length;date++){
  const [question,a,b,prompt]=today.pairs[date];
  for(const [art,label,value] of [a,b]){
    assert(require('fs').existsSync('bg/goods/'+art+'.webp'));
    assert(label&&value);
  }
  profile.slToday_A={day:date,pick:0}; // Old lunch answers cannot vote on a dilemma.
  const plain=today.daily().html;
  assert(plain.includes(question)&&!plain.includes(prompt));
  assert.equal((plain.match(/<strong>/g)||[]).length,2);
  assert(!plain.includes('undefined'));
  profile.slDilemma_B={day:date,pick:0};
  assert.equal(today.daily().html,plain); // no early reveal
  profile.slDilemma_A={day:date,pick:1};
  assert(today.daily().both);
  assert(today.daily().html.includes('自分は「'+b[2]+'」、相手は「'+a[2]+'」'));
  assert(today.daily().html.includes(prompt));
  profile.slDilemma_B.pick=1;
  assert(today.daily().html.includes('>ふたり<'));
  profile.slDilemma_B.day--;
  assert(!today.daily().both&&!today.daily().html.includes(prompt));
}
const forecast=new Function('Date',slice(app,'function stationForecast','function weatherPanel')+'return stationForecast');
for(const hour of [8,17,20,21]){
  const time=Array.from({length:48},(_,i)=>new Date(Date.UTC(2026,11,19,i)).toISOString().slice(0,16));
  const data={current:{time:time[hour],weather_code:63,temperature_2m:12},daily:{time:['2026-12-19']},
    hourly:{time,weather_code:time.map(()=>0),precipitation_probability:time.map(()=>0)}};
  const now=new Date(time[hour]+'Z');
  const run=forecast(class extends Date{static now(){return +now-9*3600000}});
  assert.equal(run(data,now).risk,hour>=17?2:0);
  data.current.weather_code=0;
  assert.equal(run(data,now).risk,0);
  data.hourly.precipitation_probability.fill(null);
  assert.equal(run(data,now).risk,null);
}
console.log('31 daily choices, shared reveal, date rollover and umbrella advice OK');
