// The placement timestamp is the shared clock. No presence channel or per-frame writes.
window.ToyBox=(()=>{
  // Legacy toy keys no longer belong to the live coin ledger.
  const valid=k=>typeof k==='string'&&/^\d{5}-c-g(?:[012]\d|30)[0-9a-f]{24}$/.test(k);
  const art=n=>'bg/play/'+n+'.webp';
  // Action, first line, reply, discovery. The guest's prop matches the activity.
  const toys=[
    ['ring','もしもし、聞こえる？','聞こえてるよー！','未来のぼくからだ！'],
    ['ring','あと５分だけ…','もう鳴ってるよ！','針が逆に回ってる！'],
    ['flash','はい、チーズ！','今度は交代ね','しっぽも写ってる！'],
    ['music','お便りを読みます♪','ラジオに出たい！','ぼくの曲が流れた！'],
    ['sail','じゅうたんの海へ！','船長、出発です！','宝島が見えるよ！'],
    ['light','船をこっちに呼ぼう','光が届いたよ','船からお返事だ！'],
    ['spin','北極星、どこかな','ここが北だよ','しし座、見つけた！'],
    ['float','風に乗ってみよう','雲まで届くかな','雲の上は晴れだ！'],
    ['pour','お茶が入ったよ','おかわりください','最後の一杯が甘い！'],
    ['sip','ふーふー、熱いね','一緒にひと休み','星が浮かんでる！'],
    ['bloom','そっと触ろう…','ちくちくする？','花が開いたよ！'],
    ['bloom','お日さまの方へ','いい香りだね','花びらが踊ってる！'],
    ['light','探検に行こう！','足元を照らすね','影がライオンだ！'],
    ['music','一曲いかが？','踊ってもいい？','秘密のＢ面だ！'],
    ['ring','集荷の時間です','切手は貼ったよ','自分宛てのお手紙！'],
    ['light','鍵はどこかな？','一緒に開けよう','中にも宝箱だ！'],
    ['music','ド、レ、ミ、ファ…','一緒に歌おう♪','最後まで弾けた！'],
    ['type','カタカタ、ポン！','何を書いてるの？','小説が完成した！'],
    ['type','まっすぐ縫うよ','その糸、きれい！','星の刺繍ができた！'],
    ['read','続きが気になる…','そこ好きな場面！','押し花が出てきた！'],
    ['light','ちょっと灯してみよう','あったかい色だね','森の明かりだね！'],
    ['bloom','ひと吹きだけ…','お花の香りだ！','たてがみまで花畑！'],
    ['snow','そっと振ってみよう','雪が降ってきた！','雪の中におうちだ！'],
    ['turn','よーい、スタート！','あと何秒かな？','ぴったり当てた！'],
    ['sail','旅の支度をしよう','おやつも入れて！','昔の切符が出た！'],
    ['sail','安全運転で行こう','次は右だよ！','一周してきたよ！'],
    ['read','おうちをのぞいてみよう','誰かいるかな','小さなぼくがいた！'],
    ['spin','くるくる回るよ','次は白い馬に乗る！','もう一周おまけ！'],
    ['read','どこで食べよう？','ここに広げよう','おやつが二段だ！'],
    ['light','星を灯そう','願いごと決めた？','流れ星になった！'],
    ['pour','お水を少しずつ…','大きくなあれ！','しずくが光った！']
  ];
  function current(record,now){
    return record&&valid(record.key)&&Number.isSafeInteger(record.at)&&now>=record.at&&now-record.at<86400000?record:null;
  }
  function plan(record,now,sky,snow,start=record?.at){
    if(!current(record,now))return null;
    const hour=new Date(now+32400000).getUTCHours();
    if(hour<5||hour>=22)return null;
    const id=Number(record.key.slice(9,11)),elapsed=now-start;
    const cycle=Math.floor(elapsed/300000);
    const seed=(Math.imul(record.at+id+cycle*7919,2654435761)>>>0);
    const t=(elapsed%300000-(cycle?seed%112000:0))/1000;
    if(t<0||t>=26)return null;
    const roll=(seed>>>8)%100;
    const variant=roll<85?roll%5:roll<98?5+roll%2:7;
    const [kind,line,reply,secret]=toys[id];
    const home=hour<8||hour>=19;
    const friend=snow?'snow':sky==='rain'?'companion':sky==='clear'?'sunny':'';
    const talk=friend&&t>=10&&t<14;
    const late=t>=14;
    const action=[2,4,1,6,3,5,7,3][variant];
    const pose=t<2?0:t<4?1:t<8?2:t<14?4:t<20?action:t<23?2:1;
    const effect=late&&t<20?['hold','study','push','giggle','lift','drop','dance','magic'][variant]:kind;
    let guest='';
    if(friend){
      const music=kind==='music',tea=kind==='sip'||kind==='pour';
      if(snow)guest='bg/home/snow'+(talk?0:music?8:tea?7:kind==='read'?6:kind==='flash'?5:late?9:2)+'.webp';
      else{
        const k=t<3?'walk':talk?(friend==='sunny'?'laugh':'cheer'):music?(friend==='sunny'?'guitar':'music'):tea?'tea':
          kind==='flash'?'camera':kind==='read'?'album':late?(friend==='sunny'?'laugh':'happy'):'wave';
        guest='room-poses/'+friend+'/'+(home?'lounge/':'')+k+'.webp';
      }
    }
    const phrase=t<2?'あっ！':t<4?'':t<9?line:talk?reply:t<14?'':t<20?
      [secret,'じっくり見よう…','ちょっと動かすよ','ふふっ♪','じゃーん！','あっ、とっとっと！','踊りたくなっちゃう♪','わあ、光ってる！'][variant]:t<23?'また遊ぼうね':'';
    return {t,actor:art(pose+(home?8:0)),guest,phrase,talk,effect,variant};
  }
  return {art,current,plan};
})();
