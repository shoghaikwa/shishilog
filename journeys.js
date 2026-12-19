window.Journeys=(()=>{
  // Place, location, scene, souvenir, a line on the back of the print.
  const stops=[
    '北海道 小樽運河 snow 🧀 運河に灯りがふたつ、ゆらゆら。',
    '青森 奥入瀬 forest 🍎 水の音を聞きながら、りんご休憩。',
    '岩手 小岩井牧場 hill 🥛 牧場の朝、鼻にミルクがついたよ。',
    '宮城 松島 sea 🦪 島が多くて数えきれなかったよ。',
    '秋田 田沢湖 lake 🐕 湖の青と秋田犬、どっちも忘れられない。',
    '山形 蔵王 snow 🍒 雪のおばけと背くらべ！',
    '福島 会津若松 castle 🍑 お城の白い壁、まぶしかったな。',
    '茨城 ひたちなか flower 🍠 空まで続くお花の丘を歩いたよ。',
    '栃木 日光 shrine 🍓 石段、最後まで登れたよ。',
    '群馬 草津 spring ♨️ 湯けむりで、たてがみまでふわふわ。',
    '埼玉 長瀞 forest 🍧 川下りのあとのかき氷、最高！',
    '千葉 銚子 sea 🥜 朝日をいちばんに見つけたよ。',
    '東京 浅草 city 🍡 東京の空、今日は高いね。',
    '神奈川 横浜 city 🥟 港の灯りを見ながら、ほかほかの一口。',
    '新潟 越後湯沢 snow 🍙 雪景色の中で食べたおにぎりだよ。',
    '富山 立山 snow 🦐 雪の壁に、ぼくの声が返ってきた！',
    '石川 兼六園 forest 🍵 お庭でひと休み。お茶にしよう。',
    '福井 東尋坊 sea 🦀 波の音が大きくてびっくり！',
    '山梨 河口湖 fuji 🍇 逆さ富士、見えるかな？',
    '長野 上高地 hill 🍎 あの山、今度はふたりと一緒に。',
    '岐阜 白川郷 snow 🍘 雪の屋根が三角のおにぎりみたい。',
    '静岡 三保松原 fuji 🍊 海と富士山を一枚に収めたよ。',
    '愛知 名古屋城 castle 🍤 金のしゃちほこ、きらっと光った！',
    '三重 伊勢 shrine 🦞 木漏れ日の参道を一歩ずつ。',
    '滋賀 琵琶湖 lake 🚲 ずっと向こうまで湖だったよ。',
    '京都 伏見稲荷 shrine 🦊 鳥居の向こうに、また鳥居！',
    '大阪 大阪城 castle 🐙 お城を眺めてたこ焼き待ち。',
    '兵庫 神戸 city 🍮 夜の港は宝石箱みたい。',
    '奈良 奈良公園 forest 🦌 鹿さんとぺこり、ぺこり。',
    '和歌山 白浜 sea 🐼 砂浜に足あとを残してきたよ。',
    '鳥取 鳥取砂丘 dune 🍐 風が砂にしましまを描いたよ。',
    '島根 出雲 shrine 🐇 ふたりのこともお願いしてきたよ。',
    '岡山 倉敷 lake 🍑 川沿いをのんびりお散歩。',
    '広島 宮島 shrine 🍁 海に浮かぶ鳥居を見たよ。',
    '山口 角島 sea 🐡 橋の先まで海が透けてた！',
    '徳島 鳴門 sea 🍜 うずしおを見てたら目が回ったよ。',
    '香川 高松 sea 🍜 おうどん、おかわりしちゃった。',
    '愛媛 道後温泉 spring 🍊 ぽかぽかのうちに帰ってきたよ。',
    '高知 桂浜 sea 🐟 波が足もとまで追いかけてきた！',
    '福岡 博多 city 🍜 屋台の明かりに吸い寄せられたよ。',
    '佐賀 嬉野 spring 🍵 湯あがりのお茶でひと息。',
    '長崎 稲佐山 city 🍰 夜景をひとさじ持って帰りたいな。',
    '熊本 阿蘇 hill 🍉 草原で大の字になってみたよ。',
    '大分 別府 spring 🥚 温泉たまご、上手にできた！',
    '宮崎 高千穂峡 forest 🥭 滝のしぶきが鼻にぽつん。',
    '鹿児島 桜島 hill 🍠 山に大きな雲の帽子！',
    '沖縄 石垣島 sea 🐚 貝がらに波の音を詰めてきたよ。'
  ].map(s=>s.split(' '));
  const souvenirs='チーズ りんご 牧場ミルク かき 秋田犬の置物 さくらんぼ 桃 焼きいも いちご 湯の花 かき氷 落花生 お団子 ぎょうざ おにぎり 白えび 加賀のお茶 越前がに ぶどう りんごパイ 五平もち みかん エビフライ 伊勢えび 自転車の模型 きつねのお面 たこ焼き 神戸プリン 鹿の置物 パンダのぬいぐるみ 梨 うさぎのお守り 白桃 もみじ饅頭 ふぐの置物 徳島ラーメン 讃岐うどん みかんジュース かつお 博多ラーメン 嬉野茶 カステラ すいか 温泉たまご マンゴー さつまいも 貝がら'.split(' ');
  // One return a day, on the first delivery round. Both phones see the same trip.
  function state(d,now,away){
    const first=Array.from({length:18},(_,i)=>d*144+i).find(away);
    const ready=first!==undefined&&now>=(first+1)*600000;
    const day=ready?d:d-1,index=((day*17)%47+47)%47;
    const [region,spot,scene,souvenir,line]=stops[index];
    return {day,ready,index,region,spot,scene,souvenir,line,item:souvenirs[index]};
  }
  function print(t){
    const {index,region,spot,scene:s}=t;
    const panel=['snow','forest','hill','sea','lake','castle','flower','shrine','spring','city','fuji','dune'].indexOf(s);
    const left=panel%4*100/3,top=Math.floor(panel/4)*50;
    const pose=['wave','salute','map','tea','letter','bento','camera','ribbon'][index%8];
    return '<div class="jr-print"><div style="background-position:'+left+'% '+top+'%"></div>'+
      '<img src="room-poses/'+(pose==='camera'?'lounge/camera':pose)+'.webp" alt=""><strong>'+region+' ・ '+spot+'</strong></div>';
  }
  return {stops,state,print};
})();
