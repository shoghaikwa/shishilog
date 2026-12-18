// A shared, clock-driven miniature garden. Only an early Sunday harvest is saved.
window.ShishiGarden=(()=>{
  const crops=['いちご','ミニトマト','ブルーベリー','レモン','なす','みかん','パプリカ','ぶどう'];
  const tips=['赤い実のつぶつぶまで、よく見てね。','つやつやの実が、鈴なりになったよ。','小さな青い実がぎゅっと集まったよ。','皮までいい香り。レモネードにしようか。','紫の花の下に、つやつやの実ができたよ。','ひと房ずつ、ふたりで分けよう。','赤と黄色、どっちから食べる？','一粒ずつ、甘くなったよ。'];
  const asset=(kind,n)=>'bg/garden/'+kind+n+'.webp';
  const stages=[
    [0,'種の準備','今週の種が届いたよ。朝の種まきを待っていてね。'],
    [490,'種まき','種をまいて、お水をあげたよ。'],
    [1080,'発芽','土のすき間から、小さな芽が顔を出したよ。'],
    [1930,'ふたば','小さな葉っぱがふたつ、開いたよ。'],
    [2470,'葉が増えたよ','茎が伸びて、新しい葉っぱが出てきたよ。'],
    [3370,'すくすく成長中','葉を広げて、窓からの光をたっぷり浴びてるよ。'],
    [3910,'つぼみ','葉っぱの間に、つぼみを見つけたよ。'],
    [4810,'開花','お花が咲いたよ。次は小さな実がつくよ。'],
    [6250,'実がついたよ','まだ青いね。もう少し色づくのを待とう。'],
    [7690,'食べごろまであと少し','日曜の朝、お水をあげたら摘めるよ。'],
    [9130,'収穫できるよ',''],
    [9730,'収穫しました','']
  ];
  const dayMs=86400000, jst=32400000;
  function state(now,harvest){
    const local=now+jst,day=Math.floor(local/dayMs),weekday=(day+3)%7;
    const monday=day-weekday,week=Math.floor((monday-4)/7);
    // Week 2971 starts on Monday 2026-12-14 (strawberry).
    const id=((week-2971)%crops.length+crops.length)%crops.length,minute=Math.floor(local/60000)%1440;
    const stage=weekday===6&&harvest===monday&&minute>=490?11:
      stages.findLastIndex(s=>s[0]<=weekday*1440+minute);
    const seed=asset('crop',id),basket=asset('crop',id+8);
    const plant=Math.min(7,stage-1),ripe=asset('plant',id+8);
    const src=stage===0?seed:stage===11?basket:stage>=9?ripe:asset('plant',plant);
    const bottom=stage===0||stage===11?0:[10,10,10,11,7,7,7,7,8,8,8,8,15,15,15,15][stage>=9?8+id:plant];
    const waters=minute<490?0:minute<1030?1:2;
    const next=stages[stage+1];
    const due=next?('月火水木金土日'[Math.floor(next[0]/1440)]+'曜 '+Math.floor(next[0]%1440/60)+':'+String(next[0]%60).padStart(2,'0')):'月曜 8:10';
    const upcoming=next?['','種まき','発芽','ふたば','新しい葉','成長','つぼみ','開花','青い実','色づき','収穫開始','自動収穫'][stage+1]:crops[(id+1)%8]+'の種まき';
    const care=stage===11?'収穫までのお世話が完了したよ':waters===2?'朝と夕方の水やりが終わったよ':waters?'朝の水やりは完了。夕方は17:10だよ':'朝8:10にお水をあげるよ';
    return {id,name:crops[id],monday,weekday,minute,waters,stage,src,bottom,seed,basket,ripe,
      title:stages[stage][1],line:stages[stage][2]||tips[id],care,due,upcoming,
      key:[monday,weekday,waters,stage].join('-')};
  }
  // Draw from separate poses; seeds and droplets follow ballistic paths to the soil.
  const cache=new Map();
  function load(src){
    if(!cache.has(src)){
      const image=new Image();image.src=src;
      cache.set(src,image.decode().then(()=>image).catch(e=>{cache.delete(src);throw e}));
    }
    return cache.get(src);
  }
  function play(canvas,g,mode,finish,ready){
    let raf,alive=true;
    const sow=mode==='sow',pick=mode==='pick',offset=sow?3.8:0;
    const plant=sow||g.stage===0?asset('plant',0):pick||g.stage===11?g.ripe:g.src;
    const sources=[...Array.from({length:8},(_,i)=>asset('pose',i)),plant,g.basket,g.seed];
    const ctx=canvas.getContext('2d');
    canvas.width=560;canvas.height=360;
    Promise.all(sources.map(load)).then(images=>{
      if(!alive)return;
      ready?.();
      const start=performance.now();
      function render(now){
        if(!alive||!canvas.isConnected)return;
        const t=(now-start)/1000,w=t-offset;
        const pose=pick?(t<.7?3:7):w<0?(t<.8?0:t<1.17?1:t<2.4?2:3):
          w<.8?4:w<3.85?5:w<4.23?6:w<4.62?4:w<5.85?3:7;
        ctx.clearRect(0,0,560,360);
        const ellipse=(x,y,a,b,c)=>{
          ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill();
        };
        ellipse(177,340,108,9,'#40200d47');ellipse(374,341,49,7,'#40200d55');
        ctx.drawImage(images[pose],0,0,360,360);
        const size=pick?165:137;
        ctx.drawImage(images[pick&&t>.76?9:8],374-size/2,345-size,size,size);
        if(sow&&t>2.4)ctx.drawImage(images[10],28,270,76,76);
        if(!pick&&w>1.38){
          ellipse(372,284,Math.min(23,(w-1.38)*14),4,'#31180b66');
        }
        if(sow&&t>=1.2&&t<2.7){
          for(let i=0;i<4;i++){
            const f=(t-1.2-i*.22)/.52;
            if(f<0||f>1)continue;
            ellipse(262+f*(105+5*i),272-48*f+58*f*f,5,3,'#ffda8c');
          }
        }
        if(!pick&&w>.83&&w<4.35){
          for(let i=0;i<96;i++){
            const f=(w-.83-i*.029)/.55;
            if(f<0||f>1)continue;
            const x=286+f*(72+16*Math.sin(i*3)),y=246-22*f+58*f*f;
            ellipse(x,y,2.4,3.6,'#83d9fd');ellipse(x-.6,y-1,1,1.4,'white');
            if(f>.87)ellipse(x+4,y-7,1.6,2,'#a6e4ff');
          }
        }
        if((pick&&t>.76)||(!pick&&w>5.85)){
          ctx.fillStyle='#fff0a8';ctx.font='26px serif';
          for(let i=0;i<3;i++)ctx.fillText('✦',303+i*60,153+Math.sin(i*4+t*5)*16);
        }
        if(t<(pick?2.9:offset+7.3))raf=requestAnimationFrame(render);
        else finish();
      }
      raf=requestAnimationFrame(render);
    }).catch(()=>{if(alive)finish()});
    return ()=>{alive=false;cancelAnimationFrame(raf)};
  }
  return {state,play};
})();
