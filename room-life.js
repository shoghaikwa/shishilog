// Optional room layer. All schedules are reconstructed in JST; no background job.
window.createRoomLife=function(env){
  'use strict';
  const {sb,esc,away,thumb,openPhoto}=env;
  const $=s=>document.querySelector(s),room=$('#room'),dayMs=86400000;
  const day=()=>Math.floor((Date.now()+32400000)/dayMs);
  const date=d=>new Date(d*dayMs).toISOString().slice(0,10);
  const hh=()=>new Date(Date.now()+32400000).getUTCHours();
  const local=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('sl-'+key))??fallback}catch{return fallback}};
  function save(key,value){try{localStorage.setItem('sl-'+key,JSON.stringify(value));return true}catch{return false}}
  const names=['編みうさぎ','星のクッキー','ブロック飛行機','ひまわり','折り鶴','虹の絵','月のパズル','おにぎり','炙りサーモンマヨ','うどん','ホットココア','プリン','思い出配達便','機関車','チューリップ','贈り物'];
  const prop=n=>'bg/life/prop'+n+'.webp',rare=n=>'bg/life/rare'+n+'.webp';
  const icon=(n,cls='')=>'<img class="'+cls+'" alt="" src="'+prop(n)+'">';
  const img=path=>'<img alt="" src="'+esc(path)+'">';
  const pose=(who,k,h=hh())=>'room-poses/'+(who?who+'/':'')+((h<8||h>=19)&&k!=='bed'?'lounge/':'')+k+'.webp';
  // Stable IDs are shared across versions. Categories only affect the picker.
  const giftGroups=[
    ['ごはん',[8,9,7,16,17,18]],['おやつ',[11,1,20,21,22,23]],
    ['カフェ',[10,19,24,25,26,27]],['おもちゃ',[0,28,29,30,31,13]],
    ['飾り',[14,3,4,2,5,6]]
  ];
  const giftIds=giftGroups.flatMap(([,ids])=>ids);
  let giftGroup=0,viewingGift,openedGift=local('openedGift','');
  const isNewGift=g=>g&&g.id!==openedGift;
  // Transparent padding below each 268px sprite, measured at 45% opacity.
  const foot=[11,26,26,12,41,32,39,40,27,13,18,24,58,54,32,44,
              54,9,9,39,9,44,8,8,8,21,8,8,9,39,44,35];
  function place(slot,n){
    slot.style.setProperty('--foot',100*foot[n]/268+'%');
    slot.innerHTML=icon(n);
  }
  const whispers=['こっちの耳、よく聞こえるよ','星をひとつ、取っておいたよ','窓ぎわの席、空いてます','お水、当番ね','手紙じゃなくて、鶴だよ','雨上がりの色、覚えてる？','最後のピースはどこかな','中身は鮭かな？','マヨ、多めにしたよ','丸亀行きたい','ふーふーしてね','ひと口、どうぞ','お届けものです','機関車を走らせよう','お部屋が明るくなったね','開けてみる？'];
  for(const [name,line] of [
    ['オムライス','ケチャップで何を描こう？'],['バーガー','大きなお口で、せーの！'],
    ['エビフライ','一本ずつ、半分こしよっ'],['クロワッサン','焼きたてのいい匂い！'],
    ['いちごケーキ','いちご、最後に取っておいたよ'],['たい焼き','頭から？ しっぽから？'],
    ['抹茶アイス','溶けちゃう前にどうぞ'],['三色だんご','お花見に持っていこう'],
    ['いちごミルク','まぜるとピンクになるよ'],['カフェラテ','葉っぱ、上手に描けたかな'],
    ['クリームソーダ','さくらんぼ、あげるね'],['お茶','ちょっとひと休みしよっ'],
    ['くまさん','ぎゅっと抱っこしてね'],['ひよこ','ぴよぴよ、ついてくるよ'],
    ['お昼寝ねこ','しーっ、夢の中だよ'],['赤いミニカー','次のお出かけ、どこにする？']
  ]){names.push(name);whispers.push(line)}
  const secrets=['あと一面だけ…！','宛先、混ざってないよね？','えっ、口に何かついてる？','風に負けました…','昨日の子と、ぎゅーっ','あと１回…が重い！','すやぁ…','映画の前に食べちゃった','本日、局長ですっ','何皿あるでしょう','えっ、どこが端っこ？','似てる？','ボール見かけなかった？','ドラゴン行く？','もう３回もやったよ','まだ見ちゃだめ！'];
  const festivals={
    '01-01':['あけましておめでとう',4],'01-02':['初夢、覚えてる？',6],'02-13':['明日のために味見中',10],'02-14':['甘いものを半分こ',1],
    '03-14':['お返しはお花にしたよ',14],'04-01':['桜の下でお弁当',7],'05-05':['空まで飛ばそう',2],
    '07-06':['短冊に何書く？',4],'07-07':['ふたりの願いごと',1],'10-30':['仮装の準備中',15],'10-31':['お菓子をくれなきゃ…',11],
    '12-20':['飾りの設計図',5],'12-21':['ツリーのてっぺんに',1],'12-22':['飾りを折ってるよ',4],'12-23':['包むのは得意だよ',15],
    '12-24':['今夜はごちそう',11],'12-25':['メリークリスマス！',15],'12-26':['食べすぎたかも…',10],'12-31':['今年もありがとう',9]
  };
  const lunar=d=>((d-10962.4)%29.53059+29.53059)%29.53059;
  function occasion(d){
    const ds=date(d),md=ds.slice(5),p=env.profile(),since=p.shishiSince;
    const days=since&&Math.floor((Date.parse(ds)-Date.parse(since))/dayMs)+1;
    if(days>1&&since.slice(5)===md)return ['ふたりの記念日・'+(Number(ds.slice(0,4))-Number(since.slice(0,4)))+'周年',14];
    if([100,500,1000].includes(days)||days>0&&days%1000===0)return ['ふたりで '+days+' 日',15];
    if(Object.entries(p).some(([k,v])=>k.startsWith('slBirthday_')&&v===md))return ['お誕生日おめでとう！',15];
    const pool=env.photos(),first=pool.reduce((a,p)=>p.date&&p.date<a?p.date:a,ds);
    if(first<ds&&first.slice(5)===md)return ['一番古いチェキの記念日',12];
    const trip=pool.reduce((a,p)=>p.date&&p.date<a&&p.tags?.some(t=>/旅行|ふたり旅|温泉旅/.test(t))?p.date:a,ds);
    if(trip<ds&&trip.slice(5)===md)return ['初めての旅行タグの記念日',2];
    if(festivals[md])return festivals[md];
    if([100,200,500,1000].includes(pool.length)&&pool.some(p=>p.date===ds))return [pool.length+'枚の思い出',12];
    if(date(d+1).slice(5,7)!==ds.slice(5,7))return [Number(ds.slice(5,7))+'月の記念切手',monthStamp(d)];
    return null;
  }
  const monthStamp=d=>[4,1,14,7,2,5,3,8,13,11,10,15][Number(date(d).slice(5,7))-1];
  let weatherLog=local('sky',[]),lastSky='',weatherEvent=null;
  function observeSky(sky,wx){
    if(!wx||!sky)return;
    const time=Date.now(),prev=weatherLog.at(-1);
    if(prev&&prev.sky!==sky&&time-prev.at<3600000){
      if(prev.sky==='rain')weatherEvent={at:time,n:5,title:'雨がやんだね。虹を探そう'};
      if(sky==='rain')weatherEvent={at:time,n:10,title:'降ってきた。雨音、聞こえる？'};
    }
    if(!prev||prev.sky!==sky||time-prev.at>=900000){
      weatherLog=weatherLog.filter(s=>time-s.at<dayMs*3).slice(-110);
      weatherLog.push({at:time,sky});save('sky',weatherLog);
    }
    lastSky=sky;
  }
  function outside(){
    const wx=env.weather(),h=hh(),d=day(),town=env.towns();
    if(weatherEvent&&Date.now()-weatherEvent.at<1800000)return weatherEvent;
    if(lastSky==='snow')return {n:4,title:'雪だ！ 窓の外を見て'};
    if(wx?.wind>=28)return {n:2,title:'帽子が飛んでいきそう！'};
    if(town&&town[0].wet!==town[1].wet)return {n:5,title:(town[0].wet?'調布':'石神井')+'は雨かな？ そっちは？'};
    if(wx?.temp>=30)return {n:11,title:'ひんやりプリンで涼もう'};
    if(wx?.temp<=7)return {n:10,title:'冷えるね、温かいうちにどうぞ'};
    if(lastSky==='rain'&&weatherLog.some(s=>s.sky==='rain'&&Date.now()-s.at>dayMs))return {n:5,title:'この前も雨だったね'};
    if(h>=18&&Math.abs(lunar(d)-14.76)<.65)return {n:6,title:'今夜はまんまるお月さまの頃'};
    if(h>=19&&/^(08-1[1234]|12-1[2345])$/.test(date(d).slice(5)))return {n:6,title:'流れ星、見つかるかな'};
    if(h<10&&lastSky==='clear')return {n:3,title:'窓辺でひなたぼっこしよう'};
    return null;
  }
  // Sparse cameos replace an idle activity, never a conversation, delivery or sleep.
  function enrich(tracks,epoch,h,sky){
    const [lion,guest]=tracks,localTime=epoch+54,d=Math.floor(localTime/144),slot=localTime%144;
    if(h<5||h>=22||away(epoch))return;
    const work=h>=8&&h<19,seed=(Math.imul(epoch,2654435761)>>>0);
    function surprise(track,n){
      const choices=track.filter(s=>!s.focused&&!s.moving&&!s.line&&s.end-s.start>=3.5&&s.end<=600&&!['sleep','bed','yawn','idle'].includes(s.k));
      const chosen=choices[seed%choices.length];
      if(chosen){chosen.cameo=n;chosen.line=secrets[n]}
    }
    if(work&&guest.length&&seed%5===0)surprise(guest,(sky==='rain'?8:12)+(seed>>>8)%4);
    else if(seed%4===0)surprise(lion,(work?0:4)+(seed>>>12)%4);
    if(work&&env.weather()?.wind>=28&&slot%3===1)surprise(lion,3);
    if(work&&guest.length&&slot%6===2){
      const g=guest.find(s=>s.k==='golf'&&!s.focused);
      if(g){g.cameo=12;g.line=secrets[12]}
    }
    if(!work&&h<8&&d%8===1)surprise(lion,4);
    if(h===20&&slot%6===3)surprise(lion,7);
    if(h===21&&date(d).endsWith('12-26'))surprise(lion,6);
    const nap=guest.find(s=>s.k==='nap');
    if(nap){
      const hush=lion.find(s=>!s.moving&&s.start>nap.start&&s.end<nap.end);
      if(hush)hush.line='しーっ…寝てるよ';
    }
    const play=guest.find(s=>s.k==='game'&&!s.line);
    const hobby=local('hobby-'+sky,null);
    if(play)play.line=hobby?.k==='game'&&hobby.day===d-1?'昨日の続き、いくよ！':'ここ、覚えておこっ';
    const gift=availableGift();
    const pause=lion.find(s=>!s.moving&&!s.focused&&!s.line&&s.cameo===undefined&&s.end-s.start>=4&&s.end<600);
    if(pause&&gift&&slot%3===0){
      pause.k=giftPose(gift.n,!work);
      pause.line=whispers[gift.n];
    }else if(pause&&hobby&&hobby.day===d-1&&slot%6===2){
      pause.line=({knit:'昨日の毛糸、まだあるよ',game:'今日は勝てそう？',golf:'昨日のボール、見つけたよ',nap:'今日もここで寝る？',puzzle:'昨日のピース、ここにあるよ'})[hobby.k];
    }
  }
  function giftPose(n,home){
    return (home?{9:'noodles',10:'tea',11:'cake',1:'cake',14:'water',7:'toast'}:{9:'eat',10:'tea',11:'eat',1:'eat',14:'water',7:'bento',8:'eat'})[n]||'wave';
  }
  let observedStep;
  function remember(track,t,now,sky){
    const current=track.find(s=>s.end>t);
    if(current===observedStep)return;
    observedStep=current;
    if(['game','knit','golf','nap','puzzle'].includes(current?.k))save('hobby-'+sky,{day:day(),k:current.k});
  }
  const garden=()=>window.ShishiGarden.state(Date.now(),env.profile().slHarvest);
  let gardenKey='',stopReplay,stopRoom,shownCare=local('garden-show','');
  function endCare(){
    stopRoom?.();stopRoom=null;
    room.classList.remove('tending');
    $('#gardenLive')?.remove();
  }
  let lastCareMinute=-1;
  function care(now,away){
    const minute=Math.floor(now/60000);
    if(!away&&minute===lastCareMinute)return;
    const g=garden();
    const mode=g.stage===11?'pick':!g.weekday&&g.waters===1?'sow':'water';
    const slot=[g.monday,g.weekday,mode==='pick'?0:g.waters,mode].join('/');
    if(away||document.hidden){
      if(stopRoom)endCare();return;
    }
    if(slot===shownCare||g.minute<490||g.minute>=1140){lastCareMinute=minute;return}
    if(stopRoom||dialog.open||!env.canTend()||!env.motion())return;
    lastCareMinute=minute;shownCare=slot;
    const canvas=document.createElement('canvas');
    canvas.id='gardenLive';canvas.dataset.life='garden';
    canvas.setAttribute('aria-hidden','true');canvas.addEventListener('click',click);
    room.append(canvas);
    stopRoom=window.ShishiGarden.play(canvas,g,mode,endCare,()=>{
      save('garden-show',slot);room.classList.add('tending');
    });
  }
  const careLabel=mode=>({sow:'種まきと水やり',water:'水やり',pick:'収穫'})[mode];
  function replay(mode){
    const g=garden();
    paint('replay','しし丸の'+careLabel(mode),
      '<div class="garden-film"><canvas id="gardenMovie" aria-label="'+careLabel(mode)+'の様子"></canvas></div>'+
      '<h3>'+g.name+'のお世話</h3>'+button('garden','菜園に戻る','lf-soft'),'garden');
    stopReplay=window.ShishiGarden.play($('#gardenMovie'),g,mode,()=>{
      if(page!=='replay')return;
      $('#gardenMovie').parentElement.insertAdjacentHTML('afterend',button('watch-'+mode,'もう一度見る','lf-link'));
    });
  }
  function gardenPage(){
    const g=garden();
    gardenKey=g.key;
    const stamp=d=>date(d).slice(5).split('-').map(Number).join('/');
    const dates=stamp(g.monday)+' 〜 '+stamp(g.monday+6);
    const days=[...'月火水木金土日'].map((d,i)=>{
      if(i>g.weekday)return '<div class="future" aria-hidden="true"><span>'+d+'</span></div>';
      const art=i===g.weekday?g.src:window.ShishiGarden.state((g.monday+i)*dayMs+3*3600000,null).src;
      return '<div class="'+(i===g.weekday?'today':'')+'">'+img(art)+'<span>'+d+'</span></div>';
    }).join('');
    const playMode=g.stage===11?'pick':!g.weekday?'sow':'water';
    const watch=mode=>button('watch-'+mode,'▷　'+careLabel(mode)+'を見る','lf-soft');
    paint('garden','しし丸の菜園',
      '<div class="garden-card"><div class="garden-title"><small>'+dates+'　／　'+(g.weekday+1)+'日目</small><h3>'+g.name+'</h3></div>'+
      '<div class="garden-art">'+(g.stage>0&&g.stage<11?img(g.seed):'')+img(g.src)+'</div>'+
      '<strong>'+g.title+'</strong><p>'+g.line+'</p>'+
      '<div class="garden-week" aria-label="今日までの成長記録">'+days+'</div></div>'+
      '<div class="garden-info"><div><b>今日</b><span>'+g.care+'</span></div></div>'+
      (g.stage===10?button('harvest','ふたりの分を収穫する','lf-primary'):'')+
      (g.stage?watch(playMode):'')+
      (g.stage===10?tip('18:10にしし丸が代わりに収穫します。'):g.stage===11?tip('ふたりの棚に収穫かごを飾ったよ。'):''));
  }
  const draw=env.esc;
  const bar=document.createElement('nav'),dialog=document.createElement('dialog');
  bar.id='lifeBar';bar.setAttribute('aria-label','しし丸の部屋');
  dialog.id='lifePanel';dialog.setAttribute('aria-labelledby','lifeTitle');
  const button=(key,txt,cls='')=>'<button type="button" class="'+cls+'" data-life="'+key+'">'+txt+'</button>';
  const glyph=path=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const cam=glyph('M3 6h4l2-3h6l2 3h4v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0');
  const bow=glyph('M3 9h18v4H3z M5 13v8h14v-8 M12 9v12 M12 9C3 9 4 1 8 3Q11 4 12 9Q13 4 16 3C20 1 21 9 12 9');
  const pair=glyph('M3 20v-2a5 5 0 0 1 10 0v2 M11 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M15 4a3 3 0 1 1 0 6 M16 13q5 0 5 6v1');
  const bookIcon=glyph('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14');
  const guideButton=button('guide',bookIcon+'使い方','lf-guide-link');
  bar.innerHTML=button('home',icon(1)+'<span>今日の部屋</span> <b>›</b>','lf-news')+button('gifts',bow+'贈る')+button('party',pair+'集合')+button('snap',cam+'撮る')+guideButton;
  bar.classList.toggle('lf-new',!local('guide-v3',false));
  room.after(bar);document.body.append(dialog);
  const stand=document.createElement('button');
  stand.type='button';stand.id='lifeStand';stand.dataset.life='garden';room.append(stand);
  const giftStand=document.createElement('button');
  giftStand.type='button';giftStand.id='lifeGift';giftStand.dataset.life='unwrap';
  giftStand.hidden=true;room.append(giftStand);
  const mist=document.createElement('span');mist.id='lifeFog';room.append(mist);
  const skyArt=document.createElement('span');skyArt.id='lifeSky';room.append(skyArt);
  const slotArt=document.createElement('span');slotArt.id='lifeEffect';room.append(slotArt);
  let page='',notification='',generation=0,pending=false,lastTick=0,activeGift,delivery,party=null;
  const tip=t=>'<p class="lf-tip">'+t+'</p>';
  const tile=(key,n,a,b='')=>button(key,icon(n)+'<span>'+esc(a)+'<small>'+esc(b)+'</small></span><b>›</b>','lf-tile');
  function paint(key,title,body,parent='home'){
    stopReplay?.();stopReplay=null;
    generation++;page=key;dialog.classList.toggle('lf-reading',key==='guide');
    dialog.innerHTML='<div class="lf-top">'+(key==='home'?'<span></span>':button(parent,'‹','lf-back'))+'<h2 id="lifeTitle">'+title+'</h2>'+button('close','×','lf-x')+'</div><div class="lf-scroll">'+body+'<p id="lifeMsg" role="status"></p></div>';
    if(!dialog.open)dialog.showModal();
    document.documentElement.classList.add('lifeOpen');
    dialog.querySelector('.lf-x').setAttribute('aria-label','閉じる');
    dialog.querySelector('.lf-back')?.setAttribute('aria-label','戻る');
    dialog.scrollTop=0;
  }
  function notice(msg){if($('#lifeMsg'))$('#lifeMsg').textContent=msg}
  function keyFor(kind){return 'sl'+kind+'_'+encodeURIComponent(env.name())}
  function peers(kind){
    return Object.entries(env.profile()).filter(([k,v])=>k.startsWith('sl'+kind+'_')&&k!==keyFor(kind)&&v).map(([,v])=>v);
  }
  function availableGift(){
    return peers('Gift').filter(g=>giftIds.includes(g.n)&&g.day>=day()-6&&g.day<=day()&&g.id!==local('putAway','')).sort((a,b)=>b.day-a.day)[0];
  }
  let refreshed=Date.now(),inFlight;
  function refresh(){
    if(inFlight)return inFlight;
    refreshed=Date.now();
    inFlight=env.sync().then(()=>tick(true)).catch(()=>{}).finally(()=>inFlight=null);
    return inFlight;
  }
  async function write(kind,value){
    if(kind!=='Harvest'&&!env.name())throw Error('先にベルの設定で名前を決めてね');
    if(inFlight)await inFlight;
    try{await env.sync({[kind==='Harvest'?'slHarvest':keyFor(kind)]:value});refreshed=Date.now();tick(true)}
    catch{throw Error('保存できませんでした。電波の良い所でもう一度お試しください')}
  }
  function trips(d){
    return Array.from({length:48},(_,i)=>d*144+i).filter(away);
  }
  const questions=['このあと、何を食べたっけ？','この日いちばん笑ったのは？','この日の音、覚えてる？','また行くなら何しよう？','この一枚に題名をつけるなら？','この日の続きを撮るなら？','この日は何を話したっけ？'];
  let selection='',photo=null,mailEpoch=-1;
  function pickPhoto(){
    const d=day(),epoch=Math.floor(Date.now()/600000),last=[...trips(d-1),...trips(d)].filter(e=>e<epoch).at(-1);
    const ordinal=d*3+trips(d).filter(e=>e<epoch).length;
    const skip=new Set(local('skip',[])),pool=env.photos().filter(p=>p.date&&p.date<date(d)&&!skip.has(String(p.id)));
    pool.sort((a,b)=>String(a.id).localeCompare(String(b.id),'en'));
    const ann=pool.filter(p=>p.date.slice(5)===date(d).slice(5));
    const choices=ann.length?ann:pool;
    return {p:choices[ordinal%choices.length],last,ann:!!ann.length};
  }
  function updateMail(){
    mailEpoch=Math.floor(Date.now()/600000);
    const result=pickPhoto();
    photo=result.p;delivery=result;
    if(page==='memory'&&dialog.open&&selection!==String(photo?.id))memory();
  }
  function memory(){
    const p=photo;selection=String(p?.id);
    const revoke=env.profile()[keyFor('Ticket')]?button('revoke','置いた切符を取り下げる','lf-link'):'';
    const reset=local('skip',[]).length?button('resetSkip','非表示を解除','lf-link'):'';
    if(!p)return paint('memory','思い出配達便',tip('配達できる過去のチェキがまだないみたい。')+reset+revoke);
    const topic=(p.tags||[]).find(t=>t&&t.length<=14);
    const label=delivery.ann?'あの日の記念便':topic?'#'+topic+' 便':'思い出配達便';
    const question=questions[delivery.last%questions.length];
    paint('memory',esc(label),'<div class="lf-mail"><div>'+img(thumb(p))+'<small>'+esc(p.date)+'</small></div><strong>'+question+'</strong></div>'+
      button('album','このチェキを開く','lf-primary')+button('ticket','また行きたい切符を置く','lf-soft')+
      tip('ふたりが同じ一枚を選ぶとペア切符に。選び直すと前の希望は入れ替わります。')+revoke+button('skip','この端末の配達から外す','lf-link')+reset);
    const rev=generation;
    ticketHash(p).then(hash=>{
      if(generation!==rev)return;
      if(env.profile()[keyFor('Ticket')]===hash){
        const match=peers('Ticket').includes(hash);
        dialog.querySelector('[data-life=ticket]').textContent=match?'ペア切符ができたよ！':'切符を置きました';
        dialog.querySelector('[data-life=ticket]').disabled=true;
      }
    }).catch(()=>{});
  }
  async function ticketHash(p){
    const bytes=new TextEncoder().encode('shishi-trip/'+env.account()+'/'+p.id);
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  }
  async function matched(){
    const hash=env.profile()[keyFor('Ticket')];
    if(!hash||!peers('Ticket').includes(hash))return;
    const photos=env.photos();
    const index=(await Promise.all(photos.map(ticketHash))).indexOf(hash);
    return photos[index];
  }
  function gifts(){
    const out=env.profile()[keyFor('Gift')];
    const groups=giftGroups.map(([label],i)=>'<button type="button" data-life="category-'+i+'" aria-pressed="'+(i===giftGroup)+'">'+label+'</button>').join('');
    paint('gifts','小さな贈り物',tip('ひとつ選んで、相手の棚へ。')+
      '<div class="lf-categories" role="group" aria-label="贈り物の種類">'+groups+'</div>'+
      '<div class="lf-choices">'+giftGroups[giftGroup][1].map(n=>button('pick-'+n,icon(n)+'<span>'+(n===8?'炙り<wbr><span class="lf-salmon">サーモンマヨ</span>':names[n])+'</span>')).join('')+'</div>'+
      tip(out?'前に贈ったものは「'+esc(names[out.n]||'贈り物')+'」。':'贈り物は最長7日間、相手の棚に残ります。'));
  }
  function unwrap(){
    const g=availableGift();if(!g)return story();
    viewingGift=g.id;
    // Viewing a gift never updates the shared profile.
    if(isNewGift(g)){
      openedGift=g.id;save('openedGift',g.id);tick(true);
    }
    const lounge=hh()<8||hh()>=19;
    const who=[8,14,0,1].includes(g.n)?'companion':'sunny';
    const action=({8:'salmon',9:'udon',10:'tea',11:'icecream',14:'flowers',0:lounge?'hug':'happy',7:lounge?'onigiri':'sushi',1:lounge?'cookies':'cake'})[g.n];
    const actor=action&&(who==='sunny'&&lastSky==='clear'||who==='companion'&&lastSky==='rain')?pose(who,action):pose('',giftPose(g.n,lounge));
    paint('unwrap','棚の贈り物','<div class="lf-stage">'+img(actor)+icon(g.n)+'</div><h3>'+names[g.n]+'</h3>'+tip(whispers[g.n])+button('close','部屋に戻る','lf-primary')+button('awayGift','この端末で片づける','lf-link'));
  }
  // One answer per person, overwritten on their next play. No presence or read flag.
  const pairs=[
    ['今夜のごはん、どっちにする？',8,9],['ふたりで飼うなら？',30,29],
    ['喫茶店で頼むなら？',26,25],['休日の朝、食べたいのは？',7,19],
    ['一緒に遊ぶなら？',6,13],['お風呂あがりに食べたいのは？',22,11],
    ['部屋に飾るなら？',14,3],['次のランチ、どっちの気分？',16,17],
    ['お散歩のおともは？',21,23],['一緒に作ってみたいのは？',4,2],
    ['寝る前に飲むなら？',10,27],['おそろいにするなら？',0,28],
    ['お弁当の主役は？',18,7],['ひと口もらうなら？',20,11],
    ['次のデート、乗りたいのは？',31,13,'ドライブ','汽車の旅'],
    ['しし丸に差し入れるなら？',24,1],['お昼に並んでも食べたいのは？',9,17],
    ['一緒に写真を撮るなら？',5,3,'雨上がりの虹','ひまわり畑'],
    ['今からひと休みするなら？',30,25,'お昼寝','カフェ'],
    ['お祭りで買うなら？',21,26],['今夜、一緒に眺めるなら？',6,1,'お月さま','星空'],
    ['おやつを半分こするなら？',22,20],['朝の一杯は？',24,27],
    ['次のお出かけは？',7,8,'ピクニック','お寿司屋さん'],
    ['しし丸と競争するなら？',2,31,'飛行機飛ばし','ミニカーレース'],
    ['夕方、寄り道するなら？',14,19,'お花屋さん','パン屋さん'],
    ['雨の日、家で何する？',6,16,'パズル','一緒に料理'],
    ['今日は何で乾杯する？',26,24],['作ってもらえたらうれしいのは？',11,9],
    ['しし丸に似合うのは？',3,1,'ひまわり帽子','星のバッジ'],
    ['夜ふかしのおともは？',10,22]
  ];
  function answers(){
    const d=day(),valid=v=>v?.day===d&&(v.pick===0||v.pick===1);
    const mine=env.profile()[keyFor('Today')],picked=valid(mine);
    const other=picked&&peers('Today').find(valid);
    return {d,mine,picked,other,both:!!other};
  }
  function daily(){
    const {d,mine,other,picked,both}=answers();
    const [question,a,b,left=names[a],right=names[b]]=pairs[d%pairs.length];
    const cards=[left,right].map((label,i)=>{
      const tag=!picked?'':mine.pick===i?both&&other.pick===i?'ふたり':'自分':both&&other.pick===i?'相手':'';
      const face=icon(i?b:a)+'<strong>'+label+'</strong>';
      return picked?'<div class="answer '+(tag?'chosen':'')+'">'+face+'<small>'+tag+'</small></div>':
        button('vote-'+d+'-'+i,face,'answer');
    }).join('');
    const same=both&&mine.pick===other.pick;
    const replies=same?['おそろいだ！ どうしてそっちにしたの？','息ぴったり！ しし丸もまぜて〜','ふたりとも、迷わず決めたのかな？']:
      ['答えが分かれたね。選んだ理由、聞いてみたいな','今度はお互いの好きなほうも試してみる？','どっちもいいね。しし丸は迷っちゃうな'];
    const hint=both?replies[d%replies.length]:picked?'ふたりが選ぶと、ここで答え合わせ。':'ひとつ選んでね。ふたりが選ぶと答えを公開。';
    return {d,both,html:'<small>今日の二択</small><h3>'+question+'</h3><div class="answers">'+cards+'</div><p>'+
      (both?img('mascot-face.webp'):'')+hint+'</p>'};
  }
  let homeKey='';
  function dashboardKey(g){
    const {d,picked,mine,other}=answers();
    return [g.key,activeGift?.id,photo?.id,d,picked?mine.pick:'',other?.pick,env.profile()[keyFor('Ticket')],...peers('Ticket')].join('|');
  }
  function story(){
    const g=garden(),ev=occasion(day()),today=daily();
    if(today.both&&local('result-day',null)!==today.d)save('result-day',today.d);
    gardenKey=g.key;homeKey=dashboardKey(g);
    const card=(key,art,title,caption)=>button(key,art+'<span>'+title+'<small>'+esc(caption)+'</small></span>','lf-place');
    const gift=activeGift?card('unwrap',icon(activeGift.n),isNewGift(activeGift)?'新しい贈り物':'届いた贈り物',names[activeGift.n]):
      card('gifts',icon(15),'贈り物','相手の棚へ贈る');
    paint('home','今日の部屋',
      '<section class="lf-daily" aria-live="polite">'+today.html+'</section>'+
      '<div class="lf-places">'+card('garden',img(g.src),'菜園・'+(g.weekday+1)+'日目',g.stage===11?g.name:g.title)+gift+
      card('memory',icon(12),'思い出配達便',photo?photo.date.replaceAll('-','.'):'昔のチェキ')+
      card('book',icon(6),'観察アルバム','この端末だけ')+'</div>'+
      '<div id="lf-ticket"></div>'+
      (ev?tile('event',ev[1],ev[0],'今日の記念切手'):'')+
      '<div class="lf-actions">'+button('gifts',bow+'贈る')+button('party',pair+'集合')+button('snap',cam+'撮る')+'</div>'+
      '<div class="lf-tools">'+button('outside','窓の外')+button('settings','お祝い設定')+button('guide','使い方')+'</div>');
    const rev=generation;
    matched().then(p=>{if(p&&rev===generation)$('#lf-ticket').innerHTML=tile('pairTicket',13,'ふたりのペア切符',p.date+' の一枚')}).catch(()=>{});
  }
  // The tour only uses bundled art. No presence, personal photos or gift writes.
  const guidePages=[
    ['day',['companion/flowers','wave','sunny/camera'],'しし丸の部屋へようこそ',
      ['晴れの日と雨の日で、来る子が変わるよ。','ときどき窓から顔を出す子もいるよ。'],
      ['朝8時から夜7時までは郵便屋さん。','お仕事が終わったら、部屋着でのんびり。'],'','部屋の暮らし'],
    ['day',['companion/flowers','wave','sunny/laugh'],'今日の二択、どっちにする？',
      ['「今日の部屋」を開いて、','好きなほうをひとつ選んでね。'],
      ['ふたりが選ぶと、その場で答え合わせ。','別々の時間に遊んでも大丈夫。','お題は毎日、夜の０時に変わるよ。'],'','今日の部屋'],
    ['evening',['companion/salmon','ribbon'],'小さな贈り物を届けよう',
      ['「贈る」で、好きなものを選んでね。','「この贈り物を届ける」で相手の棚へ。'],
      ['贈り物は相手の棚の右側に最長7日間。','既読はつかないし、お返しもいらないよ。'],bow,'贈る'],
    ['night',['companion/lounge/tea','lounge/movie','sunny/lounge/icecream'],'ふたりで集まると、3人に',
      ['ふたりとも「集合」を開いて、','それぞれ「参加する」を押してね。'],
      ['待ち合わせは3分間。そろったら、','映画やゲームなど6つの遊びを楽しめるよ。'],pair,'集合'],
    ['day',['sunny/camera','wave'],'今の部屋をミニチェキに',
      ['お気に入りの瞬間に「撮る」を押して、','「この端末に残す」を選んでね。'],
      ['見返すときは、「今日の部屋」へ。','ふたりのアルバムには自動で載らないよ。'],cam,'撮る'],
    ['evening',['letter','companion/album'],'もう一度、行きたいね',
      ['しし丸が配達から戻ると、','「思い出配達便」に昔のチェキが届くよ。'],
      ['ふたりが同じ一枚に','「また行きたい切符」を置くと、','ペア切符ができるよ。'],'','思い出配達便'],
    ['day',['garden/pose0'],'今週は、ひみつの種',
      ['月曜にしし丸が種をまいて、','毎日、朝と夕方にお水をあげるよ。'],
      ['棚の左の鉢をタップすると、','今日までの成長を見返せるよ。','お世話の様子も再生してみてね。'],'','しし丸の菜園'],
    ['evening',['companion/cheer','garden/pose7','sunny/laugh'],'収穫までのお楽しみ',
      ['日曜の朝8時10分から、菜園で','「ふたりの分を収穫する」を押せるよ。'],
      ['どちらが摘んでも、かごはふたりの棚へ。','忙しい日は、夕方6時10分に','しし丸が代わりに収穫するよ。'],'','しし丸の菜園']
  ];
  let guideIndex=0,touch;
  function guide(index){
    const total=guidePages.length;
    if(!guidePages[index])return;
    guideIndex=index;
    bar.classList.remove('lf-new');save('guide-v3',true);
    const [light,actors,title,main,note,symbol,label]=guidePages[index];
    const lines=rows=>rows.map(line=>'<span>'+line+'</span>').join('');
    const dots=guidePages.map((g,i)=>'<button type="button" data-life="step-'+i+'" aria-label="'+(i+1)+'、'+g[2]+'" aria-current="'+(index===i)+'"></button>').join('');
    paint('guide','しし丸の部屋の使い方',
      '<section class="lf-page"><div class="lf-scene" style="background-image:url(bg/post-'+light+'.webp)">'+
      actors.map(k=>img((k.startsWith('garden/')?'bg/':'room-poses/')+k+'.webp')).join('')+'</div>'+
      '<div class="lf-copy"><div class="lf-chapter">'+symbol+label+'</div>'+
      '<h3>'+title+'</h3><p>'+lines(main)+'</p><p>'+lines(note)+'</p></div></section>'+
      '<div class="lf-dots" role="group" aria-label="ページを選ぶ">'+dots+'</div>'+
      button(index===total-1?'garden':'step-'+(index+1),index===total-1?'菜園を見に行く':'次へ　›','lf-primary'),
      index?'step-'+(index-1):'home');
    const heading=$('#lifeTitle');
    heading.tabIndex=-1;heading.setAttribute('aria-label',heading.textContent+'、'+(index+1)+'ページ目、'+title);
    heading.focus({preventScroll:true});
    if(index)dialog.querySelector('.lf-back').setAttribute('aria-label','前のページ');
  }
  dialog.addEventListener('touchstart',e=>{
    touch=page==='guide'&&e.touches.length===1&&e.target.closest('.lf-page')?e.touches[0]:null;
  },{passive:true});
  dialog.addEventListener('touchend',e=>{
    if(page!=='guide'||!touch)return;
    const end=e.changedTouches[0],dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))guide(guideIndex+(dx<0?1:-1));
  },{passive:true});
  function settings(){
    const birth=env.profile()[keyFor('Birthday')]||'';
    const select=(id,count,value,label)=>'<select aria-label="'+label+'" id="lf-'+id+'"><option value="">'+label+'</option>'+Array.from({length:count},(_,i)=>{
      const v=String(i+1).padStart(2,'0');return '<option value="'+v+'" '+(value===v?'selected':'')+'>'+(i+1)+label+'</option>';
    }).join('')+'</select>';
    paint('settings','お祝いと使い方',tip('左の鉢は週替わりの菜園。何が育つかは収穫までのお楽しみ。配達から戻ったら、前のチェキを見にきてね。')+
      tip('ふたりで「集合」に参加すると3人だけの時間に。ふだんの利用状況や既読は伝わりません。')+
      '<div>自分の誕生日（月日だけを共有）<div>'+select('month',12,birth.slice(0,2),'月')+select('day',31,birth.slice(3),'日')+'</div></div>'+
      button('birthday','誕生日を登録','lf-primary')+(birth?button('forget','登録を解除','lf-link'):'')+tip('ふたりの記念日はベルの「ふたりの記録」から。写真の場所や誕生日を自動で推測することはありません。'));
  }
  // A rendezvous exists only while both people explicitly keep this screen open.
  // No database rows, presence tracking, names, or photos on the broadcast channel.
  const gatherings=[
    ['一緒にごはん','salmon','udon','tea','今日は好きなものを並べよう'],
    ['おうち映画館','tea','icecream','movie','上映まであと少し！'],
    ['記念撮影','camera','wave','wave','せーの、はいチーズ！'],
    ['おやつ会','cake','icecream','cake','一口ずつ交換しよっ'],
    ['のんびり休憩','album','album','read','同じページで笑っちゃった'],
    ['ゲーム大会','cheer','laugh','game','次はふたりの番！']
  ];
  let meetIndex=0;
  const trio=()=>{
    const [,girl,boy,lion]=gatherings[meetIndex],h=hh(),home=h<8||h>=19;
    return [pose('companion',home&&meetIndex===5?'game':girl),pose('',home?lion:meetIndex===0?'eat':meetIndex===3?'tea':'wave'),pose('sunny',home&&meetIndex===5?'game':boy)];
  };
  const period=()=>room.classList.contains('night')?'night':room.classList.contains('evening')?'evening':'day';
  function group(){
    const g=gatherings[meetIndex];
    paint('party',g[0],'<div class="lf-trio" style="background-image:url(bg/post-'+period()+'.webp)">'+trio().map(img).join('')+'</div>'+
      '<h3>'+g[4]+'</h3>'+button('groupSnap',cam+' 3人を撮る','lf-primary')+button('nextGroup','次の遊びへ','lf-soft')+button('leave','集合を終える','lf-link'));
  }
  function leave(){
    const live=party;party=null;
    if(!live)return;
    clearInterval(live.timer);
    if(live.channel)sb.removeChannel(live.channel).catch(()=>{});
  }
  function partyMenu(msg=''){
    leave();
    paint('invite','3人で集合', '<div class="lf-lineup">'+[pose('companion','wave'),pose('','wave'),pose('sunny','wave')].map(img).join('')+'</div>'+
       tip('ふたりでそれぞれ「参加する」を押すと、3人が集まります。相手に参加が伝わるのは、お互いにこの画面を開いている間だけ。')+
       button('join','参加する','lf-primary')+tip('待ち時間は3分。閉じるか、アプリを離れると終了します。'));
    if(msg)notice(msg);
  }
  async function digest(text){
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
  }
  async function join(){
    if(!env.account()||!env.name())throw Error('接続と名前の設定を確認してください');
    const live=party={begin:Date.now(),seen:0};
    paint('party','集合の待ち合わせ',icon(13,'lf-big')+tip('もうひとりが参加すると始まるよ。')+button('leave','待ち合わせをやめる','lf-soft'));
    const token=await digest('room-meeting/'+env.account()),who=await digest(token+env.name());
    if(party!==live||!dialog.open)return;
    const ch=live.channel=sb.channel('room-'+token,{config:{broadcast:{self:false}}});
    const send=(type,index)=>ch.send({type:'broadcast',event:'meet',payload:{type,who,index}}).catch(()=>{});
    live.next=()=>{meetIndex=(meetIndex+1)%gatherings.length;group();send('play',meetIndex)};
    ch.on('broadcast',{event:'meet'},({payload:p})=>{
      if(party!==live||!dialog.open||document.hidden||!p||p.who===who||!['here','ok','play'].includes(p.type))return;
      const first=!live.seen;live.seen=Date.now();
      if(first)meetIndex=day()%gatherings.length;
      if(p.type==='play'&&Number.isInteger(p.index)&&gatherings[p.index])meetIndex=p.index;
      if(first||p.type==='play')group();
      if(p.type==='here')send('ok');
    }).subscribe(status=>{
      if(party!==live)return;
      if(status==='SUBSCRIBED'){live.ready=true;send('here')}
      if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status))partyMenu('接続できませんでした。もう一度試してね');
    });
    live.timer=setInterval(()=>{
      if(party!==live)return clearInterval(live.timer);
      if(!dialog.open||document.hidden)return leave();
      if(live.seen?Date.now()-live.seen>12000:Date.now()-live.begin>180000)return partyMenu('待ち合わせを終了しました');
      if(live.ready)send('here');
    },3000);
  }
  // Recompose public room layers only. Private album thumbnails never enter the canvas.
  const loadImage=src=>{const i=new Image();i.src=src;return i.decode().then(()=>i)};
  let shot=null;
  async function snap(together){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=1200;canvas.height=700;
    const r=room.getBoundingClientRect(),h=hh(),night=period(),sleep=room.classList.contains('sleeping')&&!together;
    const layers=[];
    function layer(src,x,y,w,h,flip=false){layers.push({source:typeof src==='string'?loadImage(src):src,x,y,w,h,flip})}
    function copy(el,src,flip=false){
      if(!el||!el.getClientRects().length||!src)return;
      const b=el.getBoundingClientRect();
      layer(src,1120*(b.left-r.left)/r.width,482*(b.top-r.top)/r.height,1120*b.width/r.width,482*b.height/r.height,flip);
    }
    layer('bg/post-'+night+'.webp',0,0,1120,482);
    for(const c of room.querySelectorAll('.roomWin canvas:not([hidden])')){
      const clone=document.createElement('canvas');clone.width=c.width;clone.height=c.height;
      clone.getContext('2d').drawImage(c,0,0);copy(c,clone);
    }
    if(together)trio().forEach((src,i)=>layer(src,80+i*334,156,300,300));
    else{
      const live=room.classList.contains('tending');
      for(const slot of live?[giftStand]:[stand,giftStand]){
        const art=slot.querySelector('img');
        if(art)copy(art,art.src);
      }
      copy($('#awaySign'),'bg/home/away.webp');
      copy($('#roomCompanion img'),$('#roomCompanion img').src);
      if(live){
        const a=$('#gardenLive'),b=a.cloneNode();b.getContext('2d').drawImage(a,0,0);copy(a,b);
      }else copy($('#roomPetImg img'),$('#roomPetImg img').src,$('#roomPet').classList.contains('flip'));
    }
    const caption=together?gatherings[meetIndex][0]:room.classList.contains('away')?'配達に行ってきます':sleep?'おやすみなさい':'しし丸の部屋';
    const time=new Date(Date.now()+32400000).toISOString().slice(0,16).replace('T','  ').replaceAll('-','.');
    const items=await Promise.all(layers.map(l=>l.source));
    ctx.fillStyle='#fffdf5';ctx.fillRect(0,0,1200,700);ctx.save();ctx.translate(40,40);
    ctx.beginPath();ctx.rect(0,0,1120,482);ctx.clip();
    layers.forEach(({x,y,w,h,flip},i)=>{
      ctx.save();
      if(i===1&&!together&&!room.classList.contains('away')){ctx.fillStyle='#95522b';ctx.fillRect(450,246,220,12)}
      if(flip){ctx.translate(x+w,y);ctx.scale(-1,1);x=y=0}
      if(i){ctx.shadowColor='#36180755';ctx.shadowBlur=7;ctx.shadowOffsetY=5}
      ctx.drawImage(items[i],x,y,w,h);ctx.restore();
    });
    if(sleep){ctx.fillStyle='#0a183c70';ctx.fillRect(0,0,1120,482)}
    ctx.restore();ctx.fillStyle='#3d3129';ctx.font='bold 46px sans-serif';ctx.fillText(caption,55,624);
    ctx.fillStyle='#806c57';ctx.font='30px monospace';ctx.textAlign='right';ctx.fillText(time,1144,622);
    return canvas.toDataURL('image/jpeg',.9);
  }
  function storeShot(mode,id,value){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('shishi-observation',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('cards');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('cards',mode==='list'?'readonly':'readwrite'),cards=tx.objectStore('cards');
        const op=mode==='list'?cards.getAll():mode==='put'?cards.put(value,id):cards.delete(id);
        tx.oncomplete=()=>{db.close();resolve(op.result)};
        tx.onabort=()=>{db.close();reject(tx.error)};
      };
    });
  }
  async function camera(together){
    const data=snap(together);
    leave();paint('camera','観察カメラ',tip('ミニチェキを作っています…'));
    const rev=generation,src=await data;
    if(generation!==rev||!dialog.open)return;
    shot={src,id:Date.now()};showShot(false);
  }
  function showShot(saved){
    paint('camera','観察カメラ','<div class="lf-print">'+img(shot.src)+'</div>'+tip('部屋の様子をミニチェキにしました。壁の写真と吹き出しは写りません。')+
      (saved?button('book','観察アルバムを見る','lf-soft'):button('saveShot','この端末に残す','lf-primary'))+
      button('shareShot','画像を共有・保存','lf-soft')+(saved?button('delShot','この一枚を削除','lf-link'):''),saved?'book':'home');
  }
  async function book(){
    const rev=generation,list=await storeShot('list');
    if(generation!==rev)return;
    paint('book','観察アルバム',tip('ここに残したチェキは、この端末だけで見られます。サイトデータを消すと削除されます。')+
      (list.length?'<div class="lf-book">'+list.reverse().map(s=>button('card-'+s.id,img(s.src))).join('')+'</div>':tip('「撮る」で最初の一枚を残してね。'))+button('snap',cam+' 今の部屋を撮る','lf-primary'));
  }
  async function shareShot(){
    const data=atob(shot.src.split(',')[1]),file=new File([Uint8Array.from(data,c=>c.charCodeAt(0))],'room-'+shot.id+'.jpg',{type:'image/jpeg'});
    if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file]});
    const a=document.createElement('a');a.href=shot.src;a.download=file.name;a.click();
  }
  function eventPage(){
    const ev=occasion(day())||['今月の記念切手',monthStamp(day())];
    paint('event','お祝いの切手','<div class="lf-stamp"><small>SHISHI POST</small>'+icon(ev[1])+'<small>'+date(day()).replaceAll('-','.')+'</small></div><h3>'+esc(ev[0])+'</h3>'+tip('今日の記念切手だよ。')+button('memory','思い出配達便を見る','lf-primary'));
  }
  function viewOutside(){
    const wx=outside(),today=date(day()),month=Number(today.slice(5,7)),n=monthStamp(day());
    const line=['初夢、覚えてる？','あったかいもの飲む？','お花見、行きたいね','お弁当を持って出発！','風に乗れるかな','雨のち虹を待っています','夏のお花が咲いたよ','夏休みはどこ行く？','秋の小旅行、計画中','おやつの季節だね','手をあっためてね','年末の準備中だよ'][month-1];
    paint('outside','窓の向こう',icon(wx?.n??n,'lf-big')+'<h3>'+esc(wx?.title||line)+'</h3>'+tip('今月の切手　・　'+names[n])+button('event','記念切手を見る','lf-soft')+button('settings','お祝いの設定','lf-link'));
  }
  async function action(key){
    if(pending)return;
    if(!['nextGroup','groupSnap'].includes(key))leave();
    if(key==='close'){dialog.close();return}
    if(key==='home'||key==='leave'){updateMail();story();if(Date.now()-refreshed>10000)refresh();return}
    if(key==='garden'){if(garden().weekday===6&&Date.now()-refreshed>5000)refresh();return gardenPage()}
    if(['watch-sow','watch-water','watch-pick'].includes(key))return replay(key.slice(6));
    if(key==='event')return eventPage();
    if(key==='guide')return guide(0);
    if(key.startsWith('step-'))return guide(Number(key.slice(5)));
    if(key==='settings')return settings();
    if(key==='outside')return viewOutside();
    if(key.startsWith('category-')){
      const index=Number(key.slice(9));
      if(!giftGroups[index])return;
      giftGroup=index;gifts();
      dialog.querySelector('[aria-pressed="true"]').focus({preventScroll:true});return;
    }
    if(key==='gifts')return gifts();
    if(key==='memory'){updateMail();return memory()}
    if(key==='unwrap')return unwrap();
    if(key==='party')return partyMenu();
    if(key==='join')return join();
    if(key==='nextGroup')return party?.next?.();
    if(key==='awayGift'){
      if(availableGift()?.id===viewingGift&&!save('putAway',viewingGift))throw Error('この端末に保存できませんでした');
      tick(true);return story();
    }
    if(key==='album'||key==='pairOpen'){
      const target=key==='album'?photo:await matched();
      if(!target||!env.photos().some(p=>p.id===target.id))throw Error('今はこの一枚を開けません');
      dialog.close();openPhoto(target.id);return;
    }
    if(key==='skip'||key==='resetSkip'){
      if(!save('skip',key==='skip'?[...new Set([...local('skip',[]),String(photo.id)])]:[]))throw Error('この端末で保存できませんでした');
      updateMail();return memory();
    }
    if(key==='pairTicket'){
      const match=await matched();
      if(!match)throw Error('ペア切符を確認できませんでした');
      return paint('pairTicket','ふたりのペア切符',icon(13,'lf-big')+'<h3>'+esc(match.date)+' の思い出へ</h3>'+tip('ふたりとも「また行きたい」を選んだよ。次はいつにする？')+button('pairOpen','この一枚を開く','lf-primary'));
    }
    if(key.startsWith('pick-')){
      const n=Number(key.slice(5));if(!giftIds.includes(n))return;
      return paint('send','贈り物を包む',icon(n,'lf-big')+'<h3>'+names[n]+'</h3>'+tip('相手の棚に届けます。前の贈り物は入れ替わります。')+button('send-'+n,'この贈り物を届ける','lf-primary'),'gifts');
    }
    if(key==='snap'||key==='groupSnap')return camera(key==='groupSnap');
    if(key==='book')return book();
    if(key.startsWith('card-')){
      shot=(await storeShot('list')).find(s=>s.id===Number(key.slice(5)));
      if(shot)showShot(true);return;
    }
    if(key==='shareShot')return shareShot();
    if(key==='delShot')return paint('remove','この一枚を削除？',tip('この端末の観察アルバムから消えます。')+button('remove','削除する','lf-primary')+button('book','やめる','lf-soft'),'book');
    pending=true;
    const rev=generation,valid=()=>dialog.open&&generation===rev;
    try{
      if(key.startsWith('vote-')){
        const [,stamp,answer]=key.split('-'),d=day();
        if(Number(stamp)!==d||!['0','1'].includes(answer)||env.profile()[keyFor('Today')]?.day===d)return story();
        const section=dialog.querySelector('.lf-daily');
        section.querySelector('p').textContent='答えを保存中…';
        try{await write('Today',{day:d,pick:Number(answer)})}
        catch(err){if(valid())section.querySelector('p').textContent=err.message;return}
        if(valid())story();
        return;
      }
      if(key==='harvest'){
        const g=garden();
        if(g.stage!==10||g.key!==gardenKey)return gardenPage();
        notice('収穫しています…');
        await write('Harvest',g.monday);
        shownCare=[g.monday,6,0,'pick'].join('/');
        save('garden-show',shownCare);
        if(valid())return env.motion()?replay('pick'):gardenPage();
      }
      if(key==='saveShot'){await storeShot('put',shot.id,shot);if(valid())showShot(true)}
      if(key==='remove'){await storeShot('delete',shot.id);if(valid())await book()}
      if(key==='birthday'||key==='forget'){
        const birth=$('#lf-month').value+'-'+$('#lf-day').value;
        if(key==='birthday'&&(!/^\d\d-\d\d$/.test(birth)||new Date('2000-'+birth).toISOString().slice(5,10)!==birth))throw Error('誕生日を選んでください');
        await write('Birthday',key==='forget'?null:birth);
        if(valid()){settings();notice('設定を保存しました')}
      }
      if(key==='revoke'){
        await write('Ticket',null);
        if(valid()){memory();notice('切符を取り下げました')}
      }
      if(key==='ticket'){
        await write('Ticket',await ticketHash(photo));
        if(valid()){memory();notice('切符を置きました。ふたりの希望が重なると棚に届きます')}
      }
      if(key.startsWith('send-')){
        const n=Number(key.slice(5));if(!giftIds.includes(n))return;
        notice('お届け中…');
        await write('Gift',{day:day(),n,id:crypto.randomUUID()});
        if(valid())paint('sent','お届けしました',icon(n,'lf-big')+tip(names[n]+'を相手の棚へ。開封のお知らせは届きません。')+button('close','部屋に戻る','lf-primary'));
      }
    }finally{pending=false}
  }
  function click(e){
    const btn=e.target.closest('[data-life]');if(!btn)return;
    e.stopPropagation();
    action(btn.dataset.life).catch(err=>{
      if(err.name!=='AbortError')notice(err.name==='Error'?err.message:'操作を完了できませんでした。もう一度お試しください');
    });
  }
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();else click(e)});
  dialog.addEventListener('close',()=>{stopReplay?.();stopReplay=null;leave();generation++;page='';shot=null;dialog.replaceChildren();document.documentElement.classList.remove('lifeOpen')});
  bar.addEventListener('click',click);stand.addEventListener('click',click);giftStand.addEventListener('click',click);
  function tick(force=false){
    const now=Date.now();
    if(!force&&Math.abs(now-lastTick)<4000)return;
    lastTick=now;
    if(now-refreshed>(dialog.open&&page==='home'?15000:90000)&&!document.hidden&&!pending)refresh();
    if(mailEpoch!==Math.floor(now/600000))updateMail();
    const g=garden(),ev=occasion(day()),minute=Math.floor(now/60000),tm=minute%20;
    activeGift=availableGift();
    if(!pending&&dialog.open&&g.key!==gardenKey&&page==='garden')gardenPage();
    if(!pending&&dialog.open&&page==='home'&&homeKey!==dashboardKey(g)){
      const top=dialog.scrollTop;story();dialog.scrollTop=top;
    }
    const giftItem=activeGift?String(activeGift.n):'';
    if(giftStand.dataset.item!==giftItem){
      giftStand.dataset.item=giftItem;
      giftStand.hidden=!activeGift;
      if(activeGift)place(giftStand,activeGift.n);else giftStand.replaceChildren();
      giftStand.setAttribute('aria-label',activeGift?'届いた贈り物を開く・'+names[activeGift.n]:'');
      room.classList.toggle('hasGift',!!activeGift);
    }
    const landed=minute-delivery.last*10;
    const letter=photo&&landed>=10&&landed<70;
    const fresh=isNewGift(activeGift),src=fresh?prop(activeGift.n):g.src;
    const headline=bar.firstElementChild;
    const badge=fresh?'新しい贈り物':g.stage===10?'収穫できます':answers().both&&local('result-day',null)!==day()?'答え合わせ':'';
    headline.classList.toggle('lf-alert',!!badge);
    headline.setAttribute('aria-label','今日の部屋'+(badge?'、'+badge:''));
    if(headline.dataset.item!==src+badge){
      headline.dataset.item=src+badge;
      headline.innerHTML=img(src)+'<span>今日の部屋'+(badge?'<small>'+badge+'</small>':'')+'</span><b>›</b>';
    }
    if(stand.dataset.item!==g.src){
      stand.innerHTML=img(g.src);stand.dataset.item=g.src;
      stand.style.setProperty('--foot',100*g.bottom/313+'%');
      stand.setAttribute('aria-label','しし丸の菜園・'+g.name+'・'+g.title);
    }
    const guest=env.guest();
    mist.classList.toggle('show',hh()>=6&&hh()<23&&tm===3);
    const weather=env.weather(),md=date(day()).slice(5),night=hh()>=18;
    const sky=lastSky==='snow'?'⛄':weatherEvent?.n===5&&now-weatherEvent.at<1800000?'🌈':
      night&&/^(08-1[1234]|12-1[2345])$/.test(md)?'🌠':night&&Math.abs(lunar(day())-14.76)<.65?'🌕':
      !night&&/^(03-2[0-9]|04-0[1-9])$/.test(md)?'🌸':weather?.temp>=30?'🎐':'';
    if(skyArt.textContent!==sky)skyArt.textContent=sky;
    const nap=guest?.k==='nap';
    room.classList.toggle('lifeNap',nap);
    room.classList.toggle('lifeCold',weather?.temp<=7);
    const sign=ev?'✦':letter?'✉':'';
    if(slotArt.textContent!==sign)slotArt.textContent=sign;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){endCare();if(party)partyMenu('アプリを離れたので集合を終了しました')}
    else{if(Date.now()-refreshed>12000)refresh();tick(true)}
  });
  window.addEventListener('pagehide',()=>{if(party){leave();dialog.close()}});
  return {care,endCare,enrich,remember,tick,observeSky,rare,updateMail,dialog,story,live:()=>party!==null};
};
