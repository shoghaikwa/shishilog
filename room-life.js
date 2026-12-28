// Optional room layer. All schedules are reconstructed in JST; no background job.
window.createRoomLife=function(env){
  'use strict';
  const {esc,away}=env;
  const $=s=>document.querySelector(s),room=$('#room'),dayMs=86400000;
  const day=()=>Math.floor((Date.now()+32400000)/dayMs);
  const date=d=>new Date(d*dayMs).toISOString().slice(0,10);
  const hh=()=>new Date(Date.now()+32400000).getUTCHours();
  const local=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('sl-'+key))??fallback}catch{return fallback}};
  function save(key,value){try{localStorage.setItem('sl-'+key,JSON.stringify(value));return true}catch{return false}}
  const prop=n=>'bg/life/prop'+n+'.webp',rare=n=>n===13?'room-poses/sunny/booking.webp':'bg/life/rare'+n+'.webp';
  const icon=(n,cls='')=>'<img class="'+cls+'" alt="" src="'+prop(n)+'">';
  const img=path=>'<img alt="" src="'+esc(path)+'">';
  const pose=(who,k,h=hh())=>!who&&h>=8&&h<19&&O.holiday()?'room-poses/newyear/'+(['tea','read','wave'].includes(k)?k:'idle')+'.webp':'room-poses/'+(who?who+'/':'')+((h<8||h>=19)&&k!=='bed'?'lounge/':'')+k+'.webp';
  const secrets=['あと一面だけ…！','宛先、混ざってないよね？','えっ、口に何かついてる？','風に負けました…','昨日の子と、ぎゅーっ','あと１回…が重い！','すやぁ…','映画の前に食べちゃった','本日、局長ですっ','何皿あるでしょう','えっ、どこが端っこ？','似てる？','ボール見かけなかった？','ドラゴン行く？','もう３回もやったよ','まだ見ちゃだめ！'];
  const festivals={
    '01-01':['あけましておめでとう',4],'01-02':['初夢、覚えてる？',6],'02-13':['明日のために味見中',10],'02-14':['甘いものを半分こ',1],
    '03-14':['お返しはお花にしたよ',14],'04-01':['桜の下でお弁当',7],'05-05':['空まで飛ばそう',2],
    '07-06':['短冊に何書く？',4],'07-07':['ふたりの願いごと',1],'10-30':['仮装の準備中',15],'10-31':['お菓子をくれなきゃ…',11],
    '12-21':['ツリーのてっぺんに',1],'12-22':['飾りを折ってるよ',4],'12-23':['包むのは得意だよ',15],
    '12-24':['今夜はごちそう',11],'12-25':['メリークリスマス！',15],'12-26':['食べすぎたかも…',10],'12-31':['今年もありがとう',9]
  };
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
    if(h<5||h>=22||away(epoch)||window.PostOffice?.holiday(d))return;
    const work=h>=8&&h<19,seed=(Math.imul(epoch,2654435761)>>>0);
    function surprise(track,n){
      const choices=track.filter(s=>!s.focused&&!s.moving&&!s.line&&s.end-s.start>=3.5&&s.end<=600&&!['away','sleep','bed','yawn','idle'].includes(s.k));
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
      pause.line=({knit:'昨日の毛糸、まだあるよ',game:'今日は勝てそう？',golf:'昨日のボール、見つけたよ',nap:'今日もここで寝る？',novel:'昨日の本、続きが気になるね'})[hobby.k];
    }
  }
  let observedStep;
  function remember(track,t,now,sky){
    const current=track.find(s=>s.end>t);
    if(current===observedStep)return;
    observedStep=current;
    if(['game','knit','golf','nap','novel'].includes(current?.k))save('hobby-'+sky,{day:day(),k:current.k});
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
    if(page==='careFilm')return;
    const minute=Math.floor(now/60000);
    if(away&&room.classList.contains('replaying'))endCare();
    if(scene||room.classList.contains('replaying')||(!away&&minute===lastCareMinute))return;
    const g=garden();
    const mode=g.stage===11?'pick':!g.weekday&&g.waters===1?'sow':'water';
    const slot=[g.monday,g.weekday,mode==='pick'?0:g.waters,mode].join('/');
    if(away||document.hidden){
      if(stopRoom)endCare();return;
    }
    if(slot===shownCare||g.minute<1140||g.minute>=1320){lastCareMinute=minute;return}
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
    if(hh()>=8&&hh()<19&&!O.holiday()){
      endCare();
      paint('careFilm','菜園の記録', '<div class="garden-film"><canvas id="careFilm"></canvas></div>'+tip(careLabel(mode)+'の様子です。今は配達に出ています。'),'garden');
      stopRoom=window.ShishiGarden.play($('#careFilm'),garden(),mode,()=>{stopRoom=null},()=>{});
      return;
    }
    if(dialog.open)dialog.close();
    dismiss();endCare();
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
  $('#awaySign').addEventListener('click',click);
  const cam=img('bg/play/18.webp');
  bar.innerHTML=button('home',icon(1)+'<span>今日の部屋</span>','lf-news')+button('work',img('room-poses/bike.webp')+'郵便局')+button('bank',img('bg/bank/0.webp')+'貯金箱')+button('snap',cam+'撮る')+button('guide',img('bg/play/19.webp')+'使い方','lf-guide-link');
  bar.classList.toggle('lf-new',!local('guide-v9',false));
  bar.innerHTML+=button('choices',img('mascot-face.webp')+'<span>今日の究極の二択<small aria-live="polite"></small></span><b>›</b>','choiceEntry');
  room.after(bar);document.body.append(dialog);
  const stand=document.createElement('button');
  stand.type='button';stand.id='lifeStand';stand.dataset.life='garden';room.append(stand);
  const mist=document.createElement('span');mist.id='lifeFog';room.append(mist);
  const skyArt=document.createElement('span');skyArt.id='lifeSky';room.append(skyArt);
  let page='',generation=0,pending=false,lastTick=0;
  const tip=t=>'<p class="lf-tip">'+t+'</p>';
  const tile=(key,n,a,b='')=>button(key,icon(n)+'<span>'+esc(a)+'<small>'+esc(b)+'</small></span><b>›</b>','lf-tile');
  function paint(key,title,body,parent='home'){

    if(page==='work')workController?.abort();
    if(page==='careFilm')endCare();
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
    try{await env.sync({[kind==='Harvest'||kind==='HomeStyle'?'sl'+kind:keyFor(kind)]:value});refreshed=Date.now();tick(true)}
    catch{throw Error('保存できませんでした。電波の良い所でもう一度お試しください')}
  }
  const P=window.Plush,J=window.Journeys;
  const vault=env.coinBucket&&P.vault(env.coinBucket);
  const trip=()=>J.state(day(),Date.now(),away);
  const debut=20807;
  let scene,sceneTimer;
  const seenTrip=()=>local('trip-day',-1);
  function dismiss(){
    clearTimeout(sceneTimer);
    scene?.remove();scene=null;room.classList.remove('showtime');
  }
  function onStage(content,auto=false){
    if(dialog.open)dialog.close();
    dismiss();endCare();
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
    if(t.day<debut)return onStage(actor('wave')+words('おでかけの準備中','午前中に旅の写真を見せるね。'));
    if(t.day===trip().day)save('trip-day',t.day);
    onStage(J.print(t)+words('おみやげ',t.souvenir+' '+t.item+'<br>'+t.line,button('passport','旅の記録 ›')),auto);
    if(auto)sceneTimer=setTimeout(dismiss,10500);
  }
  function passport(){
    const last=trip().day,total=Math.min(47,Math.max(0,last-debut+1));
    paint('passport','しし丸の旅',tip('１日１か所。帰ってくるまで行き先はひみつ。')+
      '<h3>'+total+' / 47 都道府県</h3><div class="journey-list">'+Array.from({length:total},(_,i)=>{
        const t=J.state(last-i,Infinity,away);
        return button('visit-'+t.day,'<span>'+t.souvenir+'</span>'+t.region+'<small>'+t.item+'</small>');
      }).join('')+'</div>');
  }
  const coinButton=document.createElement('button');
  coinButton.type='button';coinButton.id='coinVisit';coinButton.hidden=true;
  coinButton.innerHTML='<span aria-live="polite"></span><img src="bg/play/17.webp" alt="">';
  room.append(coinButton);
  const speech=coinButton.querySelector('span');
  let checked='',checking='',claiming=false,thanks=false,retryAfter=0;
  function hideCoin(){
    coinButton.hidden=true;
  }
  function positionCoin(){
    const rect=room.getBoundingClientRect();
    if(!rect.width)return;
    const others=['#roomPetImg img','#roomCompanion img','#snowGuest','#awaySign'].map($)
      .filter(el=>el&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')
      .map(el=>{const b=el.getBoundingClientRect();return [(b.left+b.width/2-rect.left)*100/rect.width,b.width*50/rect.width]});
    const gap=x=>Math.min(100,...others.map(([center,r])=>Math.abs(x-center)-r));
    const old=Number(coinButton.dataset.center);
    if(old&&gap(old)>9)return;
    const center=[23,77,49,16,84,33,67].sort((a,b)=>gap(b)-gap(a))[0];
    coinButton.dataset.center=center;
    coinButton.style.left=(center-9)+'%';
    speech.style.marginLeft=(Math.max(0,23-center)-Math.max(0,center-77))+'cqw';
  }
  function showOffer(){
    positionCoin();
    const amount=P.reward(coinButton.dataset.slot);
    coinButton.dataset.value=amount;
    coinButton.querySelector('img').src='bg/route/coin'+Object.keys(O.coins).indexOf(String(amount))+'.webp';
    speech.textContent=amount>3?O.coins[amount]+'！':'';
    coinButton.setAttribute('aria-label','コインを'+P.reward(coinButton.dataset.slot)+'枚拾う');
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
    if(checked===id){
      if(!coinButton.hidden)positionCoin();
      return;
    }
    if(checking===id||now<retryAfter)return;
    hideCoin();
    checking=id;
    try{
      const state=await vault.status(name);
      if(checking!==id||env.name()!==name||P.offer(Date.now(),away)!==slot||document.hidden)return;
      checked=id;
      if(state.earned.includes(slot))return;
      coinButton.dataset.slot=slot;
      showOffer();
      coinButton.hidden=false;
    }catch{retryAfter=Date.now()+30000}
    finally{if(checking===id)checking=''}
  }
  coinButton.addEventListener('click',async e=>{
    e.stopPropagation();
    if(claiming||thanks||coinButton.hidden||coinButton.disabled)return;
    const slot=coinButton.dataset.slot,name=env.name();
    if(checked!==name+'/'+slot)return hideCoin();
    claiming=true;speech.textContent='貯金中…';
    try{
      const won=await vault.claim(slot,name,away);
      updateBanks(true);
      speech.textContent=won?P.reward(slot)+'枚 貯金したよ':'受け取り済みだよ';
      if(won&&env.motion()){
        const drop=document.createElement('span');drop.className='bankDrop';drop.style.backgroundImage='url('+coinButton.querySelector('img').getAttribute('src')+')';room.append(drop);
        const left=Number(coinButton.dataset.center);
        drop.style.setProperty('--from',(left-45.5)+'cqw');
        setTimeout(()=>drop.remove(),1200);
      }
      thanks=true;coinButton.classList.toggle('won',won);
      setTimeout(()=>{hideCoin();coinButton.classList.remove('won');thanks=false},2050);
    }catch(err){speech.textContent=err.message==='また今度ね！'?err.message:'もう一度タップしてね'}
    finally{claiming=false}
  });
  const banks=document.createElement('button');
  banks.id='roomBanks';banks.type='button';banks.dataset.life='bank';
  banks.setAttribute('aria-label','貯金の合計を見る');
  banks.addEventListener('click',click);room.append(banks);
  const O=window.PostOffice;
  let ledger,game;
  let bankKey='',totals,bankTime=0,bankRequest=0,bankFailed=false;
  function syncSavings(){
    if(ledger){
      game=O.balance(ledger,Date.now());
      const style=O.selectedRoom(game.level,env.profile().slHomeStyle);
      if(room.dataset.style!==String(style||'')){
        room.dataset.style=String(style||'');
        room.style.setProperty('--interior','url('+O.rooms[style].src+')');
        if(style)room.style.setProperty('--dark-interior','url(bg/route/off'+(style+2)+'.webp)');
        else room.style.removeProperty('--dark-interior');
      }
    }
    if(page==='rooms'&&dialog.open&&game&&!bankFailed&&!purchasing&&shopKey!==shopState()){
      const top=dialog.scrollTop;
      roomPage();dialog.scrollTop=top;
    }
    if(page!=='bank'||!dialog.open)return;
    const progress=$('#bankProgress'),salary=$('#bankPay');
    if(!totals){progress.replaceChildren();salary.replaceChildren();delete progress.dataset.key;return}
    const pay=game,key=[...totals,pay.last,pay.tips,day(),game.level].join();
    if(progress.dataset.key===key)return;
    progress.dataset.key=key;
    const sum=game.cash;
    progress.innerHTML='<section class="bankJars">'+jar(totals[0])+
      '<div>使えるコイン<strong>'+sum.toLocaleString('ja-JP')+' 枚</strong><small>累計 '+game.gross+'枚 ・ 使用 '+game.spent+'枚</small></div>'+jar(totals[1])+'</section>';
    const coins=Array.from({length:pay.amount},(_,i)=>'<i style="--i:'+i+'"></i>').join('');
    salary.innerHTML='<div class="payLion">'+img('room-poses/till.webp')+coins+'</div><span>しし丸のお給料<small>'+
      (pay.amount?(pay.last===day()?'今日':'昨日')+'の19時に '+pay.amount+'枚 貯金したよ':'毎日19時に自動で貯金するよ')+'</small><small>チップも自動貯金　今日 '+pay.todayTips+'枚・累計 '+pay.tips+'枚</small></span>';
    $('#upgradeInfo').textContent=game.next?'次は「'+game.next.name+'」 ・ '+game.next.price+'枚':'すべての部屋を解放しました';
  }
  // The same clear glass at every stage. Logarithmic fill keeps small gaps subtle.
  const jarArt='bg/bank/0.webp';
  function jar(n){
    const count=n?Math.min(34,1+Math.floor(4*Math.log(1+n))):0;
    let pile='';
    for(let i=0;i<count;i++){
      const row=Math.floor(i/4),x=[31,53,42,64][i%4]+(row%2?1:-2),y=9+row*4.8+(i%3);
      pile+='<i style="left:'+x+'%;bottom:'+y+'%;rotate:'+(i*17%23-11)+'deg"></i>';
    }
    return '<span class="bankJar">'+img(jarArt)+pile+'</span>';
  }
  function renderBanks(){
    syncSavings();
    const view=$('#bankView');
    if(!view)return;
    if(!env.name()){view.innerHTML=tip('アルバム上部のベルから、自分の名前を決めてね。');return}
    const retry=bankFailed?tip(totals?'前回確認した貯金です。':'貯金を確認できませんでした。')+button('bank','もう一度読み込む','lf-soft'):'';
    if(!totals){view.innerHTML=retry||tip('貯金を確認しています…');return}
    view.innerHTML=retry;
  }
  async function updateBanks(force=false){
    if(!vault||document.hidden)return;
    const name=env.name(),partner=env.partner?.(),key=JSON.stringify([name,partner]);
    if(key!==bankKey){
      bankKey=key;bankTime=0;bankRequest++;totals=ledger=game=null;bankFailed=false;
      banks.replaceChildren();delete banks.dataset.counts;renderBanks();
    }
    if(!name||(!force&&Date.now()-bankTime<60000))return;
    const request=++bankRequest;
    bankTime=Date.now();
    try{
      const account=await vault.ledger(name,partner);
      const values=account.values;
      if(request!==bankRequest||name!==env.name())return;
      ledger=account;totals=values;bankFailed=false;
      const art=values.map(jar).join('');
      if(banks.dataset.counts!==values.join()){banks.innerHTML=art;banks.dataset.counts=values.join()}
    }catch{
      if(request!==bankRequest)return;
      bankFailed=true;bankTime=Date.now()-45000;
    }
    renderBanks();
  }
  function bankPage(){
    paint('bank','ふたりの貯金箱','<div id="bankProgress"></div><div id="bankView"></div><div id="bankPay"></div>'+
      button('rooms','<span>部屋を改装する<small id="upgradeInfo"></small></span>','lf-primary')+
      button('work','しし丸郵便局を見る','lf-soft')+
      '<div class="mint">'+Object.entries(O.coins).map(([n,name],i)=>'<span>'+img('bg/route/coin'+i+'.webp')+'<small>'+name.replace('のしし丸','').replace('ダイヤモンド','ダイヤ')+'</small>'+n+'枚</span>').join('')+'</div>'+
      button('coinGuide','コインの集め方を見る','lf-link'));
    updateBanks(true);renderBanks();
  }
  let roomTimer;
  function refreshRoom(){
    clearTimeout(roomTimer);
    roomTimer=setTimeout(async()=>{
      if(document.hidden)return;
      if(inFlight)await inFlight;
      if(purchasing||pending)return refreshRoom();
      refresh();
      updateBanks(true);
    },250);
  }
  window.addEventListener('online',refreshRoom);
  let workController,shopKey;
  const shopState=()=>[game.level,game.cash,room.dataset.style].join('/');

  function roomPage(){
    if(!game||bankFailed){bankPage();return notice('貯金の読み込み後にもう一度お試しください。')}
    shopKey=shopState();
    const selected=Number(room.dataset.style||0);
    paint('rooms','部屋の改装',
      '<div class="shopHead">使えるコイン　<strong>'+game.cash+' 枚</strong></div>'+
      tip('どちらかが選んだ部屋が、ふたりの画面に表示されます。<br>解放済みの部屋には無料で戻れます。')+
      O.rooms.map(({name,src,price},i)=>{
        const owned=i<=game.level,next=i===game.level+1,ready=next&&game.cash>=price;
        const label=selected===i?'使用中':owned?'切り替える':ready?'改装する':next?'あと'+(price-game.cash)+'枚':'未解放';
        const title='<span><small>Lv. '+(i+1)+'　'+(owned?'解放済み':price+'枚')+'</small>'+name+'</span>';
        return '<section class="house">'+img(src)+'<div>'+title+
          ((ready||owned&&selected!==i)?button((owned?'use-':'confirm-')+i,label):'<b>'+label+'</b>')+'</div></section>';
      }).join(''),'bank');
  }
  let purchasing=false;
  async function changeRoom(key){
    if(!game||purchasing)return;
    const id=Number(key.split('-')[1]),r=O.rooms[id];
    if(key.startsWith('use-')&&id<=game.level){
      if(page!=='rooms')return;
      const rev=generation;
      purchasing=true;
      const btn=dialog.querySelector('[data-life="'+key+'"]');
      btn.textContent='変更中…';
      try{
        await write('HomeStyle',{level:game.level,id});
        env.notifyRoomChange?.();
        if(rev===generation)dialog.close();
      }catch(err){
        if(rev===generation){btn.textContent='切り替える';btn.closest('.house').after($('#lifeMsg'));notice(err.message)}
      }finally{purchasing=false}
      return;
    }
    if(game.level+1!==id||game.cash<r.price||bankFailed)return bankPage();
    if(key.startsWith('confirm-')){
      return paint('confirm','改装の確認','<section class="house">'+img(r.src)+'<h3>'+r.name+'</h3></section>'+
        tip('ふたりの貯金から '+r.price+'枚 使います。<br>残り '+(game.cash-r.price)+'枚 ・ 配達手段は変わりません。')+
        button('buy-'+id,r.price+'枚で改装する','lf-primary')+button('rooms','やめる','lf-link'),'rooms');
    }
    if(page!=='confirm')return;
    const rev=generation;
    purchasing=true;
    try{
      notice('改装を確認しています…');
      const bought=await vault.upgrade(env.name(),env.partner?.(),id);
      if(bought)env.notifyRoomChange?.();
      await updateBanks(true);
      if(rev!==generation)return;
      if(!game||game.level<id||bankFailed)return bankPage();
      paint('finished',bought?'改装できました':'ふたりの部屋に追加済み',
        '<section class="house unveiled">'+img(r.src)+'<h3>'+r.name+'</h3></section>'+
        tip('使えるコイン　'+game.cash+'枚')+button('close','部屋を見に行く','lf-primary'),'rooms');
    }finally{purchasing=false}
  }
  function fleetPage(){
    if(!game)return bankPage();
    paint('fleet','配達手段',tip('累計 '+game.gross+'枚。改装に使った分も含みます。<br>新しい乗り物と手当は翌朝から。')+
      O.vehicles.map((name,i)=>'<div class="fleetItem">'+img(O.ride(i))+'<span>'+name+'<small>'+
        (i?'1日 ＋'+i+'枚':'基本給 1〜5枚')+'</small></span><b>'+
        (i===game.active?'使用中':i<=game.tier?(i>game.active?'明日から':'解放済み'):'累計 '+O.limits[i]+'枚')+'</b></div>').join(''),'work');
  }
  // Rain is drawn in street coordinates, so rings stay on the pavement as the camera moves.
  function rainyStreet(canvas){
    const ctx=canvas.getContext('2d'),road=new Image(),spray=new Image();
    road.src='bg/route/wet.webp';spray.src='bg/route/splash.webp';
    // Work in the artwork's coordinate space with a smaller mobile backing store.
    const w=762,h=506,ground=382;
    ctx.scale(canvas.width/w,canvas.height/h);
    const reflections=new WeakMap();
    function reflection(img){
      const old=reflections.get(img);
      if(old?.src===img.src)return old.layer;
      const layer=document.createElement('canvas');
      layer.width=381;layer.height=62;
      const c=layer.getContext('2d');
      c.translate(0,62);c.scale(1,-1);
      c.drawImage(img,0,126*img.naturalHeight/h,img.naturalWidth,248*img.naturalHeight/h,0,0,381,62);
      reflections.set(img,{src:img.src,layer});
      return layer;
    }
    const drops=Array.from({length:176},()=>{
      const depth=Math.random(),speed=570+depth*670;
      return {x:Math.random()*w,y:ground+10+depth*110,v:speed,
        start:Math.random()*2,period:.95+Math.random()*.55,
        length:8+depth*24,width:1+depth*1.8,alpha:.21+depth*.41};
    });
    let last=-Infinity,foot,lastStep;
    function splash(x,y,width,age){
      const i=Math.floor(age*24);
      if(i<0||i>=6||!spray.naturalWidth)return;
      ctx.globalAlpha=.86;
      ctx.drawImage(spray,(i%3)*192,Math.floor(i/3)*96,192,96,x-width/2,y-width*.44,width,width/2);
    }
    return (motion,code,block,pan,houses,step)=>{
      const time=motion?performance.now()/1000:0;
      if(motion&&time-last<.031)return;
      last=time;
      const offset=(block+pan)*w;
      ctx.clearRect(0,0,w,h);
      ctx.globalAlpha=.92;
      if(road.naturalWidth)for(let i=0;i<2;i++){
        ctx.save();ctx.translate((i-pan)*w,ground);
        if((block+i)%2){ctx.translate(w,0);ctx.scale(-1,1)}
        ctx.drawImage(road,0,0,w+1,h-ground);ctx.restore();
      }
      // Reflect the actual two facades in broken horizontal bands.
      for(let i=0;i<2;i++){
        const img=houses[i];
        if(!img.complete||!img.naturalWidth||(!pan&&i))continue;
        const layer=reflection(img);
        for(let y=0;y<h-ground;y+=8){
          ctx.globalAlpha=.27*(1-y/155);
          const drift=Math.sin(y*2.7+time*3)*4+Math.sin(y*.59-time*4)*3;
          ctx.drawImage(layer,0,y/2,381,4,(i-pan)*w+drift,ground+y,w,8);
        }
      }
      const count=code<60?72:[65,67,82,95,96,99].includes(code)?176:118;
      const wind=.11+.052*Math.sin(time*1.4)+.024*Math.sin(time*3.7);
      ctx.strokeStyle='#e2f5ff';ctx.lineCap='round';
      for(let i=0;i<count;i++){
        const d=drops[i],cycle=(time+d.start)/d.period,n=Math.floor(cycle);
        const age=(cycle-n)*d.period-.9;
        const dx=d.x+n*293.7-offset;
        const x=dx-w*Math.floor(dx/w);
        if(age<0){
          const y=d.y+age*d.v;
          if(y<0)continue;
          const head=(x+(d.y-y)*wind)%w;
          ctx.globalAlpha=d.alpha;ctx.lineWidth=d.width;
          ctx.beginPath();ctx.moveTo(head,y);ctx.lineTo(head+d.length*wind,y-d.length);ctx.stroke();
        }else if(age<.47){
          const radius=2+age*d.width*21;
          ctx.globalAlpha=.68*(1-age/.47);ctx.lineWidth=1.45;
          ctx.beginPath();ctx.ellipse(x,d.y,radius,radius*.23,0,0,Math.PI*2);ctx.stroke();
          if(i%5===0)splash(x,d.y,15+d.width*7,age);
        }
      }
      if(motion&&step!==null&&step!==lastStep&&lastStep!=null){
        foot={x:offset+w*.60,at:time};
      }
      lastStep=step;
      if(foot&&motion)splash(foot.x-offset,h*.944,79,time-foot.at);
      ctx.globalAlpha=1;
    };
  }
  function sprite(el,n,rows){
    el.style.backgroundPosition=(n%4*100/3)+'% '+(Math.floor(n/4)*100/(rows-1))+'%';
  }
  // One persistent surface for both atlas frames and individual poses. Never
  // clear it while the next image is in flight or if the request fails.
  function courierPainter(canvas){
    const ctx=canvas.getContext('2d'),images=new Map(),sheet='bg/route/delivery.webp';
    let painted='';
    ctx.globalCompositeOperation='copy';
    function ready(src){
      if(!images.has(src)){
        const img=new Image();
        images.set(src,null);
        img.src=src;
        img.decode().then(()=>images.set(src,img)).catch(()=>{
          setTimeout(()=>images.delete(src),3000);
        });
      }
      return images.get(src);
    }
    ready(sheet);
    ready('room-poses/sort.webp');
    ready('room-poses/map.webp');
    return (cell,pose,tier)=>{
      const src=pose.startsWith('rare')?'bg/life/'+pose+'.webp':pose==='ride'?O.ride(tier):
        pose==='walk'||pose==='leave'?O.ride(0):'room-poses/'+pose+'.webp';
      const atlas=cell>=0&&ready(sheet);
      const img=atlas||ready(src);
      if(!img)return;
      const key=atlas?cell:src;
      if(key===painted)return;
      const sw=atlas?256:img.naturalWidth,sh=atlas?256:img.naturalHeight;
      const scale=Math.min(canvas.width/sw,canvas.height/sh);
      const w=sw*scale,h=sh*scale;
      ctx.drawImage(img,atlas?cell%3*sw:0,atlas?Math.floor(cell/3)*sh:0,sw,sh,
        (canvas.width-w)/2,canvas.height-h,w,h);
      painted=key;
    };
  }
  function workPage(replay=false){
    if(O.holiday())return paint('work','しし丸郵便局',
      '<section class="lf-daily" id="holidayCard"><small>12月29日 〜 1月3日</small>'+
      img('room-poses/newyear/tea.webp')+'<h3>お正月休み</h3><p>今はおうちでひと休み。<br>1月4日の朝8時から、また配達に行くよ！</p></section>'+
      tip('お休み中も19時に基本給が貯まります。<br>配達手当とチップはお休みです。')+button('bank','貯金箱を見る','lf-soft'));
    const receipt=replay==='tip'?game?.lastTip:null;
    if(replay==='tip'&&!receipt)return workPage();
    const started=performance.now();
    paint('work','しし丸郵便局',
      '<div id="dispatch"><div id="street"><div class="streetscape" aria-hidden="true"><img alt=""><img alt=""><i></i></div><canvas id="streetRain" width="600" height="398" hidden aria-hidden="true"></canvas><span id="district"></span><div id="neighbor" hidden><i class="resident"></i><i class="postalItem" hidden></i></div><div id="greeting" hidden></div><div id="windfall" hidden></div><div id="courier" role="img" aria-label="配達するしし丸" hidden><canvas width="500" height="340"></canvas></div></div>'+
      '<div class="report"><div id="waybill" hidden><div><i class="postalItem"></i><span><small>お届けもの</small><strong id="mailName"></strong></span></div>'+
      '<div><i class="resident"></i><span><small id="receiver"></small><strong id="destination"></strong></span></div></div>'+
      '<div id="quote"></div></div></div>'+
      '<div id="round"></div>'+button(replay?'work':'revisit','','lf-link roundReplay')+
      '<div class="postLinks">'+button('fleet','<span id="vehicle"></span>','lf-soft')+button('bank','貯金箱・改装','lf-primary')+'</div>');
    updateBanks(true);
    const rev=generation,street=$('#street'),courier=$('#courier');
    const neighbor=$('#neighbor'),parcel=neighbor.lastElementChild;
    const strip=street.querySelector('.streetscape');
    let [oldHouse,newHouse]=strip.querySelectorAll('img');
    const paintCourier=courierPainter(courier.firstElementChild);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const controller=workController=new AbortController();
    const rainCanvas=$('#streetRain');
    let timer,raf,lastPan,drawRain;
    function stop(){clearTimeout(timer);cancelAnimationFrame(raf)}
    controller.signal.addEventListener('abort',stop,{once:true});
    function resume(){stop();frame()}
    document.addEventListener('visibilitychange',resume,{signal:controller.signal});
    reduced.addEventListener('change',resume,{signal:controller.signal});
    function frame(){
      if(rev!==generation||!dialog.open||document.hidden)return;
      const now=Date.now(),today=day();
      // Replay a completed round at 3x, without touching the clock used for payouts.
      if(O.holiday(today))return workPage();
      let replayDay=today-(replay&&hh()<8?1:0);
      while(O.holiday(replayDay))replayDay--;
      const offset=(replayDay*17)%180;
      const replayStart=(replayDay*1440-60+offset)*60000;
      const tier=(replay&&replayDay<today?game?.previous:game?.active)||0;
      const actual=O.route(now,tier);
      const elapsed=performance.now()-started;
      if(receipt?(elapsed>13000||today!==game?.day):(replay&&actual.live))return workPage();
      const r=receipt?O.route(receipt.at-6500+elapsed,tier):replay?O.route(replayStart+elapsed*3,tier):actual;
      const visit=r.live&&r.customer&&r.phase>=.49&&r.phase<.86;
      const received=visit&&r.phase>=.606;
      const reward=!!(visit&&r.tip&&r.phase>=.65);
      if(!replay&&reward&&ledger&&game?.lastTip?.idx!==r.idx)syncSavings();
      const {live,pose,town,progress:p}=r,motion=!reduced.matches;
      const {block,pan,left,right,travel}=O.streetView(r,motion);
      const rain=live&&room.classList.contains('wx-rain'),dusk=hh()>=17;
      const key=[live,r.done,town,r.idx,pose,r.day,tier,block,visit,received,reward,r.phase>=.80,game?.gross,bankFailed,rain,dusk].join('/');
      if(street.dataset.key!==key){
        street.dataset.key=key;
        // Keep the decoded house on screen. Only recycle the one that scrolled off.
        if(newHouse.getAttribute('src')==='bg/route/town'+left+'.webp'){
          strip.insertBefore(newHouse,oldHouse);
          [oldHouse,newHouse]=[newHouse,oldHouse];
        }
        for(const [el,id] of [[oldHouse,left],[newHouse,right]]){
          const src='bg/route/town'+id+'.webp';
          if(el.getAttribute('src')!==src)el.src=src;
        }
        street.dataset.light=live?(dusk?'dusk':'day'):'rest';
        street.classList.toggle('raining',rain);
        rainCanvas.hidden=!rain;
        if(rain&&!drawRain)drawRain=rainyStreet(rainCanvas);
        const delivery=live&&r.delivery;
        $('#district').textContent=(replay?'再生中　':'')+(live?r.title:r.done?'本日の配達終了':'勤務前');
        const link=$('.roundReplay');
        link.hidden=!replay&&actual.live;
        link.textContent=replay?'現在の様子に戻る':(actual.done?'今日':'昨日')+'の配達を見返す　▷';
        $('#waybill').hidden=!delivery;
        if(delivery){
          $('#mailName').textContent=r.item;
          $('#destination').textContent=r.place;
          $('#receiver').textContent=r.name+' 宛て';
          sprite($('#waybill .postalItem'),r.icon,5);
          sprite($('#waybill .resident'),r.guest,8);
        }
        neighbor.hidden=!visit;
        parcel.hidden=!received;
        const speech=$('#greeting');
        speech.hidden=!visit||r.phase>=.8;
        if(visit){
          sprite(neighbor.firstElementChild,r.guest,8);
          sprite(parcel,r.icon,5);
          speech.textContent=reward?'お礼のチップだよ！':received?r.reply:r.greeting;
        }
        const gift=$('#windfall');
        gift.hidden=!reward;
        if(reward)gift.textContent='＋'+r.tip+'枚';
        const after=visit&&r.phase>=.74;
        const narration=after?(reward?'チップはふたりの貯金箱に入れたよ。':r.detail):r.say;
        $('#quote').textContent=live?narration:r.done?'配達を終えて、おうちに帰りました。':'朝8時に郵便局を出発します。';
        const pay=replay?'再生中は貯金が増えません':game?(r.done?'19時に '+game.amount+'枚 入金済み':'19時のお給料　基本給 1〜5枚 ＋ 手当 '+game.bonus+'枚'):'';
        $('#round').innerHTML='<div><span>'+(replay?'配達の記録':'今日の配達')+'</span><b>'+r.delivered+' / '+r.count+' 件</b></div>'+
          '<progress aria-label="配達の進み具合" max="'+r.count+'" value="'+r.delivered+'"></progress>'+
          '<div class="tipLine"><span class="tipSum"><i class="postalItem"></i>今日のチップ</span>'+
          (!replay&&game?.lastTip?button('tipReplay','見返す ▷','tipReplay'):'')+
          '<b>'+(game?game.todayTips+' 枚':'確認中')+'</b></div>'+
          '<small>'+(bankFailed?'前回の記録を表示中':pay||'貯金箱で名前を確認してね')+'</small>';
        const next=game&&O.limits[game.tier+1];
        $('#vehicle').innerHTML=O.vehicles[tier]+'　›<small>'+(game&&game.tier>game.active?'明日から'+O.vehicles[game.tier]:next?'あと'+(next-game.gross)+'枚で'+O.vehicles[game.tier+1]:'配達手段を見る')+'</small>';
      }
      const ride=pose==='ride',approach=pose==='carry'||pose==='walk',leave=pose==='leave';
      const u=motion?p:.5;
      if(pan!==lastPan){
        lastPan=pan;
        strip.lastElementChild.style.opacity=String(Math.min(1,pan*12,(1-pan)*12));
        strip.style.transform='translate3d('+(-pan*100)+'%,0,0)';
      }
      if(courier.hidden===live)courier.hidden=!live;
      if(live){
        // One fixed, clipped texture. Move the camera and actor without laying out the street.
        const walking=leave||approach||(ride&&!tier);
        let x=54,step=null;
        if(visit){
          // Start behind the threshold, walk down to the courier, then return.
          const t=motion?Math.min(1,(r.phase-.49)/.075,(.86-r.phase)/.065):1;
          const f=Math.max(0,t),bounce=Math.abs(Math.sin(f*3*Math.PI));
          neighbor.style.left=(r.door+(79-r.door)*f-pan*100)+'%';
          neighbor.style.bottom=(26-19*f+bounce*1.5)+'%';
          neighbor.style.transform='translateX(-50%) scale('+(.48+.52*f)+')';
          neighbor.style.opacity=String(Math.min(1,f*4));
          if(received&&motion){
            const pass=Math.min(1,(r.phase-.606)/.033);
            parcel.style.transform='translateX('+(-80*(1-pass))+'%) rotate('+(-9*pass)+'deg)';
          }else parcel.style.transform='';
        }
        let y=0,scale=1,angle=0,cell=-1;
        if(walking){
          // Tie each footfall to distance covered, including the street moving underfoot.
          const stride=(motion?travel:0)*(ride?16:6);
          if(travel<1)step=Math.floor(stride+.5);
          const lift=Math.sin(stride*Math.PI);
          cell=approach&&r.box?[1,0,1,2][Math.floor(stride*2)%4]:9+(Math.floor(stride*4)+2)%8;
          if(approach&&travel===1)cell=r.box?3:6;
          if(motion){y=lift*lift*1.65;angle=2.1*lift}
        }else if(ride){
          if(tier>=5){const lift=motion?Math.sin(Math.PI*travel):1;y=37*lift;scale=1-.30*lift}
          else if(tier>=2)scale=.86;
          if(motion)angle=Math.sin(r.sec*5)*1.2;
        }else if(pose==='letter'||pose==='box'){
          // Read, reach, release, then bow. The item is part of the drawing.
          cell=u<.21?(r.box?3:6):u<.60?(r.box?4:7):u<.81?5:8;
          if(motion){
            x+=3*Math.sin(Math.PI*u);
            angle=u<.81?-3*Math.sin(Math.PI*2*u):5*Math.sin(Math.PI*(u-.81)/.19);
          }
        }
        if(rain)drawRain(motion,env.weather()?.code??61,block,pan,[oldHouse,newHouse],step);
        paintCourier(cell,pose,tier);
        const act=walking?'walk':ride?'drive':pose;
        if(courier.dataset.act!==act)courier.dataset.act=act;
        courier.style.transform='translate3d('+(x-50)+'%,'+(-y)+'%,0) scale('+scale+') rotate('+angle+'deg)';
      }
      if(live&&motion&&(visit||rain||ride||approach||leave||pose==='letter'||pose==='box'))raf=requestAnimationFrame(frame);
      else timer=setTimeout(frame,live?100:800);
    }
    frame();
  }
  // Keep the order stable so earlier answers still refer to the original questions.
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
  // Keep the old rotation intact for dates already played.
  const holidayQuestions=[
    ['今年最後のデート。|使えるのはあと３時間。',['初デートの店に|もう一度行く','ふたりの歩みを振り返りたい'],['初めての街を|ふたりで歩く','新しい思い出を増やしたい'],'初めて会った日のこと、何を覚えてる？'],
    ['今年の写真を１枚だけ|部屋に飾るなら？',['一番笑った日の|変顔の写真','見るたびに笑いたい'],['一番おしゃれな|記念日の写真','特別な日を大切にしたい'],'実際にししログから１枚ずつ選んでみよう！'],
    ['ふたりで年を越すなら？',['夜更かしして|０時に乾杯','年が変わる瞬間を一緒に祝いたい'],['早く寝て|初日の出を見る','新しい朝を一緒に迎えたい'],'年が明けたら最初に何て言う？'],
    ['初詣でひとつだけ|願いが叶うなら？',['毎月ふたりで|旅行に行ける','ふたりで冒険したい'],['毎日ふたりで|夕飯を食べられる','一緒に過ごす日常が好き'],'今年ふたりで行きたい場所はどこ？'],
    ['ふたりでお年玉１万円。|全部使うなら？',['今日の夕飯を|豪華にする','今この瞬間を楽しみたい'],['おそろいの|食器を買う','思い出を形に残したい'],'おそろいにするなら何色がいい？'],
    ['お休みの最終日。|どっちで締めくくる？',['朝から遠出して|雪見温泉へ','最後まで特別な時間を過ごしたい'],['こたつで一日中|映画を見る','気を抜ける時間が心地いい'],'一緒にもう一度見たい映画はある？']
  ];
  const firstHoliday=Date.UTC(2026,11,29)/86400000;
  // Start the expanded rotation after the six seasonal questions.
  const rotation=pairs.concat([
    ['１年間、デートで行けるのは？',['お気に入りの店|何度でも通える','いつもの場所で安心したい'],['初めての店だけ|毎回開拓する','新しい発見を一緒に楽しみたい'],'また行きたいお店を一つずつ教えて。'],
    ['遠距離になったら、|どちらかひとつだけ。',['毎日５分|電話できる','毎日声を聞くと安心する'],['毎週１回|１時間話せる','ゆっくり話に耳を傾けたい'],'電話で一番聞きたい言葉は？'],
    ['旅の最終日。帰りの電車まで|あと１時間なら？',['行列の名物を|食べに行く','最後まで旅を味わいたい'],['駅のカフェで|写真を見返す','思い出を一緒に振り返りたい'],'旅先でまた食べたいものは？'],
    ['ふたりで１週間だけ|入れ替われるなら？',['相手の仕事を|体験する','頑張っていることを知りたい'],['相手の趣味に|没頭する','好きなものを一緒に楽しみたい'],'一日だけ教え合うなら何を教える？'],
    ['一生無料になるなら？',['ふたりの外食代|ただし近所だけ','日々の楽しみを増やしたい'],['ふたりの航空券|ただし年１回','特別な冒険を楽しみにしたい'],'明日から使えるならどこに行く？'],
    ['次の誕生日。もらうなら？',['欲しかった物|手紙はなし','好みを覚えていてほしい'],['手書きの長い手紙|贈り物はなし','気持ちを言葉で受け取りたい'],'昔もらって今も大切にしているものは？'],
    ['ふたりの家に１部屋だけ|増やせるなら？',['大画面で観る|映画館','一緒に物語に浸りたい'],['星を眺められる|露天風呂','静かにくつろぎたい'],'その部屋で過ごす最初の夜は何をする？'],
    ['けんかのあと、仲直りの|きっかけにするなら？',['その場で話す|夜更かし覚悟','今日のうちに安心したい'],['一晩寝てから|朝食を一緒に作る','気持ちを整えて向き合いたい'],'どんな一言なら話し始めやすい？'],
    ['10年後のふたりから|届くならどっち？',['ある日の暮らしを|写した動画１分','未来の日常をのぞいてみたい'],['今のふたりへの|助言ひとつ','これからの選択に生かしたい'],'未来のふたりに今伝えたいことは？'],
    ['次のデート、どっちを選ぶ？',['行き先は秘密で|全部任せる','予想外の楽しみが好き'],['相手の希望を聞き|全部自分で決める','喜ぶ顔を想像するのが好き'],'秘密のデートなら何を着て行きたい？']
  ]);
  const questionFor=d=>d<firstHoliday?pairs[d%pairs.length]:
    holidayQuestions[d-firstHoliday]||rotation[(d-firstHoliday-6+pairs.length)%rotation.length];
  // One character per day, newest first. Keep the legacy day/pick for older phones.
  function pickAt(row,d){
    if(!Number.isInteger(row?.day)||row.day<d||row.day-d>=366)return;
    const pick=row.day===d?row.pick:row.past?.[row.day-d-1];
    if(pick===0||pick==='0')return 0;
    if(pick===1||pick==='1')return 1;
  }
  function recordChoice(row,d,pick){
    const past=Array.from({length:365},(_,i)=>pickAt(row,d-i-1)??'-').join('').replace(/-+$/,'');
    return {day:d,pick,past};
  }
  function answers(d=day()){
    const mine={pick:pickAt(env.profile()[keyFor('ChoiceV2')],d)},picked=mine.pick!==undefined;
    const peer=peers('ChoiceV2').find(v=>pickAt(v,d)!==undefined);
    const other=peer&&picked?{pick:pickAt(peer,d)}:null;
    return {d,mine,picked,other,ready:!!peer,both:!!other};
  }
  function shishiLine({picked,ready,both}){
    return both?'ふたりの答えがそろったよ！':ready?'相手が選んだよ。きみはどっち？':picked?'選んでくれてありがとう。相手の答えを待とうね':'今日のお題が届いたよ。どっちにする？';
  }
  function daily(){
    const state=answers(),{d,mine,other,picked,both}=state;
    const [question,a,b,prompt]=questionFor(d),options=[a,b];
    const cards=options.map(([label],i)=>{
      const tag=!picked?'':mine.pick===i?both&&other.pick===i?'ふたり':'自分':both&&other.pick===i?'相手':'';
      const face='<span class="lf-letter">'+(i?'B':'A')+'</span><strong>'+label.replace('|','<br>')+'</strong>';
      return picked?'<div class="answer '+(tag?'chosen':'')+'">'+face+'<small>'+tag+'</small></div>':
        button('pick-'+d+'-'+i,face,'answer');
    }).join('');
    let result='<p>'+img('mascot-face.webp')+shishiLine(state)+'</p>';
    if(both){
      const thought=(who,pick)=>'<p><b>'+who+'</b><span>'+options[pick][1]+'</span></p>';
      const reading=mine.pick===other.pick?thought('ふたり',mine.pick):thought('自分',mine.pick)+thought('相手',other.pick);
      result='<div class="lf-insight"><b>'+(mine.pick===other.pick?'同じ答えだね！':'それぞれの理由、聞いてみよう')+'</b>'+reading+'<p>'+img('mascot-face.webp')+prompt+'</p></div>';
    }
    return {d,both,html:'<small>今日の究極の二択</small><h3>'+question.replace('|','<br>')+'</h3><div class="answers">'+cards+'</div>'+result};
  }
  let homeKey='',choiceKey='';
  function dashboardKey(g){
    const {d,picked,mine,other,ready}=answers();
    return [g.key,trip().day,d,picked?mine.pick:'',ready,other?.pick].join('|');
  }
  function choicePage(){
    const today=daily(),stamp=date(today.d);
    choiceKey=dashboardKey(garden());
    if(today.both)save('choice-v2-result-day',today.d);
    paint('choices',Number(stamp.slice(5,7))+'月'+Number(stamp.slice(8))+'日の二択',
      '<section class="lf-daily" aria-live="polite">'+today.html+'</section>'+
      button('history','ふたりの回答履歴　›','lf-soft')+
      tip('毎日、日本時間の午前0時に新しいお題が届きます。<br>相手の答えは、ふたりが選ぶまで秘密です。'));
  }
  function historyPage(){
    const rows=[];
    let count=0,same=0;
    const today=day();
    for(let d=today;d>today-366;d--){
      const {mine,other,picked,both}=answers(d);
      if(!picked)continue;
      const [q,a,b,prompt]=questionFor(d);
      const label=i=>(i?'B　':'A　')+[a,b][i][0].replace('|','');
      const match=both&&mine.pick===other.pick;
      if(both)count++;
      if(match)same++;
      rows.push('<details class="choiceRow"><summary><small>'+date(d).replaceAll('-','.')+'　'+(match?'ふたり同じ':both?'別々の答え':'自分の回答')+'</small>'+q.replace('|','')+'</summary>'+
        '<p>自分　'+label(mine.pick)+'</p>'+(both?'<p>相手　'+label(other.pick)+'</p><p>'+prompt+'</p>':'')+'</details>');
    }
    paint('history','ふたりの回答履歴',
      (rows.length?'<div class="choiceCount">答え合わせ '+count+' 回　・　同じ答え '+same+' 回</div>'+rows.join(''):
      tip('まだ回答がないよ。<br>今日の二択から始めてみよう！'))+
      button('choices','今日の二択へ','lf-soft')+tip('自分が回答した日を直近366日分表示します。<br>ふたりが答えた日は、相手の答えも見られます。'),'choices');
  }
  function story(){
    const g=garden(),ev=occasion(day()),today=daily();
    if(today.both&&local('choice-v2-result-day',null)!==today.d)save('choice-v2-result-day',today.d);
    gardenKey=g.key;homeKey=dashboardKey(g);
    const card=(key,art,title,caption)=>button(key,art+'<span>'+title+'<small>'+esc(caption)+'</small></span>','lf-place');
    paint('home','今日の部屋',
      '<section class="lf-daily" aria-live="polite">'+today.html+'</section>'+
      button('history','ふたりの回答履歴　›','lf-link')+
      '<div class="lf-places">'+card('garden',img(g.src),'菜園・'+(g.weekday+1)+'日目',g.stage===11?g.name:g.title)+
      card('bank',img('bg/bank/0.webp'),'貯金箱','合計を見る')+card('journey',icon(13),'おでかけ',trip().ready?'旅の写真を見る':trip().day<debut?'朝に出発':'昨日の旅を見る')+
      card('book',icon(6),'観察アルバム','この端末だけ')+'</div>'+
      (ev&&ev!==festivals[date(day()).slice(5)]?tile('event',ev[1],ev[0],'今日の記念切手'):'')+
      '<div class="lf-tools">'+button('snap','撮る')+button('celestial','今日の天体')+button('settings','お祝い設定')+button('guide','使い方')+'</div>');
  }
  // Use the same action keys and illustrations as the controls in the room.
  function guide(){
    bar.classList.remove('lf-new');save('guide-v9',true);
    const topic=(art,title,sub,steps,note,action,label,id='')=>
      '<details class="rg-topic"'+(id?' id="'+id+'"':'')+'><summary>'+art+'<span>'+title+'<small>'+sub+'</small></span></summary>'+
      '<div class="rg-detail"><ol>'+steps.map(step=>'<li>'+step.replace(/「[^」]+」/g,word=>'<span>'+word+'</span>')+'</li>').join('')+'</ol>'+
      (note?'<p>'+note+'</p>':'')+(action?button(action,label,'rg-go'):'')+'</div></details>';
    const group=(title,body)=>'<section class="rg-group"><h3>'+title+'</h3>'+body+'</section>';
    const intro='<section class="rg-welcome">'+img('bg/room-guide.webp')+
      '<h3>しし丸の部屋へようこそ</h3>'+
      '<p>時間や天気で、部屋の様子が変わります。<br>'+(O.holiday()?'1月3日まではお正月休み。<br>昼間は羽織袴のしし丸に会えます。':'朝8時から夜7時までは「郵便局」で、<br>しし丸の仕事をのぞいてみましょう。')+'</p>'+
      button('close','部屋に戻る','rg-go')+'</section>';
    const start=group('部屋でできること',
      topic(img('room-poses/bike.webp'),'配達を見に行く','通常 8時〜19時 ・ 日本時間',[
        'ラグの上の「配達中」の看板か、部屋の下の「郵便局」をタップ。32軒を毎日違う順番で回ります。',
        '写真の下に、届ける品物とお届け先が並びます。玄関からお客さんが顔を出したら、受け取ったときのひとことにも注目。',
        'たまにお礼のチップが1〜2枚、ふたりの貯金に入ります。アプリを閉じていても大丈夫。「今日のチップ」の横の「見返す」で、直近の場面をもう一度見られます。',
        'ふたりの累計が50枚になると翌朝から自転車で出発。乗り物が変わると配達が速くなり、手当も増えます。'
      ],'勤務時間外は配達の記録を早送りで見返せます。','work','郵便局へ')+
      topic(img('bg/route/home1.webp'),'部屋を改装する','貯金箱から新しい部屋へ',[
        '「貯金箱」から「部屋を改装する」を開きます。最初の改装は25枚。写真と価格を確認して購入します。',
        'ふたりの残高から一度だけ引かれ、ふたりとも使えるようになります。乗り物を決める累計は減りません。',
        'どちらかが改装したり「切り替える」を押したりすると、ふたりとも同じ部屋になります。購入済みの部屋には何度でも無料で戻れます。'
      ],'','bank','貯金箱へ')+
      topic(img('room-poses/wave.webp'),'しし丸に話しかける','部屋の中でタップできる場所',[
        'しし丸や遊びに来た子をタップすると、ひとこと話してくれます。',
        '左の窓をタップすると、しし丸が外の様子を教えてくれます。右の赤いポストからは「おてがみ」を開けます。'
      ],'朝8時から夜7時までは郵便屋さん。配達中は留守にします。夜10時から朝5時まではおやすみです。')+
      topic(img('bg/play/17.webp'),'コインを拾う','部屋にコインが現れたらタップ',[
        'コインは1日6回、20分ずつ現れます。タップすると自分の瓶に入ります。',
        '銅は1枚、銀は3枚、金は5枚、虹色は10枚。ダイヤモンドは30枚、伝説のしし丸コインは100枚！',
        'ふたりとも同じ時間に1回ずつ拾えます。先に拾っても相手の分は残ります。'
      ],'見つけたときだけで大丈夫。開かなかった日も、しし丸がお給料を貯めてくれます。',null,null,'rg-coins')+
      topic(img('bg/bank/0.webp'),'ふたりの貯金箱','棚の左が自分、右が相手',[
        '棚に並ぶガラス瓶の中に、少しずつコインが積もります。どちらのスマホでも、自分の瓶が左に見えます。',
        '毎日19時に基本給1〜5枚を貯金します。12月29日〜1月3日は正月休み。仕事の日は乗り物や配達に応じた手当もつきます。',
        'お給料はふたりの瓶とは別の貯金です。アプリを開かなかった日も貯まるので、受け取る操作はいりません。'
      ],'棚の瓶か「貯金箱」をタップすると、ふたりのコインとお給料、チップを合わせた枚数がわかります。','bank','貯金箱を見る')+
      topic(cam,'部屋を撮る','お気に入りの瞬間をミニチェキに',[
        '部屋の下の「撮る」をタップ。その瞬間の部屋がミニチェキになります。',
        '「この端末に残す」を押すと、「今日の部屋」の「観察アルバム」で見返せます。',
        'スマホの写真に保存したいときは「画像を共有・保存」を使います。'
      ],'観察アルバムはこの端末専用です。ふたりの写真アルバムには追加されません。','book','観察アルバムを見る'));
    const dailyGuide=group('「今日の部屋」を開いたら',
      topic(img('bg/play/19.webp'),'ふたりで二択に答える','答えはふたりが選んでから',[
        '部屋の下の「今日の究極の二択」を開き、AかBを選んで「決定する」をタップ。決定までは選び直せます。',
        '相手が選ぶと、部屋の下でしし丸がお知らせ。ふたりが選ぶと答えが並びます。「ふたりの回答履歴」で日付をタップすると見返せます。'
      ],'お題は毎日、日本時間の午前0時に変わります。','choices','今日の二択を開く')+
      topic(img('bg/garden/plant2.webp'),'菜園をのぞく','月曜に種まき、日曜に収穫',[
        '「菜園」をタップすると、今日までの成長がわかります。棚の左の鉢からも開けます。',
        '水やりはしし丸におまかせ。何が育つかは、収穫までのお楽しみです。',
        '日曜の朝8時10分から「ふたりの分を収穫する」を押せます。ひとりが収穫すると、ふたりの棚に収穫かごが飾られます。'
      ],'収穫を忘れても、日曜の夕方6時10分にしし丸が摘んでくれます。','garden','菜園を見る')+
      topic(icon(13),'旅の写真を見る','しし丸のおでかけ',[
        '午前中のお楽しみ。「おでかけ」を開いて、今日の旅先とおみやげを見てみましょう。',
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
    const scroller=dialog.querySelector('.lf-scroll');
    scroller.scrollTop=0;
    for(const [i,detail] of dialog.querySelectorAll('.rg-topic').entries()){
      const image=detail.querySelector('summary img');
      // A missing icon must not collapse the column or move the title.
      function fallback(){
        const badge=document.createElement('b');
        badge.className='rg-fallback';
        badge.setAttribute('aria-hidden','true');
        badge.textContent=String(i+1).padStart(2,'0');
        image.replaceWith(badge);
      }
      image.addEventListener('error',fallback,{once:true});
      if(image.complete&&!image.naturalWidth)fallback();
      detail.addEventListener('toggle',()=>{
        if(!detail.open||!detail.isConnected)return;
        const bounds=scroller.getBoundingClientRect();
        const top=bounds.top+8;
        const rect=detail.getBoundingClientRect();
        if(rect.bottom>bounds.bottom||rect.top<top)scroller.scrollTop+=rect.top-top;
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
    const style=Number(room.dataset.style||0),awayNow=room.classList.contains('away');
    const off=style?style+2:{day:0,evening:1,night:2}[night];
    const backdrop=awayNow?'bg/route/off'+off+'.webp':style?O.rooms[style].src:'bg/post-'+night+'.webp';
    layer(backdrop,0,0,1120,482);
    for(const c of room.querySelectorAll('.roomWin canvas:not([hidden])')){
      const clone=document.createElement('canvas');clone.width=c.width;clone.height=c.height;
      clone.getContext('2d').drawImage(c,0,0);copy(c,clone);
    }
    for(const el of room.querySelectorAll('#roomBanks img,#roomTree,.holidayDecor,#roomShelf .celestial'))copy(el,el.src);
    for(const el of banks.querySelectorAll('i'))copy(el,'bg/play/17.webp');
    const shelf=$('#roomShelf').getBoundingClientRect();
    {
      const live=room.classList.contains('tending');
      for(const slot of live?[]:[stand]){
        const art=slot.querySelector('img');
        if(art)copy(art,art.src);
      }
      if(!coinButton.hidden&&!live&&!room.matches('.showtime,.replaying,.busy')){
        const art=coinButton.querySelector('img');copy(art,art.src);
      }
      {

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
    const sign=layers.length;
    if(awayNow)copy($('#awaySign'),'bg/route/sign.webp');
    const caption=!snowGuest.hidden?(lastSky==='snow'?'雪の日のお客さん':'小さなお客さん'):room.classList.contains('away')?'しし丸は配達中':sleep?'おやすみなさい':'しし丸の部屋';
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
      if(awayNow&&/decor\/(kadomatsu|mochi|fan|shime)\.webp$/.test(items[i].src))ctx.filter='brightness(.59) saturate(.65)';
      if(flip){ctx.translate(x+w,y);ctx.scale(-1,1);x=y=0}
      if(i){ctx.shadowColor='#36180755';ctx.shadowBlur=7;ctx.shadowOffsetY=5}
      ctx.drawImage(items[i],x,y,w,h);ctx.restore();
      if(i===sign){
        ctx.save();ctx.fillStyle='#432d20';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.font='bold 43px zatsuA,zatsuB,serif';ctx.fillText('配達中',x+w/2,y+h*.36);ctx.restore();
      }
    });
    if(awayNow){ctx.fillStyle=night==='night'?'#1017274a':'#131e351c';ctx.fillRect(0,0,1120,482)}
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
    if(key==='tipReplay')return workPage('tip');
    if(key==='revisit')return workPage(true);
    if(key==='work'){if(scene)dismiss();return workPage()}
    if(key==='rooms')return roomPage();
    if(key==='fleet')return fleetPage();
    if(/^(buy|use|confirm)-[0-6]$/.test(key))return changeRoom(key);
    if(key==='bank'){if(scene)dismiss();return bankPage()}
    if(scene)dismiss();
    if(key==='close'){dialog.close();return}
    if(key==='choices'){choicePage();if(Date.now()-refreshed>5000)refresh();return}
    if(key==='history')return historyPage();
    if(key==='home'){story();if(Date.now()-refreshed>10000)refresh();return}
    if(key==='garden'){if(garden().weekday===6&&Date.now()-refreshed>5000)refresh();return gardenPage()}
    if(['watch-sow','watch-water','watch-pick'].includes(key))return replay(key.slice(6));
    if(key==='event')return eventPage();
    if(key==='guide')return guide();
    if(key==='coinGuide'){guide();dialog.querySelector('#rg-coins').open=true;return}
    if(key==='settings')return settings();
    if(key==='celestial')return celestialPage();
    if(/^body-[0-6]$/.test(key))return celestialPage(Number(key.at(-1)));
    if(key==='journey')return journey();
    if(key==='passport')return passport();
    if(key.startsWith('visit-'))return journey(false,J.state(Number(key.slice(6)),Infinity,away));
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
      if(key.startsWith('pick-')||key.startsWith('vote-')){
        const redraw=page==='choices'?choicePage:story;
        const [,stamp,answer]=key.split('-'),d=day();
        if(Number(stamp)!==d||!['0','1'].includes(answer)||env.profile()[keyFor('ChoiceV2')]?.day===d)return redraw();
        const section=dialog.querySelector('.lf-daily');
        if(key.startsWith('pick-')){
          section.querySelectorAll('.answer').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(answer))));
          section.querySelector('p').innerHTML=button('vote-'+d+'-'+answer,(answer==='0'?'A':'B')+'で決定する','confirmChoice')+'決定後は変更できません';
          return;
        }
        section.querySelector('p').textContent='答えを保存中…';
        try{
          if(inFlight)await inFlight;
          const row=env.profile()[keyFor('ChoiceV2')];
          if(d!==day()||row?.day>=d){if(valid())redraw();return}
          await write('ChoiceV2',recordChoice(row,d,Number(answer)));
        }
        catch(err){if(valid())section.querySelector('p').textContent=err.message;return}
        if(valid())redraw();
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
  dialog.addEventListener('close',()=>{if(page==='work')workController?.abort();
    if(page==='careFilm')endCare();
    generation++;page='';shot=null;dialog.replaceChildren();document.documentElement.classList.remove('lifeOpen')});
  bar.addEventListener('click',click);stand.addEventListener('click',click);
  function tick(force=false){
    const now=Date.now();
    if(!force&&Math.abs(now-lastTick)<4000)return;
    lastTick=now;
    room.classList.toggle('newYear',O.festive(day()));
    if(page==='work'&&dialog.open&&!!$('#holidayCard')!==O.holiday())workPage();
    if(dialog.open&&page==='celestial'&&skyDay!==day())celestialPage();
    if(now-refreshed>30000&&!document.hidden&&!pending)refresh();

    snowRest(now);
    coinVisit(now);
    syncSavings();
    updateBanks();
    const g=garden(),minute=Math.floor(now/60000),tm=minute%20;
    if(!pending&&dialog.open&&g.key!==gardenKey&&page==='garden')gardenPage();
    const status=bar.querySelector('.choiceEntry small'),line=shishiLine(answers());
    if(status.textContent!==line)status.textContent=line;
    if(!pending&&dialog.open&&page==='choices'&&choiceKey!==dashboardKey(g))choicePage();
    if(!pending&&dialog.open&&page==='home'&&homeKey!==dashboardKey(g)){
      const top=dialog.scrollTop;story();dialog.scrollTop=top;
    }
    const travel=trip();
    if(!O.holiday()&&travel.ready&&travel.day>=debut&&window.scrollY<24&&!document.body.classList.contains('searchingPhotos')&&seenTrip()!==travel.day&&!scene&&!stopRoom&&!dialog.open&&!document.hidden&&env.canTend()&&hh()<22&&hh()>=8&&!room.classList.contains('away')&&(!env.motion()||local('garden-show','')===shownCare)){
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
      night&&/^(08-1[1234]|12-1[2345])$/.test(md)?'🌠':
      !night&&/^(03-2[0-9]|04-0[1-9])$/.test(md)?'🌸':weather?.temp>=30?'🎐':'';
    if(skyArt.textContent!==sky)skyArt.textContent=sky;
    const nap=guest?.k==='nap';
    room.classList.toggle('lifeNap',nap);
    room.classList.toggle('lifeCold',weather?.temp<=7);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){checked='';hideCoin();dismiss();endCare()}
    else{refreshRoom();tick(true)}
  });
  return {care,endCare,enrich,remember,tick,observeSky,rare,dialog,story,refreshRoom};
};
