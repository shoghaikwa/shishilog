// Optional room layer. All schedules are reconstructed in JST; no background job.
window.createRoomLife=function(env){
  'use strict';
  const {esc,away}=env,T=window.ToyBox;
  const $=s=>document.querySelector(s),room=$('#room'),dayMs=86400000;
  const day=()=>Math.floor((Date.now()+32400000)/dayMs);
  const date=d=>new Date(d*dayMs).toISOString().slice(0,10);
  const hh=()=>new Date(Date.now()+32400000).getUTCHours();
  const local=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('sl-'+key))??fallback}catch{return fallback}};
  function save(key,value){try{localStorage.setItem('sl-'+key,JSON.stringify(value));return true}catch{return false}}
  const prop=n=>'bg/life/prop'+n+'.webp',rare=n=>'bg/life/rare'+n+'.webp';
  const icon=(n,cls='')=>'<img class="'+cls+'" alt="" src="'+prop(n)+'">';
  const img=path=>'<img alt="" src="'+esc(path)+'">';
  const pose=(who,k,h=hh())=>'room-poses/'+(who?who+'/':'')+((h<8||h>=19)&&k!=='bed'?'lounge/':'')+k+'.webp';
  const secrets=['あと一面だけ…！','宛先、混ざってないよね？','えっ、口に何かついてる？','風に負けました…','昨日の子と、ぎゅーっ','あと１回…が重い！','すやぁ…','映画の前に食べちゃった','本日、局長ですっ','何皿あるでしょう','えっ、どこが端っこ？','似てる？','ボール見かけなかった？','ドラゴン行く？','もう３回もやったよ','まだ見ちゃだめ！'];
  const festivals={
    '01-01':['あけましておめでとう',4],'01-02':['初夢、覚えてる？',6],'02-13':['明日のために味見中',10],'02-14':['甘いものを半分こ',1],
    '03-14':['お返しはお花にしたよ',14],'04-01':['桜の下でお弁当',7],'05-05':['空まで飛ばそう',2],
    '07-06':['短冊に何書く？',4],'07-07':['ふたりの願いごと',1],'10-30':['仮装の準備中',15],'10-31':['お菓子をくれなきゃ…',11],
    '12-21':['ツリーのてっぺんに',1],'12-22':['飾りを折ってるよ',4],'12-23':['包むのは得意だよ',15],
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
  let lastSky='';
  // Snowfall and short surprise visits share one guest and one set of poses.
  const snowGuest=document.createElement('button');
  snowGuest.id='snowGuest';snowGuest.type='button';snowGuest.hidden=true;
  snowGuest.setAttribute('aria-label','白いお客さんに話しかける');
  snowGuest.innerHTML='<span class="roomBubble" aria-live="polite" hidden></span><img alt="">';
  room.append(snowGuest);
  const snowLines=['やっほー！','雪の結晶、みつけた！','ここ、落ち着くね','りんご、半分こ！',
    'お花、どうぞ！','はい、チーズ！','あと１ページ…','ふーふー、あつい！',
    'ぽろん、ぽろん♪','お星さま、ぎゅっ','すやすや…'];
  function guestPoses(){
    const h=hh();
    if(h>=22||h<5)return [10,9,2];
    const poses=h<11?[0,3,4,5,7,6,2]:h<17?[5,4,8,3,6,0,2]:[8,7,9,6,5,2,10];
    if(lastSky==='snow')poses.splice(1,0,1);
    return poses;
  }
  let snowTalk,heldUntil=0;
  function snowPose(n){
    if(snowGuest.dataset.pose===String(n))return;
    snowGuest.dataset.pose=String(n);
    snowGuest.querySelector('img').src='bg/home/snow'+n+'.webp';
  }
  function snowRest(now){
    if(!snowGuest.hidden&&now>=heldUntil){
      const poses=guestPoses();
      snowPose(poses[Math.floor(now/24000)%poses.length]);
    }
  }
  snowGuest.addEventListener('click',e=>{
    e.stopPropagation();
    if(snowGuest.hidden)return;
    const poses=guestPoses();
    const n=poses[(poses.indexOf(Number(snowGuest.dataset.pose))+1)%poses.length];
    snowPose(n);
    heldUntil=Date.now()+6000;
    const bubble=snowGuest.querySelector('span');
    bubble.textContent=snowLines[n];bubble.hidden=false;
    clearTimeout(snowTalk);
    snowTalk=setTimeout(()=>bubble.hidden=true,2500);
  });
  function observeSky(sky,wx,visit=false){
    const previous=lastSky;
    lastSky=wx?sky:'';
    snowGuest.hidden=!visit&&lastSky!=='snow';
    if(snowGuest.hidden||lastSky!==previous){
      clearTimeout(snowTalk);heldUntil=0;
      snowGuest.querySelector('span').hidden=true;
    }
    snowRest(Date.now());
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
    const pause=lion.find(s=>!s.moving&&!s.focused&&!s.line&&s.cameo===undefined&&s.end-s.start>=4&&s.end<600);
    if(pause&&hobby&&hobby.day===d-1&&slot%6===2){
      pause.line=({knit:'昨日の毛糸、まだあるよ',game:'今日は勝てそう？',golf:'昨日のボール、見つけたよ',nap:'今日もここで寝る？',puzzle:'昨日のピース、ここにあるよ'})[hobby.k];
    }
  }
  let observedStep;
  function remember(track,t,now,sky){
    const current=track.find(s=>s.end>t);
    if(current===observedStep)return;
    observedStep=current;
    if(['game','knit','golf','nap','puzzle'].includes(current?.k))save('hobby-'+sky,{day:day(),k:current.k});
  }
  const garden=()=>window.ShishiGarden.state(Date.now(),env.profile().slHarvest);
  let gardenKey='',stopRoom,shownCare=local('garden-show','');
  function endCare(){
    stopRoom?.();stopRoom=null;
    room.classList.remove('tending','replaying');
    $('#gardenLive')?.remove();
  }
  let lastCareMinute=-1;
  function care(now,away){
    const minute=Math.floor(now/60000);
    if(scene||room.classList.contains('replaying')||(!away&&minute===lastCareMinute))return;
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
    if(dialog.open)dialog.close();
    dismiss();stopPlay();endCare();
    window.scrollTo({top:0,behavior:'instant'});
    const canvas=document.createElement('canvas');
    canvas.id='gardenLive';room.append(canvas);room.classList.add('replaying');
    const g=garden();
    stopRoom=window.ShishiGarden.play(canvas,g,mode,()=>{
      endCare();
      if(mode==='pick'&&!dialog.open&&!document.hidden){
        onStage('<div class="prize">'+img(g.src)+'</div>'+words(g.name+'を収穫！','ふたりの棚に飾ったよ。'));
        sceneTimer=setTimeout(dismiss,5300);
      }
    },()=>room.classList.add('tending'));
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
  const bar=document.createElement('nav'),dialog=document.createElement('dialog');
  bar.id='lifeBar';bar.setAttribute('aria-label','しし丸の部屋');
  dialog.id='lifePanel';dialog.setAttribute('aria-labelledby','lifeTitle');
  const button=(key,txt,cls='')=>'<button type="button" class="'+cls+'" data-life="'+key+'">'+txt+'</button>';
  const cam=img('bg/play/18.webp'),chest=img('bg/play/16.webp');
  bar.innerHTML=button('home',icon(1)+'<span>今日の部屋</span>','lf-news')+button('bank',img('bg/bank/1.webp')+'貯金箱')+button('snap',cam+'撮る')+button('guide',img('bg/play/19.webp')+'使い方','lf-guide-link');
  bar.classList.toggle('lf-new',!local('guide-v7',false));
  room.after(bar);document.body.append(dialog);
  const stand=document.createElement('button');
  stand.type='button';stand.id='lifeStand';stand.dataset.life='garden';room.append(stand);
  const toyStand=document.createElement('button');
  toyStand.type='button';toyStand.id='lifeToy';toyStand.dataset.life='box';
  toyStand.hidden=true;room.append(toyStand);
  const mist=document.createElement('span');mist.id='lifeFog';room.append(mist);
  const skyArt=document.createElement('span');skyArt.id='lifeSky';room.append(skyArt);
  let page='',generation=0,pending=false,lastTick=0;
  const tip=t=>'<p class="lf-tip">'+t+'</p>';
  const tile=(key,n,a,b='')=>button(key,icon(n)+'<span>'+esc(a)+'<small>'+esc(b)+'</small></span><b>›</b>','lf-tile');
  function paint(key,title,body,parent='home'){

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
    try{await env.sync({[kind==='Harvest'||kind==='Play'?'sl'+kind:keyFor(kind)]:value});refreshed=Date.now();tick(true)}
    catch{throw Error('保存できませんでした。電波の良い所でもう一度お試しください')}
  }
  const P=window.Plush,J=window.Journeys;
  const vault=env.toyBucket&&P.vault(env.toyBucket);
  const trip=()=>J.state(day(),Date.now(),away);
  const debut=20807;
  let scene,sceneTimer,carrying='';
  const seenTrip=()=>local('trip-day',-1);
  function dismiss(){
    clearTimeout(sceneTimer);
    scene?.remove();scene=null;room.classList.remove('showtime');
  }
  function onStage(content,auto=false){
    if(dialog.open)dialog.close();
    dismiss();stopPlay();endCare();
    scene=document.createElement('div');scene.className='room-scene';
    scene.innerHTML=content+'<button class="scene-x" type="button" aria-label="閉じる" data-life="dismiss">×</button>';
    scene.addEventListener('click',e=>{e.stopPropagation();click(e)});
    room.classList.add('showtime');room.append(scene);
    if(!auto)window.scrollTo({top:0,behavior:'instant'});
    return scene;
  }
  const actor=k=>'<img class="host" src="'+pose('',k)+'" alt="しし丸">';
  const words=(heading,line,actions='')=>'<div class="stage-words"><strong>'+heading+'</strong><span role="status">'+line+'</span>'+actions+'</div>';
  function journey(auto=false,t=trip()){
    if(t.day<debut)return onStage(actor('wave')+words('おでかけの準備中','朝の配達から戻ったら、旅の写真を見せるね。'));
    if(t.day===trip().day)save('trip-day',t.day);
    onStage(J.print(t)+words('おみやげ',t.souvenir+' '+t.item+'<br>'+t.line,button('passport','旅の記録 ›')),auto);
    if(auto)sceneTimer=setTimeout(dismiss,10500);
  }
  function passport(){
    const last=trip().day,total=Math.min(47,Math.max(0,last-debut+1));
    paint('passport','しし丸の旅',tip('朝の配達で１日１か所。帰ってくるまで行き先はひみつ。')+
      '<h3>'+total+' / 47 都道府県</h3><div class="journey-list">'+Array.from({length:total},(_,i)=>{
        const t=J.state(last-i,Infinity,away);
        return button('visit-'+t.day,'<span>'+t.souvenir+'</span>'+t.region+'<small>'+t.item+'</small>');
      }).join('')+'</div>');
  }
  const coinButton=document.createElement('button');
  coinButton.type='button';coinButton.id='coinVisit';coinButton.hidden=true;
  coinButton.setAttribute('aria-label','しし丸をタップしてコインを１枚受け取る');
  coinButton.innerHTML='<span aria-live="polite"></span><img alt=""><i aria-hidden="true"></i>';
  room.append(coinButton);
  const speech=coinButton.querySelector('span');
  let checked='',checking='',claiming=false,thanks=false,retryAfter=0;
  function hideCoin(){
    room.classList.remove('coinTime');
    coinButton.hidden=true;
  }
  async function coinVisit(now){
    if(!vault||claiming||thanks)return;
    const slot=P.offer(now,away),name=env.name();
    if(!slot||!name||document.hidden){
      checked='';
      if(!coinButton.hidden)hideCoin();
      return;
    }
    const id=name+'/'+slot;
    if(checked===id||checking===id||now<retryAfter)return;
    hideCoin();
    checking=id;
    try{
      const state=await vault.status(name);
      if(checking!==id||env.name()!==name||P.offer(Date.now(),away)!==slot||document.hidden)return;
      checked=id;
      if(state.earned.includes(slot))return;
      coinButton.dataset.slot=slot;
      coinButton.querySelector('img').src=pose('','wave');
      speech.textContent='コインあげる！';
      coinButton.hidden=false;
      room.classList.add('coinTime');
    }catch{retryAfter=Date.now()+30000}
    finally{if(checking===id)checking=''}
  }
  coinButton.addEventListener('click',async e=>{
    e.stopPropagation();
    if(claiming||thanks||coinButton.hidden)return;
    const slot=coinButton.dataset.slot,name=env.name();
    if(checked!==name+'/'+slot)return hideCoin();
    claiming=true;speech.textContent='お届け中…';
    try{
      const won=await vault.claim(slot,name,away);
      updateBanks(true);
      speech.textContent=won?'１枚ゲット！':'受け取り済みだよ';
      thanks=true;coinButton.classList.toggle('won',won);
      setTimeout(()=>{hideCoin();coinButton.classList.remove('won');thanks=false},2050);
    }catch(err){speech.textContent=err.message==='また今度ね！'?err.message:'もう一度タップしてね'}
    finally{claiming=false}
  });
  const active=()=>T.current(env.profile().slPlay,Date.now());
  const label=key=>esc(P.traits(key).name);
  const shelfId=()=>active()?.at||0;
  let seenPlacement=0;
  function remaining(item){
    const mins=Math.max(1,Math.ceil((item.at+dayMs-Date.now())/60000));
    return mins<60?'あと'+mins+'分':'あと'+Math.floor(mins/60)+'時間'+(mins%60?mins%60+'分':'');
  }
  const banks=document.createElement('button');
  banks.id='roomBanks';banks.type='button';banks.dataset.life='bank';
  banks.setAttribute('aria-label','ふたりの貯金箱を開く');
  banks.addEventListener('click',click);room.append(banks);
  let bankKey='',totals,bankTime=0,bankRequest=0,bankFailed=false;
  function renderBanks(){
    const view=$('#bankView');
    if(!view)return;
    if(!env.name()){view.innerHTML=tip('アルバム上部のベルから、自分の名前を決めてね。');return}
    const retry=bankFailed?tip(totals?'前回確認した枚数です。':'枚数を確認できませんでした。')+button('bank','もう一度読み込む','lf-soft'):'';
    if(!totals){view.innerHTML=retry||tip('コインを数えています…');return}
    const gap=Math.abs(totals[0]-totals[1]);
    view.innerHTML='<div class="bankPair">'+totals.map((n,i)=>{
      const b=P.bank(n);
      return '<section><b>'+(i?'相手':'自分')+'</b>'+img(b.src)+'<strong>'+n+'<small> 枚</small></strong>'+b.label+'<small>'+(b.goal?'次の姿まであと'+(b.goal-n)+'枚':'これからも貯まるよ')+'</small></section>';
    }).join('')+'</div><p class="bankDiff">'+(gap?'ふたりの差は '+gap+' 枚':'ふたりとも同じ枚数！')+'</p>'+retry;
  }
  async function updateBanks(force=false){
    if(!vault||document.hidden)return;
    const name=env.name(),partner=env.partner?.(),key=JSON.stringify([name,partner]);
    if(key!==bankKey){
      bankKey=key;bankTime=0;bankRequest++;totals=null;bankFailed=false;
      banks.replaceChildren();renderBanks();
    }
    if(!name||(!force&&Date.now()-bankTime<60000))return;
    const request=++bankRequest;
    bankTime=Date.now();
    try{
      const values=await vault.pair(name,partner);
      if(request!==bankRequest||name!==env.name())return;
      totals=values;bankFailed=false;
      const art=values.map(n=>img(P.bank(n).src)).join('');
      if(banks.innerHTML!==art)banks.innerHTML=art;
    }catch{
      if(request!==bankRequest)return;
      bankFailed=true;bankTime=Date.now()-45000;
    }
    renderBanks();
  }
  function bankPage(){
    paint('bank','ふたりの貯金箱','<div id="bankView" aria-live="polite"></div>'+
      '<section class="bankSteps"><b>集めると、こんな姿に</b><div>'+P.levels.map(([n,title])=>'<span>'+img(P.bank(n).src).replace('alt=""','alt="'+title+'"')+n+'枚</span>').join('')+'</div></section>'+
      tip('「コインあげる！」のしし丸をタップ。<br>1枚ずつ自動で貯まるよ。')+
      button('box',chest+'<span>おもちゃ箱<small>持っているおもちゃを置く</small></span><b>›</b>','lf-tile')+
      button('coinGuide','コインの集め方を見る','lf-soft'));
    updateBanks(true);renderBanks();
  }
  async function box(){
    paint('loading','おもちゃ箱',tip('おもちゃを並べています…'));
    const rev=generation,name=env.name();
    try{
      if(!name)throw Error();
      if(Date.now()-refreshed>5000)await refresh();
      const {total,keys}=await vault.list(name);
      if(!dialog.open||rev!==generation||env.name()!==name)return;
      const item=active();
      seenPlacement=shelfId();
      const now=item?'<div class="tb-active">'+img(P.image(item.key))+'<div><small>ふたりの部屋 ・ '+remaining(item)+'</small>'+label(item.key)+'</div>'+button('clearToy','しまう')+'</div>':'';
      const cards=keys.map(k=>button('item-'+k,img(P.image(k))+'<span>'+label(k)+'</span>'+(k===item?.key?'<small>部屋にあるよ</small>':''))).join('');
      paint('box','おもちゃ箱',now+'<div class="tb-title">自分のおもちゃ <span>'+total+'個</span></div>'+
        '<p class="tb-help">ひとつ選ぶと、ふたりの部屋に24時間。<br>遊び終わっても、何度でも使えるよ。</p>'+
        (cards?'<div class="toy-grid">'+cards+'</div>':'<div class="tb-empty">以前に手に入れたおもちゃはありません</div>'),'bank');
    }catch{if(rev===generation&&dialog.open)paint('loading','おもちゃ箱',tip(name?'読み込めませんでした。':'ベルから名前を決めてね。')+button('box','もう一度試す','lf-soft'))}
  }
  async function changeToy(clear){
    const name=env.name(),key=carrying,expected=seenPlacement,rev=generation,panel=scene;
    if(!panel&&!dialog.open)return;
    pending=true;
    try{
      if(!clear&&!await vault.owns(key,name))throw Error('自分のおもちゃを選んでね');
      if(inFlight)await inFlight;
      await env.sync();
      if(name!==env.name()||panel!==scene||(!panel&&(!dialog.open||rev!==generation)))return;
      if(expected!==shelfId())throw Error('部屋のおもちゃが変わったよ。もう一度選んでね。');
      await write('Play',clear?null:{key,at:Date.now()});
      if(dialog.open)dialog.close();
      dismiss();window.scrollTo({top:0,behavior:'instant'});
      play(Date.now(),room.classList.contains('away'));
    }catch(e){
      if(panel!==scene||(!panel&&!dialog.open))return;
      if(scene)dismiss();
      if(!dialog.open||expected!==shelfId())await box();
      notice(e.message);
    }finally{pending=false}
  }
  const stage=document.createElement('div');
  stage.id='toyStage';stage.hidden=true;
  stage.innerHTML='<img class="tb-friend" alt=""><img class="tb-lion" alt="しし丸"><div class="tb-prop"><img alt=""><i></i></div><span></span>';
  room.append(stage);
  function stopPlay(){
    if(stage.hidden)return;
    stage.hidden=true;room.classList.remove('toyPlaying');
  }
  // First sight of a placement is local, so a notification, delivery or sleep
  // cannot use up the introduction while the room is unavailable.
  let introduced=local('toy-intro',0),introStart=0;
  function play(now,away){
    const item=active();
    if(!item||away||stopRoom||scene||document.hidden||!env.canTend()||room.classList.contains('busy')||claiming||thanks)return stopPlay();
    if(introduced!==item.at){
      if(dialog.open||hh()<5||hh()>=22)return stopPlay();
      introduced=item.at;
      introStart=now;
      save('toy-intro',introduced);
    }
    const frame=T.plan(item,now,lastSky,!snowGuest.hidden,now-introStart<26000?introStart:item.at);
    if(!frame)return stopPlay();
    const {actor,guest,t,phrase,talk,effect}=frame;
    const set=(selector,src)=>{
      const el=stage.querySelector(selector);
      el.hidden=!src;
      if(src&&el.getAttribute('src')!==src)el.src=src;
    };
    set('.tb-lion',actor);set('.tb-friend',guest);set('.tb-prop img',P.image(item.key));
    const bubble=stage.querySelector('span');
    if(bubble.textContent!==phrase)bubble.textContent=phrase;
    bubble.hidden=!phrase;bubble.classList.toggle('reply',talk);
    stage.dataset.action=t>=4&&t<20?effect:'idle';
    stage.dataset.phase=t<2?'approach':t<4?'take':t>=24?'return':t>=23?'take':t>=8&&t<14?'floor':'use';
    stage.hidden=false;room.classList.add('toyPlaying');
  }
  // One answer per person, overwritten on their next play. No presence or read flag.
  // Each row has a situation, two [action, possible motivation] pairs and a follow-up.
  const pairs=[
    ['一日だけ、ふたりで時間旅行。|どっちの日に行く？',
      ['初めて会った日','出会った頃の気持ちを思い出したい'],['10年後の今日','これからの暮らしをのぞいてみたい'],'その日に何を確かめたい？'],
    ['旅行の記録を１つしか残せない。|どっちを残す？',
      ['ふたりの写真|100枚','表情や景色を見返したい'],['ふたりの会話|１時間の録音','声や笑い方を覚えていたい'],'今でも覚えている旅先のひとことは？'],
    ['一緒に住むなら、どっちの家？|家賃は同じだよ。',
      ['駅まで徒歩１分|部屋は狭い','移動の時間を減らしたい'],['駅まで徒歩20分|部屋は広い','家でゆったり過ごしたい'],'家選びで絶対に譲れないことは？'],
    ['けんかしたまま夜の11時に。|どうする？',
      ['寝るのが遅くても|今夜話し合う','安心してから眠りたい'],['今夜はもう寝て|明日話し合う','落ち着いてから話したい'],'仲直りの最初のひとことは？'],
    ['デート代は月２万円。|全部使うならどっち？',
      ['５千円の食事を|４回楽しむ','普段の楽しみを増やしたい'],['２万円の食事を|１回楽しむ','特別な一日を作りたい'],'今、ふたりで何を食べたい？'],
    ['相手が仕事で落ち込んで帰宅。|最初にするのは？',
      ['隣に座って|話を聞く','気持ちを受け止めたい'],['相手の好きな|ごはんを作る','行動で元気づけたい'],'自分が落ち込んだ日はどうしてほしい？'],
    ['昔の相手を動画で見られるなら？',
      ['小学生の頃の|相手の一日','今の相手のルーツを知りたい'],['初デートの前に|支度する相手','自分に会う前の気持ちを知りたい'],'小さい頃、何に夢中だった？'],
    ['今月、会えるのは合計８時間。|どう分ける？',
      ['２時間ずつ|４回会う','次に会うまでの間を短くしたい'],['８時間まとめて|１回会う','時間を気にせず一緒にいたい'],'２時間だけ会えたら、何をする？'],
    ['１年間、遠距離になったら？|連絡手段は１つだけ。',
      ['毎日10分の|電話','短くても声を聞きたい'],['いつでも送れる|メッセージ','日々の出来事をすぐに伝えたい'],'一日のどの時間に連絡があるとうれしい？'],
    ['相手が誕生日の計画を立ててる。|どこまで知りたい？',
      ['当日まで|全部ひみつ','当日の驚きを楽しみたい'],['今すぐ|予定を全部聞く','待っている間も楽しみたい'],'どんなサプライズならうれしい？'],
    ['一度だけ使える魔法の時計。|どっちの機能を選ぶ？',
      ['昨日に戻って|１日やり直す','心残りをなくしたい'],['今日の自由時間を|３時間増やす','今の楽しみを長く味わいたい'],'３時間増えたら何に使う？'],
    ['家に１部屋だけ増やせるなら？',
      ['交代で使う|ひとり専用の部屋','ひとりで充電する時間がほしい'],['一緒に映画を観る|ふたりの部屋','好きなことを一緒に楽しみたい'],'一緒に暮らしても続けたい趣味は？'],
    ['１年後のふたりに手紙を書くなら？|書けるのは片方だけ。',
      ['今のお互いの|好きなところ','今の気持ちを残したい'],['１年以内に|叶えたいこと','一緒に目標を持ちたい'],'最初の一行、何て書く？'],
    ['記念日に毎年もらうなら？|どちらも同じ値段だよ。',
      ['自分で選んだ|欲しいもの','本当に使うものを持ちたい'],['相手が選んだ|予想外のもの','自分のことを考えて選んでほしい'],'相手が選んでくれてうれしかったものは？'],
    ['初めての海外旅行。|どちらのプランにする？',
      ['名所を全部回る|自由時間はゼロ','見逃して後悔したくない'],['予約は宿だけ|あとは現地で決定','偶然の出会いを楽しみたい'],'旅先で予定を変えるならどんなとき？'],
    ['初デートに戻れるなら？',
      ['当時のまま|もう一度過ごす','初々しさをもう一度味わいたい'],['今の自分が|デートを計画する','今だからできることを試したい'],'初デートで一番緊張した瞬間は？'],
    ['一生、愛情を伝えてもらうなら？',
      ['毎朝ひとこと|「好きだよ」','毎日気持ちを確かめたい'],['年に一度だけ|長いラブレター','じっくり選んだ言葉を受け取りたい'],'今でも心に残っている言葉は？'],
    ['デート中にスマホの電池が残り１％。|最後に使うなら？',
      ['ふたりの写真を|１枚撮る','今の思い出を残したい'],['帰り道の地図を|確認する','帰りまで安心して楽しみたい'],'道に迷ったらどっちが先に人に聞く？'],
    ['毎月もらえるなら、どっち？',
      ['ふたり合わせて|３万円の手当','使えるお金に余裕がほしい'],['ふたり一緒の|休日が１日増える','一緒に休める日を増やしたい'],'最初の月に何をしたい？'],
    ['デートの日に、憧れの人の|ライブに１人だけ招待されたら？',
      ['ライブを断って|予定どおり会う','先にした約束を守りたい'],['デートを延期して|ライブに行く','一度きりのチャンスを逃したくない'],'相手が招待された側なら何て言う？'],
    ['ふたりで旅行するなら、どっち？',
      ['大好きな場所に|何度も行く','お気に入りの場所に帰りたい'],['毎回必ず|初めての場所へ','一緒に新しい発見をしたい'],'もう一度行きたい場所はどこ？'],
    ['花火大会で選べる席は２つだけ。|どっちに座る？',
      ['人混みの中で|大迫力の花火','感動を思い切り味わいたい'],['遠くの丘で|ふたりきり','静かにふたりの時間を楽しみたい'],'ふたりで見た一番きれいな景色は？'],
    ['１日だけ相手と入れ替われるなら？',
      ['仕事の日に|入れ替わる','普段の苦労を知りたい'],['休日に|入れ替わる','好きなことを同じ目線で楽しみたい'],'相手の一日で一番気になる時間は？'],
    ['結婚式と新婚旅行。|お金をかけられるのは片方だけ。',
      ['大勢を招いて|盛大な結婚式','大切な人たちと喜びを分け合いたい'],['ふたりで行く|長い新婚旅行','ふたりだけの思い出を作りたい'],'旅行ならどこに行きたい？'],
    ['友達にふたりのことを|どう言われたらうれしい？',
      ['「一緒にいると|いつも笑えるね」','周りを笑顔にしたい'],['「困ったときに|頼りになるね」','周りの人を支えたい'],'相手に助けられたのはどんなとき？'],
    ['相手の服が似合っていない。|「どう？」と聞かれたら？',
      ['似合わないと|正直に言う','本音を言い合える関係でいたい'],['服のいい点を|探して褒める','相手のうれしい気持ちを守りたい'],'逆の立場なら、どう言ってほしい？'],
    ['今夜、流れ星に願うなら？|叶うのは１つだけ。',
      ['相手の夢が|今すぐ叶う','相手の喜ぶ顔を早く見たい'],['ふたりの夢が|５年後に叶う','同じ未来を楽しみに待ちたい'],'ふたりで叶えたい夢は何？'],
    ['一生、どちらかの写真しか|撮れないとしたら？',
      ['お互いの|自然な横顔','何気ない表情を覚えていたい'],['カメラ目線の|ツーショット','一緒にいた証を残したい'],'今のアルバムで一番好きな写真は？'],
    ['相手の心が１分だけ読めるなら？',
      ['けんかの最中に|心を読む','すれ違いの理由を知りたい'],['デートの帰りに|心を読む','一緒にいて楽しかったか知りたい'],'心を読まなくても分かる相手の癖は？'],
    ['週末の旅行。予算を使って|豪華にするのはどっち？',
      ['宿は普通で|夕食はフルコース','忘れられない味に出会いたい'],['夕食は簡単に|部屋に露天風呂','ゆっくりくつろぎたい'],'これまでの旅で最高だったのは何？'],
    ['来年の働き方を選べるなら？',
      ['休みは別々|毎晩一緒に夕食','毎日の暮らしを一緒に楽しみたい'],['休みは毎週同じ|平日は会えない','休日を丸ごと一緒に過ごしたい'],'ふたりで続けたい習慣はある？']
  ];
  function answers(){
    const d=day(),valid=v=>v?.day===d&&(v.pick===0||v.pick===1);
    const mine=env.profile()[keyFor('ChoiceV2')],picked=valid(mine);
    const other=picked&&peers('ChoiceV2').find(valid);
    return {d,mine,picked,other,both:!!other};
  }
  function daily(){
    const {d,mine,other,picked,both}=answers();
    const [question,a,b,prompt]=pairs[d%pairs.length],options=[a,b];
    const cards=options.map(([label],i)=>{
      const tag=!picked?'':mine.pick===i?both&&other.pick===i?'ふたり':'自分':both&&other.pick===i?'相手':'';
      const face='<span class="lf-letter" aria-hidden="true">'+(i?'B':'A')+'</span>'+'<strong>'+label.replace('|','<br>')+'</strong>';
      return picked?'<div class="answer '+(tag?'chosen':'')+'">'+face+'<small>'+tag+'</small></div>':
        button('vote-'+d+'-'+i,face,'answer');
    }).join('');
    let result='<p>'+(picked?'相手も選んだら、ここで答え合わせ。':'ふたりが選ぶと、お互いの答えが見えるよ。')+'</p>';
    if(both){
      const thought=(who,pick)=>'<p><b>'+who+'</b><span>'+options[pick][1]+'</span></p>';
      const reading=mine.pick===other.pick?thought('ふたり',mine.pick):thought('自分',mine.pick)+thought('相手',other.pick);
      result='<div class="lf-insight"><b>こんな気持ちかも？</b>'+reading+'<p>'+img('mascot-face.webp')+prompt+'</p></div>';
    }
    return {d,both,html:'<small>今日の究極の二択</small><h3>'+question.replace('|','<br>')+'</h3><div class="answers">'+cards+'</div>'+result};
  }
  let homeKey='';
  function dashboardKey(g){
    const {d,picked,mine,other}=answers();
    return [g.key,shelfId(),trip().day,d,picked?mine.pick:'',other?.pick].join('|');
  }
  function story(){
    const g=garden(),ev=occasion(day()),today=daily();
    if(today.both&&local('choice-v2-result-day',null)!==today.d)save('choice-v2-result-day',today.d);
    gardenKey=g.key;homeKey=dashboardKey(g);
    const card=(key,art,title,caption)=>button(key,art+'<span>'+title+'<small>'+esc(caption)+'</small></span>','lf-place');
    paint('home','今日の部屋',
      '<section class="lf-daily" aria-live="polite">'+today.html+'</section>'+
      '<div class="lf-places">'+card('garden',img(g.src),'菜園・'+(g.weekday+1)+'日目',g.stage===11?g.name:g.title)+
      card('bank',img('bg/bank/1.webp'),'貯金箱','ふたりの枚数')+card('journey',icon(13),'おでかけ',trip().ready?'旅の写真を見る':trip().day<debut?'朝の配達で出発':'昨日の旅を見る')+
      card('book',icon(6),'観察アルバム','この端末だけ')+'</div>'+
      (ev&&ev!==festivals[date(day()).slice(5)]?tile('event',ev[1],ev[0],'今日の記念切手'):'')+
      '<div class="lf-tools">'+button('snap','撮る')+button('celestial','今日の天体')+button('settings','お祝い設定')+button('guide','使い方')+'</div>');
  }
  // Use the same action keys and illustrations as the controls in the room.
  function guide(){
    bar.classList.remove('lf-new');save('guide-v7',true);
    const topic=(art,title,sub,steps,note,action,label)=>
      '<details class="rg-topic"><summary>'+art+'<span>'+title+'<small>'+sub+'</small></span></summary>'+
      '<div class="rg-detail"><ol>'+steps.map(step=>'<li>'+step.replace(/「[^」]+」/g,word=>'<span>'+word+'</span>')+'</li>').join('')+'</ol>'+
      (note?'<p>'+note+'</p>':'')+(action?button(action,label,'rg-go'):'')+'</div></details>';
    const group=(title,body)=>'<section class="rg-group"><h3>'+title+'</h3>'+body+'</section>';
    const intro='<section class="rg-welcome">'+img('bg/room-guide.webp')+
      '<h3>しし丸の部屋へようこそ</h3>'+
      '<p>時間や天気で、部屋の様子が変わります。<br>起きているしし丸をタップして、<br>あいさつしてみましょう。</p>'+
      button('close','部屋に戻る','rg-go')+'</section>';
    const start=group('部屋でできること',
      topic(img('room-poses/wave.webp'),'しし丸に話しかける','部屋の中でタップできる場所',[
        'しし丸や遊びに来た子をタップすると、ひとこと話してくれます。',
        '左の窓をタップすると、しし丸が外の様子を教えてくれます。右の赤いポストからは「おてがみ」を開けます。'
      ],'朝8時から夜7時までは郵便屋さん。配達中は留守にします。夜10時から朝5時まではおやすみです。')+
      topic(img('bg/play/17.webp'),'コインを受け取る','「コインあげる！」が合図',[
        '朝6時から夜10時までに、しし丸が1日8回、30分ずつコインを差し出します。時間は毎日変わります。',
        '「コインあげる！」と出たら、しし丸をタップ。自分の貯金箱に1枚入ります。',
        '同じ時間にふたりとも1枚ずつ受け取れます。先に取っても、相手の分は残ります。'
      ],'アルバム上部のベルで、ふたりが別々の名前になっているか確認してね。')+
      topic(img('bg/bank/1.webp'),'ふたりの貯金箱','棚の左が自分、右が相手',[
        '最初は棚に小さな空き瓶がふたつ並びます。どちらのスマホでも、自分の分が左に見えます。',
        '棚の貯金箱か、部屋の下の「貯金箱」をタップ。ふたりの枚数と差、次の姿まであと何枚かがわかります。',
        '10枚でブタの貯金箱に変わります。30、50、100、200枚で宝箱が豪華になり、500枚で宝物庫に！'
      ],'今までに使ったコインも含めて数えます。日付が変わっても減らず、500枚を超えても貯まります。','bank','貯金箱を見る')+
      topic(chest,'おもちゃを置く','これまでのおもちゃで遊ぶ',[
        '「貯金箱」の下にある「おもちゃ箱」を開きます。持っているおもちゃを選び、「24時間置く」をタップ。',
        'ふたりの棚にひとつ置けます。しし丸が遊ぶ様子をのぞいてみてね。'
      ],'しまったおもちゃは何度でも使えます。コインは減りません。','box','おもちゃ箱を開く')+
      topic(cam,'部屋を撮る','お気に入りの瞬間をミニチェキに',[
        '部屋の下の「撮る」をタップ。その瞬間の部屋がミニチェキになります。',
        '「この端末に残す」を押すと、「今日の部屋」の「観察アルバム」で見返せます。',
        'スマホの写真に保存したいときは「画像を共有・保存」を使います。'
      ],'観察アルバムはこの端末専用です。ふたりの写真アルバムには追加されません。','book','観察アルバムを見る'));
    const dailyGuide=group('「今日の部屋」を開いたら',
      topic(img('bg/play/19.webp'),'ふたりで二択に答える','答えはふたりが選んでから',[
        'いちばん上の「今日の究極の二択」で、AかBをタップ。選び直しはできません。',
        '相手も選んだら、同じ場所にふたりの答えが並びます。別々の時間に答えても大丈夫です。'
      ],'お題は毎日、日本時間の午前0時に変わります。','home','今日の部屋を開く')+
      topic(img('bg/garden/plant2.webp'),'菜園をのぞく','月曜に種まき、日曜に収穫',[
        '「菜園」をタップすると、今日までの成長がわかります。棚の左の鉢からも開けます。',
        '水やりはしし丸におまかせ。何が育つかは、収穫までのお楽しみです。',
        '日曜の朝8時10分から「ふたりの分を収穫する」を押せます。ひとりが収穫すると、ふたりの棚に収穫かごが飾られます。'
      ],'収穫を忘れても、日曜の夕方6時10分にしし丸が摘んでくれます。','garden','菜園を見る')+
      topic(icon(13),'旅の写真を見る','しし丸のおでかけ',[
        '朝の配達から戻ったら「おでかけ」を開いて、今日の旅先とおみやげを見てみましょう。',
        '「旅の記録」をタップすると、これまでに訪れた場所の写真も見られます。'
      ],'','journey','おでかけを見る')+
      topic(img('bg/decor/moon.webp'),'棚の天体を調べる','曜日で変わる7つの置物',[
        '「今日の天体」を開くと、棚の右にある置物の名前と豆知識が読めます。',
        '下の曜日をタップして、ほかの天体も見てみましょう。'
      ],'豆知識は週替わりです。','celestial','今日の天体を見る')+
      topic(icon(15),'誕生日と記念日をお祝いする','お祝い設定とふたりの記録',[
        '「お祝い設定」で自分の誕生日を選び、「誕生日を登録」をタップ。月日だけが相手に共有されます。',
        'ふたりの記念日は、アルバム上部のベルをタップして「ふたりの記録」で設定します。'
      ],'当日は「今日の部屋」に記念切手が登場します。','settings','お祝い設定を開く'));
    paint('guide','しし丸の部屋の使い方',intro+start+dailyGuide+
      '<p class="rg-hint">二択やコインは名前ごとに記録されます。<br>ふたりで違う名前を使ってください。<br>名前はアルバム上部のベルから確認できます。</p>');
    const heading=$('#lifeTitle');
    heading.tabIndex=-1;heading.focus({preventScroll:true});
    for(const detail of dialog.querySelectorAll('.rg-topic')){
      detail.addEventListener('toggle',()=>{
        if(!detail.open||!detail.isConnected)return;
        const top=dialog.querySelector('.lf-top').getBoundingClientRect().bottom+10;
        const rect=detail.getBoundingClientRect();
        if(rect.bottom>dialog.getBoundingClientRect().bottom||rect.top<top)dialog.scrollTop+=rect.top-top;
      });
    }
  }
  function settings(){
    const birth=env.profile()[keyFor('Birthday')]||'';
    const select=(id,count,value,label)=>'<select aria-label="'+label+'" id="lf-'+id+'"><option value="">'+label+'</option>'+Array.from({length:count},(_,i)=>{
      const v=String(i+1).padStart(2,'0');return '<option value="'+v+'" '+(value===v?'selected':'')+'>'+(i+1)+label+'</option>';
    }).join('')+'</select>';
    paint('settings','お祝いと使い方',tip('左の鉢は週替わりの菜園。何が育つかは収穫までのお楽しみ。配達から戻ったら、前のチェキを見にきてね。')+
      '<div>自分の誕生日（月日だけを共有）<div>'+select('month',12,birth.slice(0,2),'月')+select('day',31,birth.slice(3),'日')+'</div></div>'+
      button('birthday','誕生日を登録','lf-primary')+(birth?button('forget','登録を解除','lf-link'):'')+tip('ふたりの記念日はベルの「ふたりの記録」から。写真の場所や誕生日を自動で推測することはありません。'));
  }
  const period=()=>room.classList.contains('night')?'night':room.classList.contains('evening')?'evening':'day';
  // Recompose public room layers only. Private album thumbnails never enter the canvas.
  const loadImage=src=>{const i=new Image();i.src=src;return i.decode().then(()=>i)};
  let shot=null;
  async function snap(){
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=1200;canvas.height=700;
    const r=room.getBoundingClientRect(),h=hh(),night=period(),sleep=room.classList.contains('sleeping');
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
    for(const el of room.querySelectorAll('#roomBanks img,#roomTree,.holidayDecor,#roomShelf .celestial'))copy(el,el.src);
    const shelf=$('#roomShelf').getBoundingClientRect();
    {
      const live=room.classList.contains('tending');
      for(const slot of live?[toyStand]:[stand,toyStand]){
        const art=slot.querySelector('img');
        if(art)copy(art,art.src);
      }
      if(!stage.hidden){
        for(const el of stage.querySelectorAll('img:not([hidden])'))copy(el,el.src);
      }else{
        copy($('#awaySign'),'bg/home/away.webp');
        copy($('#roomCompanion img'),$('#roomCompanion img').src);
        if(!snowGuest.hidden){
          const guest=snowGuest.querySelector('img');
          copy(guest,guest.src);
        }
        if(live){
          const a=$('#gardenLive'),b=a.cloneNode();b.getContext('2d').drawImage(a,0,0);copy(a,b);
        }else copy($('#roomPetImg img'),$('#roomPetImg img').src,$('#roomPet').classList.contains('flip'));
      }
    }
    const caption=!stage.hidden?'おもちゃの時間':!snowGuest.hidden?(lastSky==='snow'?'雪の日のお客さん':'小さなお客さん'):room.classList.contains('away')?'配達に行ってきます':sleep?'おやすみなさい':'しし丸の部屋';
    const time=new Date(Date.now()+32400000).toISOString().slice(0,16).replace('T','  ').replaceAll('-','.');
    const items=await Promise.all(layers.map(l=>l.source));
    ctx.fillStyle='#fffdf5';ctx.fillRect(0,0,1200,700);ctx.save();ctx.translate(40,40);
    ctx.beginPath();ctx.rect(0,0,1120,482);ctx.clip();
    layers.forEach(({x,y,w,h,flip},i)=>{
      ctx.save();
      if(i===1&&shelf.width){
        ctx.fillStyle='#95522b';
        ctx.fillRect(1120*(shelf.left-r.left)/r.width,246,1120*shelf.width/r.width,12);
      }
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
  async function camera(){
    const data=snap();
    paint('camera','観察カメラ',tip('ミニチェキを作っています…'));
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
    paint('event','お祝いの切手','<div class="lf-stamp"><small>SHISHI POST</small>'+icon(ev[1])+'<small>'+date(day()).replaceAll('-','.')+'</small></div><h3>'+esc(ev[0])+'</h3>'+tip('今日の記念切手だよ。')+button('passport','旅の記録を見る','lf-primary'));
  }
  // One fact per body each week. Both people see the same card on the same JST day.
  const bodies={
    moon:['月','月の光が地球に届くまで、|かかる時間は約1.3秒。','月での重力は地球の約6分の1。|同じ力でも高く跳べるよ。','月は毎年、地球から|約3.8センチずつ遠ざかっているよ。','月がいつも同じ面を見せるのは、|自転と公転の周期が同じだから。'],
    mars:['火星','火星の夕焼けは、太陽のまわりが|青く見えることがあるよ。','火星の1日は約24時間39分。|地球より少しだけ長いね。','火星が赤く見えるのは、|地面に鉄さびがあるからだよ。','火星にはフォボスとダイモスという|2つの小さな月があるよ。'],
    mercury:['水星','水星の1年は地球の約88日。|季節がひとつ過ぎる間にひと回り。','水星では日の出から次の日の出まで|地球の約176日もかかるよ。','太陽に一番近い水星にも、|日が当たらない場所には氷があるよ。','水星は太陽系で一番小さな惑星。|地球の月より少し大きいよ。'],
    jupiter:['木星','木星は太陽系で一番大きな惑星。|自転は約10時間で一番速いよ。','木星の赤い模様「大赤斑」は、|何百年も続く巨大な嵐だよ。','木星の体積は、|地球が約1,300個入るほど。','木星の衛星ガニメデは、|惑星の水星より直径が大きいよ。'],
    venus:['金星','明けの明星と宵の明星。|どちらも同じ金星だよ。','金星では太陽が西から昇って、|東に沈むよ。','金星は自転に約243日、|太陽をひと回りするのに約225日。','金星の地表は約460℃。|太陽に近い水星よりも熱いよ。'],
    saturn:['土星','土星の輪を近くで見ると、|無数の氷の粒やかけらの集まり。','土星が太陽をひと回りする間に、|地球は約29周もするよ。','土星の北極には、六角形をした|大きな雲の模様があるよ。','土星の衛星タイタンには、|液体のメタンなどでできた湖があるよ。'],
    sun:['太陽','今、届いた太陽の光は、|約8分前に太陽を出発した光だよ。','太陽の直径は地球の約109倍。|端から端まで地球がずらり。','太陽系の質量のうち、|約99.8％を太陽が占めているよ。','太陽の表面は約5,500℃。|中心は約1,500万℃もあるよ。']
  };
  let skyDay;
  function celestialPage(index){
    skyDay=day();
    const todayIndex=(skyDay+3)%7,monday=skyDay-todayIndex;
    const selected=index??todayIndex;
    const week=Array.from('月火水木金土日',(weekday,i)=>{
      const id=env.shelfBody((monday+i)*dayMs);
      return {weekday,id,name:bodies[id][0],src:'bg/decor/'+id+'.webp'};
    });
    const {weekday,id,name,src}=week[selected];
    const fact=bodies[id][1+Math.floor(monday/7)%4];
    const choices=week.map((entry,i)=>'<button data-life="body-'+i+'" aria-label="'+entry.weekday+'曜日の'+entry.name+'" aria-pressed="'+(i===selected)+'"'+(i===todayIndex?' aria-current="date"':'')+'>'+img(entry.src)+(i===todayIndex?'今日':entry.weekday)+'</button>').join('');
    paint('celestial','今日の天体','<section class="lf-orbit"><div>'+(selected===todayIndex?'今日の棚 ・ ':'')+weekday+'曜日</div>'+img(src)+'<h3>'+name+'</h3><p>'+fact.replace('|','<br>')+'</p></section>'+
      '<div class="lf-week" role="group" aria-label="曜日を選ぶ">'+choices+'</div>'+tip('曜日をタップすると、ほかの天体も見られるよ。'));
    if(index!==undefined)dialog.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  }
  async function action(key){
    if(pending)return;
    if(key==='dismiss')return dismiss();
    if(key==='placeToy'||key==='clearToy')return changeToy(key==='clearToy');
    if(key==='bank')return bankPage();
    if(scene)dismiss();
    if(key==='close'){dialog.close();return}
    if(key==='home'){story();if(Date.now()-refreshed>10000)refresh();return}
    if(key==='garden'){if(garden().weekday===6&&Date.now()-refreshed>5000)refresh();return gardenPage()}
    if(['watch-sow','watch-water','watch-pick'].includes(key))return replay(key.slice(6));
    if(key==='event')return eventPage();
    if(key==='guide')return guide();
    if(key==='coinGuide'){guide();dialog.querySelector('.rg-topic:has([src="bg/play/17.webp"])').open=true;return}
    if(key==='settings')return settings();
    if(key==='celestial')return celestialPage();
    if(/^body-[0-6]$/.test(key))return celestialPage(Number(key.at(-1)));
    if(key==='box')return box();
    if(key==='journey')return journey();
    if(key==='passport')return passport();
    if(key.startsWith('visit-'))return journey(false,J.state(Number(key.slice(6)),Infinity,away));
    if(key.startsWith('item-')&&P.valid(key.slice(5))){
      carrying=key.slice(5);
      const item=active(),placed=item?.key===carrying;
      seenPlacement=shelfId();
      return paint('item',label(carrying),'<div class="tb-preview">'+img(P.image(carrying))+'</div>'+
        tip(placed?'ふたりの部屋に置いています。<br>'+remaining(item):item?'今ある「'+label(item.key)+'」をしまって、<br>ふたりの部屋に24時間置きます。':'ふたりの部屋でしし丸が遊びます。<br>24時間後に自動で片づきます。')+
        button(placed?'clearToy':'placeToy',placed?'しまう':item?'入れ替えて24時間置く':'24時間置く','lf-primary'),'box');
    }
    if(key==='snap')return camera();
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
        if(Number(stamp)!==d||!['0','1'].includes(answer)||env.profile()[keyFor('ChoiceV2')]?.day===d)return story();
        const section=dialog.querySelector('.lf-daily');
        section.querySelector('p').textContent='答えを保存中…';
        try{await write('ChoiceV2',{day:d,pick:Number(answer)})}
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
  dialog.addEventListener('close',()=>{generation++;page='';shot=null;dialog.replaceChildren();document.documentElement.classList.remove('lifeOpen')});
  bar.addEventListener('click',click);stand.addEventListener('click',click);toyStand.addEventListener('click',click);
  function tick(force=false){
    const now=Date.now();
    if(!force&&Math.abs(now-lastTick)<4000)return;
    lastTick=now;
    if(dialog.open&&page==='celestial'&&skyDay!==day())celestialPage();
    if(now-refreshed>30000&&!document.hidden&&!pending)refresh();

    snowRest(now);
    coinVisit(now);
    updateBanks();
    const g=garden(),minute=Math.floor(now/60000),tm=minute%20;
    const toy=active()?.key||'';
    if(toyStand.dataset.item!==toy){
      toyStand.dataset.item=toy;toyStand.hidden=!toy;
      toyStand.innerHTML=toy?img(P.image(toy)):'';
      toyStand.setAttribute('aria-label',toy?P.traits(toy).name+'・おもちゃ箱を開く':'');
      room.classList.toggle('hasToy',!!toy);
      stopPlay();
    }
    if(!pending&&dialog.open&&page==='box'&&seenPlacement!==shelfId())box();
    const countdown=dialog.querySelector('.tb-active small');
    const displayed=active();
    if(countdown&&displayed)countdown.textContent='ふたりの部屋 ・ '+remaining(displayed);
    if(!pending&&dialog.open&&g.key!==gardenKey&&page==='garden')gardenPage();
    if(!pending&&dialog.open&&page==='home'&&homeKey!==dashboardKey(g)){
      const top=dialog.scrollTop;story();dialog.scrollTop=top;
    }
    const travel=trip();
    if(travel.ready&&travel.day>=debut&&window.scrollY<24&&!document.body.classList.contains('searchingPhotos')&&seenTrip()!==travel.day&&!scene&&!stopRoom&&!dialog.open&&!document.hidden&&env.canTend()&&hh()<22&&hh()>=8&&!room.classList.contains('away')&&(!env.motion()||local('garden-show','')===shownCare)){
      journey(true,travel);
    }
    const src=g.src;
    const headline=bar.firstElementChild;
    const badge=g.stage===10?'収穫できます':answers().both&&local('choice-v2-result-day',null)!==day()?'答え合わせ':'';
    headline.classList.toggle('lf-alert',!!badge);
    headline.setAttribute('aria-label','今日の部屋'+(badge?'、'+badge:''));
    const token=src+badge;
    if(headline.dataset.item!==token){
      headline.dataset.item=token;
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
    const sky=lastSky==='snow'?'⛄':
      night&&/^(08-1[1234]|12-1[2345])$/.test(md)?'🌠':night&&Math.abs(lunar(day())-14.76)<.65?'🌕':
      !night&&/^(03-2[0-9]|04-0[1-9])$/.test(md)?'🌸':weather?.temp>=30?'🎐':'';
    if(skyArt.textContent!==sky)skyArt.textContent=sky;
    const nap=guest?.k==='nap';
    room.classList.toggle('lifeNap',nap);
    room.classList.toggle('lifeCold',weather?.temp<=7);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){checked='';hideCoin();dismiss();stopPlay();endCare();stopPlay()}
    else{if(Date.now()-refreshed>12000)refresh();tick(true)}
  });
  return {play,stopPlay,care,endCare,enrich,remember,tick,observeSky,rare,dialog,story};
};
