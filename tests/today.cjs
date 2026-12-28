// Run from the project root. No real profile, photo or network required.
const assert=require('node:assert/strict'),read=n=>require('fs').readFileSync(n,'utf8');
const room=read('room-life.js'),app=read('app.js');
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const profile={};
const today=new Function('env','day','esc','button','keyFor',
  slice(room,'  const img=', '  const pose=')+
  slice(room,'  function peers(', '  let refreshed=')+
  slice(room,'  const pairs=', '  function story()')+
  'const trip=()=>({day:day()});'+
  'return {pairs,daily,dashboardKey,recordChoice,pickAt,questionFor,firstHoliday,answers}')({profile:()=>profile},()=>date,String,(key,face)=>face,k=>'sl'+k+'_A');
let date=0;
assert.equal(today.pairs.length,31);
for(;date<today.pairs.length;date++){
  const [question,a,b,prompt]=today.pairs[date];
  for(const [label,value] of [a,b]){
    assert(label.split('|').every(line=>line.length<=9),label);
    assert(label&&value);
  }
  profile.slToday_A={day:date,pick:0}; // Old lunch answers cannot vote on a dilemma.
  profile.slDilemma_A={day:date,pick:1};
  const plain=today.daily().html;
  const before=today.dashboardKey({key:'sprout'});
  assert.notEqual(before,today.dashboardKey({key:'flower'}));
  assert(plain.includes(question.replace('|','<br>'))&&!plain.includes(prompt));
  assert.equal((plain.match(/<strong>/g)||[]).length,2);
  assert(!plain.includes('undefined'));
  profile.slChoiceV2_B={day:date,pick:0};
  assert(today.daily().html.includes("相手が選んだよ"));
  profile.slChoiceV2_B.pick=1;const hidden=today.daily().html;
  profile.slChoiceV2_B.pick=0;assert.equal(today.daily().html,hidden); // no early reveal
  profile.slChoiceV2_A={day:date,pick:1};
  assert(today.daily().both);
  assert.notEqual(before,today.dashboardKey({key:"sprout"}));
  assert(today.daily().html.includes('自分</b><span>'+b[1]));
  assert(today.daily().html.includes('相手</b><span>'+a[1]));
  assert(today.daily().html.includes(prompt));
  profile.slChoiceV2_B.pick=1;
  assert(today.daily().html.includes('ふたり</b><span>'+b[1]));
  profile.slChoiceV2_B.day--;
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
date=today.firstHoliday;
const old={day:date-1,pick:0};
const saved=today.recordChoice(old,date+1,1);
assert.equal(today.pickAt(saved,date-1),0);
assert.equal(today.pickAt(saved,date),undefined);
assert.equal(today.pickAt(saved,date+1),1);
assert.equal(today.pickAt(saved,date+365),undefined);
const latest=today.recordChoice(saved,date+366,0);
assert.equal(today.pickAt(latest,date+1),1);
assert.equal(today.pickAt(latest,date-1),undefined);
assert.equal(today.questionFor(date-1),today.pairs[(date-1)%31]);
assert.equal(new Set(Array.from({length:47},(_,i)=>today.questionFor(date+i)[0])).size,47);
