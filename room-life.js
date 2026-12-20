// Optional room layer. All schedules are reconstructed in JST; no background job.
window.createRoomLife=function(env){
  'use strict';
  const {sb,esc,away}=env;
  const $=s=>document.querySelector(s),room=$('#room'),dayMs=86400000;
  const day=()=>Math.floor((Date.now()+32400000)/dayMs);
  const date=d=>new Date(d*dayMs).toISOString().slice(0,10);
  const hh=()=>new Date(Date.now()+32400000).getUTCHours();
  const local=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('sl-'+key))??fallback}catch{return fallback}};
  function save(key,value){try{localStorage.setItem('sl-'+key,JSON.stringify(value));return true}catch{return false}}
  const names=['編みうさぎ','星のクッキー','ブロック飛行機','ひまわり','折り鶴','虹の絵','月のパズル','おにぎり','炙りサーモンマヨ','うどん','ホットココア','プリン','封筒','機関車','チューリップ','贈り物'];
  const prop=n=>'bg/life/prop'+n+'.webp',rare=n=>'bg/life/rare'+n+'.webp';
  const icon=(n,cls='')=>'<img class="'+cls+'" alt="" src="'+prop(n)+'">';
  const img=path=>'<img alt="" src="'+esc(path)+'">';
  const pose=(who,k,h=hh())=>'room-poses/'+(who?who+'/':'')+((h<8||h>=19)&&k!=='bed'?'lounge/':'')+k+'.webp';
  // Narrow the picker but still render all previously delivered gifts.
  const giftIds=[8,9,10,11,14,1];
  let viewingGift,openedGift=local('openedGift','');
  const isNewGift=g=>g&&g.id!==openedGift;
  // Transparent padding below each 268px sprite, measured at 45% opacity.
  const foot=[11,26,26,12,41,32,39,40,27,13,18,24,58,54,32,44,
              54,9,9,39,9,44,8,8,8,21,8,8,9,39,44,35];
  function place(slot,g){
    const n=g.n;
    slot.style.setProperty('--foot',g.toy?'5%':100*foot[n]/268+'%');
    slot.innerHTML=toyArt(g);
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
  let weatherLog=local('sky',[]),lastSky='',weatherEvent=null;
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
    if(lastSky!=='rain')weatherEvent=null;
    if(!lastSky)return;
    const time=Date.now(),prev=weatherLog.at(-1);
    if(prev&&prev.sky!==sky&&time-prev.at<3600000){
      if(sky==='rain')weatherEvent={at:time,n:10,title:'降ってきた。雨音、聞こえる？'};
    }
    if(!prev||prev.sky!==sky||time-prev.at>=900000){
      weatherLog=weatherLog.filter(s=>time-s.at<dayMs*3).slice(-110);
      weatherLog.push({at:time,sky});save('sky',weatherLog);
    }
  }
  function outside(){
    const wx=env.weather(),h=hh(),d=day(),town=env.towns();
    if(weatherEvent&&Date.now()-weatherEvent.at<1800000)return weatherEvent;
    if(lastSky==='snow')return {n:4,title:'雪だ！ 窓の外を見て'};
    if(wx?.wind>=28)return {n:2,title:'帽子が飛んでいきそう！'};
    if(town&&town[0].wet!==town[1].wet)return {n:5,title:(town[0].wet?'調布':'石神井')+'は雨かな？ そっちは？'};
    if(wx?.temp>=30)return {n:11,title:'ひんやりプリンで涼もう'};
    if(wx?.temp<=7)return {n:10,title:'冷えるね、温かいうちにどうぞ'};
    if(lastSky==='rain'&&weatherLog.some(s=>s.sky==='rain'&&Date.now()-s.at>dayMs))return {n:10,title:'この前も雨だったね'};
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
      pause.line=gift.toy?'棚にぴったりだね！':whispers[gift.n];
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
  bar.innerHTML=button('home',icon(1)+'<span>今日の部屋</span> <b>›</b>','lf-news')+button('gifts',bow+'贈る')+button('party',pair+'集合')+button('snap',cam+'撮る')+button('gacha',icon(15)+'ガチャ')+guideButton;
  bar.classList.toggle('lf-new',!local('guide-v4',false));
  room.after(bar);document.body.append(dialog);
  const stand=document.createElement('button');
  stand.type='button';stand.id='lifeStand';stand.dataset.life='garden';room.append(stand);
  const giftStand=document.createElement('button');
  giftStand.type='button';giftStand.id='lifeGift';giftStand.dataset.life='unwrap';
  giftStand.hidden=true;room.append(giftStand);
  const mist=document.createElement('span');mist.id='lifeFog';room.append(mist);
  const skyArt=document.createElement('span');skyArt.id='lifeSky';room.append(skyArt);
  const slotArt=document.createElement('span');slotArt.id='lifeEffect';room.append(slotArt);
  let page='',generation=0,pending=false,lastTick=0,activeGift,party=null;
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
  function availableGift(){
    return peers('Gift').filter(g=>(g.toy?P.valid(g.toy):Number.isInteger(g.n)&&g.n>=0&&g.n<32)&&g.day>=day()-6&&g.day<=day()&&g.id!==local('putAway','')).sort((a,b)=>b.day-a.day)[0];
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
  const P=window.Plush,J=window.Journeys;
  const vault=env.toyBucket&&P.vault(env.toyBucket);
  // Retain the previous window decoration only for its original drawer.
  let windowOwner='',windowTag='';
  function windowItem(){
    const name=env.name(),profile=env.profile();
    if(!name||!P)return '';
    const key=keyFor('Window');
    const item=Object.hasOwn(profile,key)?profile[key]:profile.slWindow;
    if(!P.valid(item))return '';
    if(windowOwner!==name){
      windowOwner=name;windowTag='';
      P.owner(name).then(tag=>{
        if(windowOwner===name){windowTag=tag;tick(true)}
      }).catch(()=>{windowOwner=''});
    }
    return windowTag&&item.endsWith(windowTag)?item:'';
  }
  const sill=document.createElement('button');
  sill.type='button';sill.id='roomSill';sill.hidden=true;
  sill.addEventListener('click',click);room.append(sill);
  const toyName=g=>g.toy?P.traits(g.toy).name:names[g.n];
  const toySrc=g=>g.toy?P.image(g.toy):prop(g.n);
  const toyArt=g=>img(toySrc(g));
  const trip=()=>J.state(day(),Date.now(),away);
  const debut=20807;
  let scene,sceneTimer,drawing=false,carrying='',offset=0;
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
  coinButton.innerHTML='<span aria-live="polite"></span><img alt=""><i aria-hidden="true">★</i>';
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
      if(state.earned.includes(slot)||state.coins>=state.remaining.length)return;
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
      speech.textContent=won?'１枚ゲット！':'受け取り済みだよ';
      thanks=true;coinButton.classList.toggle('won',won);
      setTimeout(()=>{hideCoin();coinButton.classList.remove('won');thanks=false},2050);
    }catch(err){speech.textContent=err.message==='また今度ね！'?err.message:'もう一度タップしてね'}
    finally{claiming=false}
  });
  const machine='<div class="dispenser"><div>'+Array.from({length:9},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</div><b>✦</b></div>';
  async function gacha(){
    if(drawing)return;
    const panel=onStage(machine+words('雑貨ガチャ','コインを確認中…',button('collection','コレクション')));
    const box=panel.querySelector('.stage-words');
    try{
      const {coins,total}=await vault.status(env.name());
      if(scene!==panel)return;
      box.outerHTML=words('雑貨ガチャ',total===31?'全31種類そろったよ！':coins?'コイン '+coins+' 枚　・　'+total+' / 31 種':'コイン 0 枚<br>金色のコインを持った<br>しし丸をタップしてね',
        (coins&&total<31?button('pull','１枚で引く','draw-now'):'')+button('collection','コレクション ›'));
    }catch{box.querySelector('span').textContent=env.name()?'通信を確認してもう一度試してね':'ベルから名前を決めてね'}
  }
  async function pull(){
    if(drawing||!scene||!scene.querySelector('[data-life=pull]'))return;
    drawing=true;
    const panel=scene;
    panel.classList.add('rolling');
    panel.querySelector('.stage-words').outerHTML=words('ころころ…','しし丸が準備中');
    try{
      const [key]=await Promise.all([vault.draw(day(),env.name()),new Promise(r=>setTimeout(r,1150))]);
      if(panel!==scene)return;
      const name=P.traits(key).name;
      onStage('<div class="prize opening">'+img(P.image(key))+'<i></i><b></b></div>'+words(name,'コレクションに保存したよ',button('wrap-'+key,'相手に贈る','draw-now')+button('gacha','ガチャに戻る')));
    }catch(e){if(panel===scene){
      panel.classList.remove('rolling');
      panel.querySelector('.stage-words').outerHTML=words('雑貨ガチャ',esc(e.message),button('gacha','確認する'));
    }}finally{drawing=false}
  }
  async function collection(start=0){
    offset=start;
    paint('collection','自分のコレクション',tip('読み込み中…'));
    const rev=generation;
    try{
      const name=env.name(),{keys,more,total}=await vault.list(name,start);
      if(name!==env.name())return collection();
      if(rev!==generation||!dialog.open)return;
      const cards=keys.map(key=>button('item-'+key,img(P.image(key))+'<span>'+esc(P.traits(key).name)+'</span><small>'+date(Number(key.slice(0,5))).slice(5)+'</small>')).join('');
      paint('collection','自分のコレクション',tip('雑貨 '+total+' / 31 種')+tip(keys.length?'選んで窓辺に飾ったり、相手に贈ったりできます。':start?'ここまでが全部だよ。':'ガチャで集めたアイテムが並ぶよ。')+
        (windowItem()?button('clearWindow','窓辺の飾りを片づける','lf-link'):'')+'<div class="toy-grid">'+cards+'</div>'+(start?button('newer','新しい順へ','lf-soft'):'')+(more?button('older','もっと見る','lf-soft'):'')+(total===31?tip('全種類集めたよ！'):button('gacha','部屋でガチャを引く','lf-primary')));
    }catch{if(rev===generation)paint('collection','自分のコレクション',tip('読み込めませんでした。')+button('collection','もう一度試す','lf-primary'))}
  }
  function gifts(){
    paint('gifts','小さな贈り物',button('collection',icon(15)+'<span>ガチャのアイテムを贈る<small>自分のコレクションから</small></span><b>›</b>','lf-note')+
      tip('いつもの贈り物から選ぶ')+'<div class="lf-choices">'+giftIds.map(n=>button('pick-'+n,icon(n)+'<span>'+names[n]+'</span>')).join('')+'</div>'+tip('相手の棚に最長７日間。既読はつきません。'));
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
    paint('unwrap','棚の贈り物','<div class="lf-stage">'+img(actor)+toyArt(g)+'</div><h3>'+toyName(g)+'</h3>'+tip(g.toy?'ガチャの贈り物を棚に飾ったよ。':whispers[g.n])+button('close','部屋に戻る','lf-primary')+button('awayGift','この端末で片づける','lf-link'));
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
    return [g.key,activeGift?.id,windowItem(),trip().day,d,picked?mine.pick:'',other?.pick].join('|');
  }
  function story(){
    const g=garden(),ev=occasion(day()),today=daily(),decor=windowItem();
    if(today.both&&local('choice-v2-result-day',null)!==today.d)save('choice-v2-result-day',today.d);
    gardenKey=g.key;homeKey=dashboardKey(g);
    const card=(key,art,title,caption)=>button(key,art+'<span>'+title+'<small>'+esc(caption)+'</small></span>','lf-place');
    const gift=activeGift?card('unwrap',toyArt(activeGift),isNewGift(activeGift)?'新しい贈り物':'届いた贈り物',toyName(activeGift)):
      card('gifts',icon(15),'贈り物','相手の棚へ贈る');
    paint('home','今日の部屋',
      '<section class="lf-daily" aria-live="polite">'+today.html+'</section>'+
      '<div class="lf-places">'+card('garden',img(g.src),'菜園・'+(g.weekday+1)+'日目',g.stage===11?g.name:g.title)+gift+
      card('gacha',icon(15),'ガチャ','コイン１枚で１回')+card('journey',icon(13),'おでかけ',trip().ready?'旅の写真を見る':trip().day<debut?'朝の配達で出発':'昨日の旅を見る')+
      card('collection',icon(2),'コレクション','自分の持ち物')+card('book',icon(6),'観察アルバム','この端末だけ')+'</div>'+
      button('collection',(decor?img(P.image(decor)):icon(14))+'<span>'+(decor?'窓辺の飾りを替える':'窓辺に飾る')+'<small>'+(decor?P.traits(decor).name:'コレクションから１つ選ぶ')+'</small></span><b>›</b>','lf-tile')+
      (ev&&ev!==festivals[date(day()).slice(5)]?tile('event',ev[1],ev[0],'今日の記念切手'):'')+
      '<div class="lf-actions">'+button('gifts',bow+'贈る')+button('party',pair+'集合')+button('snap',cam+'撮る')+'</div>'+
      '<div class="lf-tools">'+button('outside','窓の外')+button('settings','お祝い設定')+button('guide','使い方')+'</div>');
  }
  // The tour only uses bundled art. No presence, personal photos or gift writes.
  const guidePages=[
    ['day',['companion/flowers','wave','sunny/camera'],'しし丸の部屋へようこそ',
      ['晴れの日と雨の日で、来る子が変わるよ。','ときどき窓から顔を出す子もいるよ。'],
      ['朝8時から夜7時までは郵便屋さん。','お仕事が終わったら、部屋着でのんびり。'],'','部屋の暮らし'],
    ['day',[],'コイン１枚でガチャ１回',
      ['朝６時〜夜10時に、１日８回。','いつ現れるかは毎日のお楽しみ。','「コインあげる！」のしし丸をタップ！'],
      ['１回の登場は30分。ひとり１枚ずつだよ。','部屋の下の「ガチャ」で使ってね。','貯めたコインは明日も使えるよ。'],'','雑貨ガチャ','bg/coin-news.webp'],
    ['day',['companion/flowers','wave','sunny/laugh'],'今日の究極の二択',
      ['「今日の部屋」を開いて、','直感でどちらかを選んでね。'],
      ['ふたりが選んだら、しし丸が読み解くよ。','選んだ理由も話してみてね。','お題は毎日、夜の０時に変わるよ。'],'','今日の部屋'],
    ['evening',['companion/salmon','ribbon'],'小さな贈り物を届けよう',
      ['「贈る」から相手の棚へ届けよう。','自分で引いた雑貨も贈れるよ。','贈っても自分の手元に残るよ。'],
      ['贈り物は相手の棚の右側に最長7日間。','既読はつかないし、お返しもいらないよ。'],bow,'贈る'],
    ['night',['companion/lounge/tea','lounge/movie','sunny/lounge/icecream'],'ふたりで集まると、3人に',
      ['ふたりとも「集合」を開いて、','それぞれ「参加する」を押してね。'],
      ['待ち合わせは3分間。そろったら、','映画やゲームなど6つの遊びを楽しめるよ。'],pair,'集合'],
    ['day',['sunny/camera','wave'],'今の部屋をミニチェキに',
      ['お気に入りの瞬間に「撮る」を押して、','「この端末に残す」を選んでね。'],
      ['見返すときは、「今日の部屋」へ。','ふたりのアルバムには自動で載らないよ。'],cam,'撮る'],
    ['evening',['map','companion/album'],'しし丸のおでかけ',
      ['朝の配達から戻ったら、','旅先の写真とお土産を見せるよ。'],
      ['「今日の部屋」の「おでかけ」から、','旅の記録も見返せるよ。'],'','おでかけ'],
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
    bar.classList.remove('lf-new');save('guide-v4',true);
    const [light,actors,title,main,note,symbol,label,cover]=guidePages[index];
    const lines=rows=>rows.map(line=>'<span>'+line+'</span>').join('');
    const dots=guidePages.map((g,i)=>'<button type="button" data-life="step-'+i+'" aria-label="'+(i+1)+'、'+g[2]+'" aria-current="'+(index===i)+'"></button>').join('');
    paint('guide','しし丸の部屋の使い方',
      '<section class="lf-page">'+(cover?img(cover):'<div class="lf-scene" style="background-image:url(bg/post-'+light+'.webp)">'+
      actors.map(k=>img((k.startsWith('garden/')?'bg/':'room-poses/')+k+'.webp')).join('')+'</div>')+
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
    const decoration=sill.querySelector('img');
    if(decoration)copy(decoration,decoration.src);
    if(together)trio().forEach((src,i)=>layer(src,80+i*334,156,300,300));
    else{
      const live=room.classList.contains('tending');
      for(const slot of live?[giftStand]:[stand,giftStand]){
        const art=slot.querySelector('img');
        if(art)copy(art,art.src);
      }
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
    const caption=together?gatherings[meetIndex][0]:!snowGuest.hidden?(lastSky==='snow'?'雪の日のお客さん':'小さなお客さん'):room.classList.contains('away')?'配達に行ってきます':sleep?'おやすみなさい':'しし丸の部屋';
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
    paint('event','お祝いの切手','<div class="lf-stamp"><small>SHISHI POST</small>'+icon(ev[1])+'<small>'+date(day()).replaceAll('-','.')+'</small></div><h3>'+esc(ev[0])+'</h3>'+tip('今日の記念切手だよ。')+button('passport','旅の記録を見る','lf-primary'));
  }
  function viewOutside(){
    const wx=outside(),today=date(day()),month=Number(today.slice(5,7)),n=monthStamp(day());
    const line=['初夢、覚えてる？','あったかいもの飲む？','お花見、行きたいね','お弁当を持って出発！','風に乗れるかな','雨音を聞きながらひと休み','夏のお花が咲いたよ','夏休みはどこ行く？','秋の小旅行、計画中','おやつの季節だね','手をあっためてね','年末の準備中だよ'][month-1];
    paint('outside','窓の向こう',icon(wx?.n??n,'lf-big')+'<h3>'+esc(wx?.title||line)+'</h3>'+tip('今月の切手　・　'+names[n])+button('event','記念切手を見る','lf-soft')+button('settings','お祝いの設定','lf-link'));
  }
  async function action(key){
    if(pending)return;
    if(key==='dismiss')return dismiss();
    if(drawing&&key==='gacha')return;
    if(key==='pull')return pull();
    if(scene)dismiss();
    if(!['nextGroup','groupSnap'].includes(key))leave();
    if(key==='close'){dialog.close();return}
    if(key==='home'||key==='leave'){story();if(Date.now()-refreshed>10000)refresh();return}
    if(key==='garden'){if(garden().weekday===6&&Date.now()-refreshed>5000)refresh();return gardenPage()}
    if(['watch-sow','watch-water','watch-pick'].includes(key))return replay(key.slice(6));
    if(key==='event')return eventPage();
    if(key==='guide')return guide(0);
    if(key.startsWith('step-'))return guide(Number(key.slice(5)));
    if(key==='settings')return settings();
    if(key==='outside')return viewOutside();
    if(key==='gacha')return gacha();
    if(key==='collection')return collection();
    if(key==='newer')return collection(Math.max(0,offset-24));
    if(key==='older')return collection(offset+24);
    if(key==='journey')return journey();
    if(key==='passport')return passport();
    if(key.startsWith('visit-'))return journey(false,J.state(Number(key.slice(6)),Infinity,away));
    if(key.startsWith('item-')&&P.valid(key.slice(5))){
      carrying=key.slice(5);
      const placed=windowItem()===carrying;
      return paint('item',P.traits(carrying).name,'<div class="lf-stage">'+img(P.image(carrying))+'</div>'+
        tip('自分の窓辺に飾れます。相手に見せたいときは贈ってね。')+
        button(placed?'clearWindow':'decorate',placed?'窓辺から片づける':'自分の窓辺に飾る','lf-primary')+
        button('wrap-'+carrying,'相手に贈る','lf-soft'),'collection');
    }
    if(key.startsWith('wrap-')&&P.valid(key.slice(5))){
      carrying=key.slice(5);
      return paint('send','贈り物を包む','<div class="lf-stage">'+img(P.image(carrying))+'</div><h3>'+P.traits(carrying).name+'</h3>'+tip('相手の棚に最長７日間飾ります。前の贈り物と入れ替わり、自分の手元にも残ります。')+button('sendToy','このアイテムを贈る','lf-primary'),'collection');
    }
    if(key==='gifts')return gifts();
    if(key==='unwrap')return unwrap();
    if(key==='party')return partyMenu();
    if(key==='join')return join();
    if(key==='nextGroup')return party?.next?.();
    if(key==='awayGift'){
      if(availableGift()?.id===viewingGift&&!save('putAway',viewingGift))throw Error('この端末に保存できませんでした');
      tick(true);return story();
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
      if(key==='decorate'||key==='sendToy'){
        const name=env.name();
        if(!await vault.owns(carrying,name))throw Error('自分のコレクションから選んでね');
        if(!valid()||name!==env.name())return;
      }
      if(key==='clearWindow'||(key==='decorate'&&P.valid(carrying))){
        await write('Window',key==='decorate'?carrying:'');
        if(valid()){dialog.close();window.scrollTo({top:0,behavior:'instant'})}
        return;
      }
      if(key==='sendToy'&&P.valid(carrying)){
        const toy=carrying;
        await write('Gift',{day:day(),n:15,toy,id:crypto.randomUUID()});
        if(valid())paint('sent','お届けしました','<div class="lf-stage">'+img(P.image(toy))+'</div>'+tip('相手の棚に飾ったよ。')+button('close','部屋に戻る','lf-primary'));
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
  dialog.addEventListener('close',()=>{leave();generation++;page='';shot=null;dialog.replaceChildren();document.documentElement.classList.remove('lifeOpen')});
  bar.addEventListener('click',click);stand.addEventListener('click',click);giftStand.addEventListener('click',click);
  function tick(force=false){
    const now=Date.now();
    if(!force&&Math.abs(now-lastTick)<4000)return;
    lastTick=now;
    if(now-refreshed>(dialog.open&&page==='home'?15000:90000)&&!document.hidden&&!pending)refresh();

    snowRest(now);
    coinVisit(now);
    const g=garden(),ev=occasion(day()),minute=Math.floor(now/60000),tm=minute%20;
    activeGift=availableGift();
    if(!pending&&dialog.open&&g.key!==gardenKey&&page==='garden')gardenPage();
    if(!pending&&dialog.open&&page==='home'&&homeKey!==dashboardKey(g)){
      const top=dialog.scrollTop;story();dialog.scrollTop=top;
    }
    const decor=windowItem();
    for(const key of [decor,activeGift?.toy]){
      if(P.legacy(key)&&P.image(key)==='bg/life/prop15.webp')vault.restore(key).then(()=>{
        if(P.image(key)==='bg/life/prop15.webp')return;
        sill.dataset.item=giftStand.dataset.item=bar.firstElementChild.dataset.item='';
        homeKey='';tick(true);
      });
    }
    if(sill.dataset.item!==decor){
      sill.dataset.item=decor;sill.hidden=!decor;
      sill.dataset.life='item-'+decor;
      sill.innerHTML=decor?img(P.image(decor)):'';
      sill.setAttribute('aria-label',decor?'窓辺の飾り・'+P.traits(decor).name:'');
    }
    const giftItem=activeGift?activeGift.toy||String(activeGift.n):'';
    if(giftStand.dataset.item!==giftItem){
      giftStand.dataset.item=giftItem;
      giftStand.hidden=!activeGift;
      if(activeGift)place(giftStand,activeGift);else giftStand.replaceChildren();
      giftStand.setAttribute('aria-label',activeGift?'届いた贈り物を開く・'+toyName(activeGift):'');
      room.classList.toggle('hasGift',!!activeGift);
    }
    const travel=trip();
    if(travel.ready&&travel.day>=debut&&window.scrollY<24&&!document.body.classList.contains('searchingPhotos')&&seenTrip()!==travel.day&&!scene&&!stopRoom&&!dialog.open&&!document.hidden&&env.canTend()&&hh()<22&&hh()>=8&&!room.classList.contains('away')&&(!env.motion()||local('garden-show','')===shownCare)){
      journey(true,travel);
    }
    const fresh=isNewGift(activeGift),src=fresh?toySrc(activeGift):g.src;
    const headline=bar.firstElementChild;
    const badge=fresh?'新しい贈り物':g.stage===10?'収穫できます':answers().both&&local('choice-v2-result-day',null)!==day()?'答え合わせ':'';
    headline.classList.toggle('lf-alert',!!badge);
    headline.setAttribute('aria-label','今日の部屋'+(badge?'、'+badge:''));
    const token=(fresh?activeGift.id:src)+badge;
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
    const sign=ev?'✦':'';
    if(slotArt.textContent!==sign)slotArt.textContent=sign;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){checked='';hideCoin();dismiss();endCare();if(party)partyMenu('アプリを離れたので集合を終了しました')}
    else{if(Date.now()-refreshed>12000)refresh();tick(true)}
  });
  window.addEventListener('pagehide',()=>{if(party){leave();dialog.close()}});
  return {care,endCare,enrich,remember,tick,observeSky,rare,dialog,story,live:()=>party!==null};
};
