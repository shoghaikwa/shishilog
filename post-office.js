// One shared clock. No timers, check-ins or mutable balance required for earnings.
window.PostOffice=(()=>{
  // One-off holiday in Tokyo. Day numbers are calendar dates, like balance().
  const first=Date.UTC(2026,11,29)/86400000;
  const holiday=(day=Math.floor((Date.now()+32400000)/86400000))=>day>=first&&day<first+6;
  const festive=day=>day>=first-1&&day<first+10;
  const vehicles=['徒歩','自転車','郵便バイク','軽自動車','郵便トラック','ヘリコプター','ロケット'];
  const limits=[0,50,150,300,500,1000,3000];
  const rooms=['小さな郵便局','花の庭の家','海風の別荘','紅葉の町家','雪山のロッジ','パリの邸宅','星空の天文台']
    .map((name,i)=>({name,price:[0,25,70,150,280,500,900][i],src:i?'bg/route/home'+(i-1)+'.webp':'bg/post-day.webp'}));
  const coins={1:'銅',3:'銀',5:'金',10:'虹色',30:'ダイヤモンド',100:'伝説のしし丸'};
  const ride=i=>i<2?'room-poses/'+(i?'bike':'side')+'.webp':'bg/route/ride'+(i-2)+'.webp';
  const rank=n=>limits.filter(v=>v<=n).length-1;
  // Item, story while sorting, on the way, and after delivery.
  const events=[
    ['手紙の日',['孫からの手紙','おばあちゃんへ、初めてひとりで書いた手紙だよ。','宛名の「ば」の字、何度も書き直したんだね。','おばあちゃん、封筒を胸にぎゅっと抱いてたよ。'],0],
    ['速達便',['フェリーの乗船券','明日、島へ帰る人に速達が来てるよ。','朝一番の船だから、今日中に届けよう。','「これで帰れる！」って、ほっとしてたよ。'],2],
    ['絵はがき便',['海の絵はがき','海を初めて見た弟から、お姉ちゃんへ。','この青い海、色鉛筆で描いたんだって。','窓辺にさっそく、小さな海が飾られたよ。'],0],
    ['お祝い便',['赤いリボンの贈り物','入学祝いに、おじいちゃんが選んだ筆箱だよ。','箱の中で鉛筆がカタカタ鳴ってる。','「明日持ってく！」って、もうかばんの中だよ。'],1,true],
    ['朝市の配達',['いちごジャム','朝市の果物屋さんから、常連さんにひと瓶。','瓶が割れないように、段差はゆっくり。','ちょうどパンが焼けたところだって！'],0,true],
    ['書留便',['書留の封筒','大事な書類だから、ご本人に手渡しするよ。','受け取りのサイン用に、ペンも用意したよ。','「これで引っ越しの手続きができる」って！'],1,false,true],
    ['山の特別便',['山のりんご','山の果樹園から、離れて暮らす息子さんへ。','箱のすき間から、甘い香りがするよ。','おすそ分けに、真っ赤なりんごをもらったよ。'],2,true]
  ];
  const event=d=>events[(d+Math.floor(d/7)*2)%events.length];
  const spans=[36,33,30,28,27,25,24];
  // One shared receipt per selected stop, derived from the same JST shift as route().
  // Never write on playback or count an app opening as another delivery.
  const tipStart=20812;
  function tipSchedule(day,tier){
    if(holiday(day)||day<tipStart)return [];
    const span=spans[tier],morning=Math.floor(14400/span),count=morning+Math.floor(23400/span);
    const n=3+window.Plush.roll(day+518)%4;
    return Array.from({length:n},(_,i)=>{
      const seed=day*179+i*7;
      const idx=Math.floor((i+.06+.88*window.Plush.roll(seed)/100)*count/n);
      const at=day*86400000-3600000+(idx*span+(idx>=morning?16200-morning*span:0))*1000+span*650;
      return {idx,at,value:window.Plush.roll(seed+1)<12?2:1};
    });
  }
  let tipDay,tipTier,slots;
  function stops(day,tier){
    if(day!==tipDay||tier!==tipTier){
      tipDay=day;tipTier=tier;slots=tipSchedule(day,tier);
    }
    return slots;
  }
  function balance({values,days,level},now){
    const day=Math.floor((now+32400000)/86400000),last=Math.floor((now-36000000)/86400000);
    // Bonuses use the previous day's closing balance. Spending never lowers rank.
    let tips=0,todayTips=0,lastTip=null,income=0,amount=0,prior=0,bonus=0,active=0,previous=0;
    for(const book of days)for(const [d,n] of Object.entries(book))if(+d<20809)prior+=n;
    for(let d=20809;d<=day;d++){
      previous=active;active=rank(prior+income+tips);
      bonus=!holiday(d)&&d>=20810?active+event(d)[2]:0;
      if(d<=last){amount=window.Plush.salary(d)+bonus;income+=amount}
      if(d>=tipStart){
        for(const receipt of (d===day?stops(d,active):tipSchedule(d,active))){
          if(receipt.at>now)break;
          tips+=receipt.value;
          if(d===day){todayTips+=receipt.value;lastTip=receipt}
        }
      }
      for(const book of days)prior+=book[d]||0;
    }
    const gross=values[0]+values[1]+income+tips;
    const spent=rooms.slice(0,level+1).reduce((n,r)=>n+r.price,0);
    return {day,tips,todayTips,lastTip,last,active,previous,amount,income,bonus,gross,spent,cash:gross-spent,tier:rank(gross),level,next:rooms[level+1]};
  }
  // Mail slot centres in percent of the artwork, plus a detail for the carrier.
  const towns=[
    ['こむぎ商店街',89,43,'焼きたてのパンの香り！'],
    ['灯台の見える坂',90,45,'海の向こうに船が見えるよ'],
    ['もみじ小路',83,43,'手紙にもみじが一枚くっついてたよ'],
    ['こな雪高原',83,49,'雪に足あとをつけて帰ろう'],
    ['藤の花の家',90,44,'藤棚の下は涼しいね'],
    ['ひまわり温室',90,43,'みんなお日さまの方を向いてる！'],
    ['バラの石造りの家',90,45,'バラの香りをおすそ分けしたいな'],
    ['大樹の隠れ家',88,47,'木の上にもお部屋があるんだね'],
    ['南風の浜辺',90,43,'波の音がここまで聞こえるよ'],
    ['漁師さんの港町',91,42,'大漁旗が見えるかな？'],
    ['白い風車の丘',89,44,'潮風で風車が回ってるね'],
    ['港の時計通り',92,43,'船の汽笛で時間がわかるんだ'],
    ['桜の茶屋',89,45,'花びらが帽子に乗ってた！'],
    ['稲穂の里',90,45,'田んぼにカエルがいたよ'],
    ['藍染めのうつわ屋',89,41,'お茶碗、ふたりに似合いそう'],
    ['夕焼け団子坂',90,43,'帰りにお団子、買っていこうかな'],
    ['滝つぼの山荘',89,47,'水しぶきがひんやり！'],
    ['お菓子の雪の家',91,47,'屋根のクリーム、ひと口だけ…'],
    ['雲海のお城',93,47,'お城にもポストがあるんだよ'],
    ['星読み天文台',91,48,'今夜は流れ星が見えるかな？'],
    ['草屋根の家',94,49,'今年もきのこが顔を出したよ'],
    ['海辺のアイス屋',93,49,'今日は何味にしようかな'],
    ['白樺の湖畔',92,46,'赤いカヌーが見えるね'],
    ['弦楽器の工房',94,48,'窓からバイオリンの音がするよ'],
    ['竹林の茶屋',92,52,'石灯籠が目印だね'],
    ['ラベンダーの丘',93,49,'紫のじゅうたんみたい！'],
    ['青いタイルの家',93,48,'オレンジがたくさん実ってるよ'],
    ['いちごの洋菓子店',94,49,'ショーケースにいちごがずらり！'],
    ['青い屋根の島',94,46,'海と屋根が同じ色だね'],
    ['木陰の古書店',94,47,'絵本を探しにまた来よう'],
    ['はちみつ工房',94,46,'はちみつの瓶が金色だよ'],
    ['月面の温室',94,48,'月にも花が咲くんだね']
  ];
  // Each home has its own resident, door centre and a local greeting.
  const residents=[
    [16,'くまのパン屋さん',76,'焼きたてをどうぞ！'],[7,'アヒルのマリン',78,'船が出る前でよかった！'],
    [3,'きつねのコン',71,'紅葉、見ていってね'],[14,'ひつじのモコ',71,'手、冷たくなってない？'],
    [1,'うさぎのミミ',77,'藤の花、いい香りでしょ'],[8,'あらいぐまのロイ',79,'ひまわりが背を越したよ'],
    [18,'こじかのハナ',74,'バラが咲いたの！'],[0,'りすのクルミ',76,'木の上まで聞こえたよ'],
    [30,'カピバラのユズ',78,'海風が気持ちいいねえ'],[4,'ペンギンのペペ',80,'今、港から戻ったよ！'],
    [10,'いぬのサニー',76,'坂道、お疲れさま！'],[26,'ねずみのチク',81,'さすが時間ぴったり！'],
    [5,'みけねこのチャコ',79,'お茶をいれたところよ'],[24,'ひよこのピヨ',75,'田んぼの道、迷わなかった？'],
    [28,'しばいぬのマル',77,'いい器が焼けたよ'],[29,'しまりすのモミ',79,'お団子、ひとついかが？'],
    [2,'こぐまのハチ',78,'山道、大変だったね'],[23,'こぶたのピーチ',79,'甘い香りがするでしょ'],
    [6,'ぞうのパオ',75,'雲の上までありがとう！'],[22,'ふくろうのホシ',80,'今夜は星がよく見えるよ'],
    [11,'はりねずみのチクル',76,'丸い扉が目印だよ'],[21,'こいぬのバニラ',80,'新作の味、当ててみて！'],
    [13,'かわうそのカイ',80,'湖を一周してきたよ'],[19,'くろねこのベル',81,'ちょうど調律が終わったよ'],
    [9,'パンダのロン',80,'竹の葉がさらさら鳴るね'],[27,'アルパカのララ',82,'ラベンダーを摘んでたの'],
    [20,'レッサーパンダのリン',79,'オレンジが食べごろだよ'],[15,'とらねこのミル',82,'ケーキが焼けたよ！'],
    [31,'かめのウミ',81,'島まで来てくれたんだね'],[12,'コアラのヨム',80,'本の続きが気になってね'],
    [25,'ビーバーのダム',82,'はちみつ、ひとさじどう？'],[17,'かえるのルナ',84,'ここから地球が見えるよ！']
  ];
  const thanks=['宝物にするね','これで船に乗れる！','海の色がきれい！','明日から使うね！','パンに塗ってみよう','大事にしまっておくよ','甘い香りがする！','誕生日、覚えててくれた！','返事を書かなきゃ','晴れ姿が楽しみだね','この灯台、行ってみたい','肉球のはんこだ！','前の席だ、やった！','まだ温かいね','巻いてみようかな','続きが読める！','一杯いれていく？','何色が咲くかな？','どっちの色にしよう？'];
  // A seeded permutation shared by both devices. One circuit visits every address.
  let routeDay,order;
  function address(day,idx){
    if(routeDay!==day){
      routeDay=day;
      order=towns.map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){
        const j=window.Plush.roll(day*101+i)%(i+1);
        [order[i],order[j]]=[order[j],order[i]];
      }
    }
    return order[(idx+order.length)%order.length];
  }
  const letters=[
    ['誕生日カード','お父さんから、今日６歳になる娘さんへ。','ろうそくを吹き消す前に届けたいな。','窓の向こうから、誕生日の歌が聞こえてきたよ。'],
    ['転校した友だちからの手紙','引っ越してから、初めてのお便りだって。','差出人の横に、ふたりの似顔絵があるよ。','ポストまで走ってきて、すぐに封を開けてたよ。'],
    ['結婚式の招待状','花嫁さんから、小学校の恩師に招待状だよ。','封筒のすみに、花の絵が描いてあるね。','先生、昔の卒業写真を出してきたよ。'],
    ['旅先からの絵はがき','旅行中のお母さんから、お留守番中の家族へ。','切手もはがきも、同じ灯台の絵だ！','次は家族みんなで行くんだって。'],
    ['お礼の手紙','迷子の犬を見つけてくれた人へ、お礼だよ。','封筒に、小さな肉球のスタンプがあるね。','「あの子、元気なんだね」って笑ってたよ。'],
    ['コンサートのチケット','初めての舞台に立つ娘さんから、ご両親へ。','一番前の席をふたつ、取ってくれたんだって。','ふたりでカレンダーに大きな丸をつけてたよ。']
  ];
  const parcels=[
    ['焼きたてのパン','パン屋さんから、常連さんに焼きたてを届けるよ。','袋からバターのいい匂い。おなかが鳴りそう。','玄関でパンを待ってたのは、子犬のほうだった！'],
    ['手編みのマフラー','おばあちゃんから、寒がりのお孫さんへ。','箱から毛糸が一本。引っ張らないようにしよう。','首にふた巻きしても、まだ余ってる！'],
    ['新しい絵本','待ちに待った絵本の続きが、本屋さんから届いたよ。','今度の表紙は、空を飛ぶくじらだって。','もう玄関に座って、１ページ目を開いてるよ。'],
    ['コーヒー豆','喫茶店の店主さんが選んだ、今月の豆だよ。','かばんの中まで、香ばしい匂いになったよ。','家の中から、豆をひく音が聞こえてきたよ。'],
    ['花の種','花屋さんから、庭づくりを始めたふたりへ。','何色が咲くかは、花が開くまで秘密だって。','玄関にはもう、空の鉢がふたつ並んでたよ。'],
    ['おそろいのマグカップ','新居のお祝いに、青と白のカップが一組。','陶器だから、箱を両手でしっかり支えよう。','ふたりとも青がいいって、じゃんけんしてたよ。']
  ];
  const surprises=[
    ['map','番地が似てるなぁ。地図で確認しよう'],
    ['tea','お茶をひと口。さあ、もうひと頑張り'],
    ['phone','はい、お荷物のお問い合わせですね。'],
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
    const time=now+32400000,day=Math.floor(time/86400000),elapsed=(time%86400000-28800000)/1000;
    if(holiday(day))return {day,holiday:true,live:false,done:false,count:0,delivered:0,tip:0};
    const live=elapsed>=0&&elapsed<39600,done=elapsed>=39600;
    const span=spans[tier];
    // Half an hour for lunch. Round lengths divide both halves or use the final part for paperwork.
    const morning=Math.floor(14400/span),count=morning+Math.floor(23400/span);
    const lunch=elapsed>=14400&&elapsed<16200;
    const total=elapsed<14400?Math.min(morning*span,elapsed):morning*span+Math.max(0,elapsed-16200);
    const idx=Math.max(0,Math.min(count-1,Math.floor(total/span)));
    const rand=s=>window.Plush.roll(day*1357+idx*97+s);
    const town=address(day,idx),from=address(day,idx-1);
    const [place,slotX,slotY,detail]=towns[town];
    const stop={town,from,slotX,slotY,place,origin:towns[from][0]};
    const goal=event(day),special=idx%19===day%19;
    const [guest,name,door,greeting]=residents[town];
    const tip=stops(day,tier).find(s=>s.idx===idx)?.value||0;
    const visit=!!tip||rand(63)<65;
    const box=special?!!goal[3]:rand(7)<38,hand=box||(special&&!!goal[4]);
    const pool=box?parcels:letters;
    const pick=(idx+day+Math.floor(idx/13)*2)%pool.length;
    const [item,intro,journey,ending]=special?goal[1]:pool[pick];
    const icon=special?events.indexOf(goal):(box?13:7)+pick;
    const customer=visit||hand;
    const reply=thanks[icon];
    const hello=rand(126)<60?greeting:['待ってたよ！','しし丸だ！','いつもありがとう','あっ、うちの荷物？','はーい、今出ます！'][rand(225)%5];
    const ms=Math.round((total-idx*span)*1000),sec=ms/1000,phase=ms/(span*1000);
    const [extra,line]=tip?['salute','お礼を言って、次の配達へ！']:rand(18)<10?mishaps[rand(91)%4]:special?['salute','お受け取り、ありがとうございます！']:surprises[rand(22)%surprises.length];
    const steps=[
      [.11,'sort','宛先を確認中',intro],
      [.19,'map','道順を確認中',intro],
      [.39,'ride','移動中',journey],
      [.54,box?'carry':'walk','玄関へ',journey],
      [.65,box?'box':'letter','お届け中',hand?'郵便です。こちらにサインをお願いします！':customer?'お手紙です。どうぞ！':'ポストの奥まで、そっと入れるよ。'],
      [.74,hand?'write':'stamp','配達完了',hand?'サインをいただいて、直接お渡ししたよ。':customer?'お手紙を直接お渡ししたよ。':'ポストに入れたよ。気づいてくれるかな？'],
      [.86,extra,'配達のひとこま',extra==='tea'||extra==='stretch'?detail:line],
      [1,idx===count-1?'salute':'leave','配達を終えて',ending]
    ];
    const i=Math.max(0,steps.findIndex(s=>s[0]>phase)),[end,pose,title,say]=steps[i],start=steps[i-1]?.[0]||0;
    const finalising=live&&(phase>=1||elapsed<14400&&elapsed>=morning*span);
    const delivered=done?count:lunch?morning:live?idx+Number(phase>=.65):0;
    if(lunch||finalising){
      if(lunch||elapsed<14400){stop.town=from;stop.place=stop.origin}
      const rest=[['bento','お弁当、今日は何が入ってるかな'],['eat','いただきます！'],['tea','午後の分も届けてくるね']];
      const [pose,say]=lunch?rest[Math.floor((elapsed-14400)/600)]:['write','配達件数を確認中だよ'];
      return {day,live,done,count,idx,...stop,item,box,sec,pose,title:lunch?'お昼休み ・ 12時30分に再開':'配達記録',say,delivered,phase:0,
        progress:0,goal:event(day)};
    }
    return {day,live,done,count,idx,...stop,item,box,sec,pose,title,say,delivered,phase,hand,guest,name,door,greeting:hello,detail,tip,customer,reply,icon,delivery:true,
      departing:phase<.19,progress:(phase-start)/(end-start),goal:event(day)};
  }
  // A whole house is one unit of forward travel. Keep the same view across
  // the delivery counter rollover, route checks, and the midday break.
  function streetView(r,motion){
    const ride=r.pose==='ride',approach=r.pose==='walk'||r.pose==='carry',leave=r.pose==='leave';
    const t=approach?Math.min(1,r.progress*1.32):r.progress;
    const travel=.68*t+.32*t*t*(3-2*t);
    const paused=!r.delivery&&r.delivered<r.count;
    let distance=r.idx+1;
    if(r.departing||paused)distance=r.idx+.18;
    else if(ride)distance=r.idx+.18+.60*travel;
    else if(approach)distance=r.idx+.78+.22*travel;
    else if(leave)distance+=.18*travel;
    if(!motion)distance=Math.round(distance);
    const block=Math.floor(distance);
    return {block,pan:distance-block,left:address(r.day,block-1),right:address(r.day,block),travel};
  }
  // Each purchase starts a new level, superseding the previous shared selection.
  function selectedRoom(level,choice){
    if(choice?.level!==level||!Number.isInteger(choice.id)||choice.id<0||choice.id>level)return level;
    return choice.id;
  }
  return {holiday,festive,towns,rooms,vehicles,limits,coins,ride,balance,tipSchedule,route,streetView,selectedRoom};
})();
