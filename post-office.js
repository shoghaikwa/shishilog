// One shared clock. No timers, check-ins or mutable balance required for earnings.
window.PostOffice=(()=>{
  const vehicles=['徒歩','自転車','郵便バイク','軽自動車','郵便トラック','ヘリコプター','ロケット'];
  const limits=[0,50,150,300,500,1000,3000];
  const rooms=['小さな郵便局','花の庭の家','海風の別荘','紅葉の町家','雪山のロッジ','パリの邸宅','星空の天文台']
    .map((name,i)=>({name,price:[0,25,70,150,280,500,900][i],src:i?'bg/route/home'+(i-1)+'.webp':'bg/post-day.webp'}));
  const coins={1:'銅',3:'銀',5:'金',10:'虹色',30:'ダイヤモンド',100:'伝説のしし丸'};
  const ride=i=>i<2?'room-poses/'+(i?'bike':'side')+'.webp':'bg/route/ride'+(i-2)+'.webp';
  const rank=n=>limits.filter(v=>v<=n).length-1;
  const events=[
    ['手紙の日','おばあちゃんに、孫からの手紙だよ',0],
    ['速達便','出発前の船長さんに間に合った！',2],
    ['絵はがき便','海の向こうから届いたよ',0],
    ['お祝い便','リボンを結び直しておこう',1],
    ['朝市の配達','市場の地図をもらったよ',0],
    ['書留便','大事な書類、サインも忘れずに',1],
    ['山の特別便','峠を越えて、山小屋にお届け！',2]
  ];
  const event=d=>events[(d+Math.floor(d/7)*2)%events.length];
  function balance({values,days,level},now){
    const day=Math.floor((now+32400000)/86400000),last=Math.floor((now-36000000)/86400000);
    // Bonuses use the previous day's closing balance. Spending never lowers rank.
    let income=0,amount=0,prior=0,bonus=0,active=0,previous=0;
    for(const book of days)for(const [d,n] of Object.entries(book))if(+d<20809)prior+=n;
    for(let d=20809;d<=day;d++){
      previous=active;active=rank(prior+income);
      bonus=d>=20810?active+event(d)[2]:0;
      if(d<=last){amount=window.Plush.salary(d)+bonus;income+=amount}
      for(const book of days)prior+=book[d]||0;
    }
    const gross=values[0]+values[1]+income;
    const spent=rooms.slice(0,level+1).reduce((n,r)=>n+r.price,0);
    return {day,last,active,previous,amount,income,bonus,gross,spent,cash:gross-spent,tier:rank(gross),level,next:rooms[level+1]};
  }
  const towns=['こむぎ商店街','灯台の見える坂','もみじ小路','こな雪高原'];
  const letters=['誕生日のカード','遠くの友だちからの手紙','結婚式の招待状','旅先からの絵はがき','お礼の手紙','コンサートのチケット'];
  const parcels=['焼きたてのパン','手編みのマフラー','新しい絵本','コーヒー豆','お花の種','陶器のマグカップ'];
  const surprises=[
    ['map','番地が似てるなぁ。地図で確認しよう'],
    ['tea','お茶をひと口。さあ、もうひと頑張り'],
    ['phone','はい、裏口ですね！'],
    ['stamp','消印をまっすぐ、ぽん！'],
    ['sort','次の通りの分を並べ直そう'],
    ['write','配達ノートに書いておこう'],
    ['stretch','背中をぐーっと伸ばして…'],
    ['ribbon','ほどけたリボンを結び直そう']
  ];
  const mishaps=[
    ['rare0','あれ？　受け取りの印が逆さまだ！'],
    ['rare1','わっ、手紙が風に！　全部拾わなきゃ'],
    ['rare2','休憩に星のクッキーをもらったよ'],
    ['rare3','向かい風でたてがみが…！']
  ];
  // Each round contains several stops, followed by a different route.
  function route(now,tier){
    const time=now/1000+32400,day=Math.floor(time/86400),elapsed=time%86400-28800;
    const live=elapsed>=0&&elapsed<39600,done=elapsed>=39600;
    const span=[60,55,50,48,45,40,36][tier];
    // Half an hour for lunch. Round lengths divide both halves or use the final part for paperwork.
    const morning=Math.floor(14400/span),count=morning+Math.floor(23400/span);
    const lunch=elapsed>=14400&&elapsed<16200;
    const total=elapsed<14400?Math.min(morning*span,elapsed):morning*span+Math.max(0,elapsed-16200);
    const idx=Math.max(0,Math.min(count-1,Math.floor(total/span)));
    const rand=s=>window.Plush.roll(day*1357+idx*97+s);
    const town=(day+Math.floor(idx/3)*(day%2?1:3))%4;
    const special=idx%7===day%7,box=special?event(day)[0]==='お祝い便':rand(7)<38;
    const item=special?event(day)[0]:(box?parcels:letters)[rand(44)%6];
    const sec=total-idx*span,phase=sec/span;
    const [extra,line]=rand(18)<10?mishaps[rand(91)%4]:special?['salute',event(day)[1]]:surprises[rand(22)%surprises.length];
    const steps=[
      [.11,'sort','仕分け','次は「'+item+'」だね'],
      [.19,'map','道順を確認',towns[town]+'へ出発！'],
      [.39,'ride','移動中',tier>4?'上空から配達先を探そう！':'今日も安全第一！'],
      [.54,box?'carry':'walk','玄関へ','郵便でーす！'],
      [.65,box?'box':'letter','お届け','「'+item+'」をお届けします'],
      [.74,box?'write':'stamp','配達完了',box?'受け取りのサイン、ありがとう！':'ポストに届いたよ！'],
      [.86,extra,extra.startsWith('rare')?'配達のひとこま':special?'特別便':'ひと息',line],
      [1,'back','次の配達先へ','次の一通も、大切に。']
    ];
    const i=Math.max(0,steps.findIndex(s=>s[0]>phase)),[end,pose,title,say]=steps[i],start=steps[i-1]?.[0]||0;
    const finalising=live&&(phase>=1||elapsed<14400&&elapsed>=morning*span);
    const delivered=done?count:lunch?morning:live?idx+Number(phase>=.65):0;
    if(lunch||finalising){
      const rest=[['bento','お弁当、今日は何が入ってるかな'],['eat','いただきます！'],['tea','午後の分も届けてくるね']];
      const [pose,say]=lunch?rest[Math.floor((elapsed-14400)/600)]:['write','配達件数を確認中だよ'];
      return {day,live,done,count,idx,town,item,box,sec,pose,title:lunch?'お昼休み ・ 12時30分に再開':'配達記録',say,delivered,phase:0,
        progress:0,goal:event(day),place:towns[town]};
    }
    return {day,live,done,count,idx,town,item,box,sec,pose,title,say,delivered,phase,
      progress:(phase-start)/(end-start),goal:event(day),place:towns[town]};
  }
  return {rooms,vehicles,limits,coins,ride,balance,route};
})();
