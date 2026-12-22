// Room progress is derived from receipts and the JST calendar, never debited.
window.SecretDen=(()=>{
  const {roll,payroll,offer}=window.Plush;
  const levels=[
    [0,'小さな地下室',0],[10,'真鍮のランタン',0],[20,'ふかふかの絨毯',0],
    [30,'おやつの棚',0],[50,'ソファと本棚',0],[75,'蓄音機',0],
    [100,'テレビとゲーム機',1],[150,'ビリヤード台',1],[200,'小さなバー',1],
    [300,'熱帯魚の水槽',1],[500,'奥の扉',1],[1500,'地下２階',2]
  ];
  const titles=['くつろぎの間','遊びの間','宝石の洞窟'];
  function world(now,totals,away){
    const pay=payroll(now),sum=totals[0]+totals[1]+pay.total;
    const level=levels.filter(([n])=>sum>=n).length-1;
    const hour=new Date(now+32400000).getUTCHours();
    const period=Math.floor(now/240000),r=roll(period);
    const upstairs=!!offer(now,away);
    // Stay in the tunnels for a whole 12-minute shift, across reloads.
    const mining=roll(Math.floor(now/720000)^0x6d67)<38;
    const moleHome=!upstairs&&!mining;
    const lion=!away(Math.floor(now/600000))&&((hour>=19&&hour<22&&r<58)||(hour>=5&&hour<8&&r<23)||(hour>=22&&hour<24&&r<6));
    const poses=[];
    const add=(zone,line,...cast)=>poses.push({zone,line,cast});
    if(lion){
      add(0,'へそくり、ちゃんとあるかな','l6');
      if(moleHome)add(0,'ふたりでお茶をひとくち','tea','m7');
      if(level>=3)add(0,hour>=22?'夜中のこっそりプリン':'プリンは別腹だよ','l4');
      if(level>=4)add(0,'ちょっとだけ、すやすや…','l0');
      if(level>=5)add(0,'お気に入りの一曲でダンス','l2');
      if(level>=6){
        add(1,'あと一面だけ！','game');
        add(1,'今夜はポテチと映画','l1');
      }
      if(level>=7)add(1,'ねらいを定めて…','l8');
      if(level>=8&&hour>=19)add(1,'お仕事おつかれさま','l5');
      if(level>=9)add(1,'ごはんの時間だよ','l3');
      if(level>=11)add(2,'ここなら見つからないよね','l6');
      if(level>=3)add(0,'今日はサーモンのお寿司！','l7');
    }else{
      if(moleHome){
        add(0,'明日に備えてツルハシのお手入れ','m3');
        add(0,'もう少しで掘れそう…','m4');
        add(0,'金かと思ったら、おいもだった','m5');
        add(0,'ヘルメットは枕にもなるよ','m6');
        if(level>=11)add(2,'ここにも鉱脈が…！','m4');
      }
      if(upstairs)add(0,'もぐ丸は地上におでかけ中');
      else if(mining)add(0,['坑道の奥から、カン、カン…','もぐ丸は採掘に出かけています','遠くでトロッコの走る音がする'][period%3]);
      if(roll(period+515)<3)poses.splice(0,poses.length,{zone:0,line:'あれ？ ここはどこ？',cast:['snow']});
    }
    const action=poses[roll(Math.floor(now/30000)+533)%poses.length];
    const next=levels[level+1];
    return {level,pay,lion,action,max:levels[level][2],sum,
      next:next?{title:next[1],remaining:next[0]-sum,src:art('f'+level)}:null};
  }
  const art=key=>'bg/den/'+key+'.webp';
  function actor(k){
    if(k==='snow')return 'bg/home/snow0.webp';
    if(/^[lm]\d$/.test(k))return art(k);
    return 'room-poses/lounge/'+k+'.webp';
  }
  // Left, foot and width as percentages of the stage. Characters stay in front.
  const props=[
    [[2,1,24,0,52],[4,4,3,19,15],[4,3,32,15,36],[3,2,77,24,20],[5,5,17,22,14],[1,0,4,4,11]],
    [[10,10,39,24,22],[6,6,4,23,20],[8,8,75,23,22],[9,9,23,26,16],[7,7,67,2,28]],
    [[11,14,1,21,25],[11,15,68,14,30],[11,12,17,3,32],[11,13,45,20,21]]
  ];
  function stage(state,zone,from){
    const {level,action}=state;
    const here=zone===action.zone;
    const sprite=(src,x,y,w,cls)=>'<img alt="" class="'+cls+'" src="'+src+'" style="left:'+x+'%;bottom:'+y+'%;width:'+w+'%">';
    let html=props[zone].filter(([n])=>n<=level).map(([n,id,x,y,w])=>sprite(art('f'+id),x,y,w,(n>from?'unveil ':'')+'prop'+id)).join('');
    if(here)html+=action.cast.map((k,i)=>{
      const sleep=k==='l0',dancing=k==='l2',mole=k[0]==='m';
      const size=sleep?28:mole?19:25;
      const x=50+(i-(action.cast.length-1)/2)*22-size/2;
      return sprite(actor(k),x,sleep?24:4,size,dancing?'groove':sleep?'':'denActor');
    }).join('');
    const mine=zone===0&&level<4;
    return '<div class="denScene z'+zone+(mine?' mine':'')+(level===0?' dim':'')+'">'+html+'</div><p class="denLine">'+(here?action.line:titles[zone])+'</p>';
  }
  return {world,levels,stage,titles,actor};
})();
