// v1 is immutable: the shared filename reproduces the same miniature on either phone.
window.Plush=(()=>{
  const items=['花びん','マグカップ','香水びん','ランプ','ジャム','紅茶缶','植木鉢','キャンドル'];
  const patterns=['星空','花園','木の葉','雪の日','水玉','朝日'];
  function miniature({kind,h,rand,motif}){
    let profile=Array.from({length:14},(_,i)=>i<8?+(i===kind):rand()*2-1);
    for(const [layer,[weights,bias]] of window.itemModel.entries()){
      const next=bias.slice();
      for(let i=0;i<profile.length;i++)for(let j=0;j<next.length;j++)next[j]+=profile[i]*weights[i][j];
      profile=layer===window.itemModel.length-1?next.map(v=>15+10*v):next.map(Math.tanh);
    }
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d');g.scale(4,4);g.translate(kind===1?27:32,0);
    const col='#'+colors[h],ivory='#fff1cc',gold='#ecb854',ink='#754024';
    const top=[13,22,21,12,20,15,33,31][kind]+rand()*3,bot=kind===3?39:58;
    const r=profile[0],base=profile[47],mid=(top+bot)/2;
    function glaze(w,color){
      const a=g.createLinearGradient(-w,0,w,0);
      for(const [t,v] of [[0,'#623421'],[.08,color],[.35,'#fff6df'],[.7,color],[1,'#673227']])a.addColorStop(t,v);
      return a;
    }
    function oval(x,y,w,v,fill){
      g.beginPath();g.ellipse(x,y,w,v,0,0,7);g.fillStyle=fill;g.fill();
    }
    function band(y,w,height,color){
      g.fillStyle=glaze(w,color);g.fillRect(-w,y,w*2,height);oval(0,y+height,w,2,g.fillStyle);oval(0,y,w,2,color);
    }
    if(kind===1){
      oval(21,39,11.5,12.5,glaze(30,col));
      g.globalCompositeOperation='destination-out';oval(21,39,6.8,7.4,ink);g.globalCompositeOperation='source-over';
    }
    if(kind===3){band(55,14,3,gold);band(32,3,21,gold);oval(0,39,7,7,'#ffde82')}
    if(kind===6){
      for(let i=-3;i<=3;i++){
        g.save();g.translate(0,top);g.rotate(i*.31);
        oval(0,-12,5,13+rand()*4,i%2?'#467655':'#80ab63');
        oval(-1,-11,.6,10,'#c6d982');g.restore();
      }
    }
    if(kind===7){
      g.fillStyle=ink;g.fillRect(-.7,top-9,1.4,10);
      oval(0,top-14,4.6,9,'#ff9424');oval(0,top-12,2.7,6,'#fff09b');
    }
    g.beginPath();
    for(let i=0;i<48;i++)g.lineTo(profile[i],top+(bot-top)*i/47);
    g.quadraticCurveTo(0,bot+5,-base,bot);
    for(let i=47;i>=0;i--)g.lineTo(-profile[i],top+(bot-top)*i/47);
    g.closePath();g.fillStyle=col;g.fill();
    g.save();g.clip();
    const shadow=g.createLinearGradient(-21,0,21,0);
    for(const [p,v] of [[0,'#51190290'],[.22,'#fff4'],[.34,'#fff7'],[.62,'#fff0'],[1,'#4517049c']])shadow.addColorStop(p,v);
    g.fillStyle=shadow;g.fillRect(-27,0,54,64);
    g.strokeStyle='#68361863';g.lineWidth=.9;g.stroke();
    const ribbon=rand()>.5?gold:ivory;
    if(rand()<.45){
      g.fillStyle='#fff3c14d';
      for(let x=-24;x<24;x+=5)g.fillRect(x,top,1.2,bot-top);
    }
    g.fillStyle=ribbon;g.fillRect(-25,bot-3,50,1);g.fillRect(-25,top+4,50,.65);
    const count=5+Math.floor(rand()*5);
    for(let i=-count;i<=count;i++){
      oval(i*40/count,bot-5,.64,.64,ivory);
      oval(i*40/count,top+6,.64,.64,ivory);
    }
    const cy=mid+(kind===0?4:1);
    oval(0,cy,8.3,8.3,gold);oval(0,cy,7.5,7.5,ivory);
    g.save();g.translate(0,cy);g.rotate(rand()*.6-.3);
    const accent=['#c58122','#b44a50','#437b56','#426b98','#825691','#ec8332'][motif];
    if(motif===0){
      g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,v=i%2?3:6;g.lineTo(v*Math.sin(a),-v*Math.cos(a))}g.fillStyle=accent;g.fill();
    }else if(motif===2){
      g.rotate(.6);oval(0,0,3.6,6,accent);oval(0,1,.4,5,ivory);
    }else{
      for(let i=0;i<6;i++){g.rotate(Math.PI/3);oval(0,-4,motif===3?.55:1.6,motif===3?2.6:1.75,accent)}
      oval(0,0,motif===5?3:2,motif===5?3:2,motif===3?accent:gold);
    }
    g.restore();g.restore();
    oval(0,top,r,2.6,ivory);
    if(kind===0||kind===1)oval(0,top,r-1.4,1.95,kind===1?'#653521':'#663020');
    if(kind===2){band(top-5,r+1,5,gold);oval(0,top-9,7,6,glaze(7,col))}
    if(kind===4||kind===5)band(top-5,r+1,5,kind===4?'#ad432f':gold);
    if(kind===6)band(top,r+1.2,3,col);
    if(kind===3)band(37,base+.6,1,gold);
    return c.toDataURL('image/png');
  }
  const kinds=['くま','ねこ','うさぎ','こいぬ','あざらし','こぐま','ウーパールーパー','ひよこ'];
  const shades=['いちご','あんず','はちみつ','抹茶','ミント','ラムネ','あじさい','すみれ','さくら','ココア'];
  const colors=['ea7983','ec9655','efba51','a9c570','64bca8','6eafdd','838fda','b591d9','ec97bc','bd825b'];
  const charms=['✦','✿','☾','♪','★','❄','♣','⚓','☀','♦'];
  const valid=k=>typeof k==='string'&&/^\d{5}-[01]-i?[0-9a-f]{24}$/.test(k);
  function traits(key){
    if(!valid(key))throw Error('アイテムを確認できません');
    // 128-bit state, including the original day/turn, not a 32-bit hash of all draws.
    const [day,turn,token]=key.split('-');
    const item=token.startsWith("i"),tag=token.slice(-24);
    let [a,b,c]=tag.match(/.{8}/g).map(v=>parseInt(v,16)),d=Number(day)*2+Number(turn);
    function rand(){
      const t=(a^(a<<11))>>>0;
      a=b;b=c;c=d;d=(d^(d>>>19)^t^(t>>>8))>>>0;
      return d/4294967296;
    }
    for(let i=0;i<(item?97:48);i++)rand();
    const kind=Math.floor(rand()*8),h=Math.floor(rand()*10);
    if(item){
      const motif=Math.floor(rand()*patterns.length);
      return {kind,h,rand,motif,item,name:patterns[motif]+'の'+items[kind]};
    }
    return {kind,h,rand,name:shades[h]+'の'+kinds[kind]};
  }
  let layers;
  function unpack([scale,s]){
    const raw=atob(s),v=new Float32Array(raw.length/2);
    for(let i=0;i<v.length;i++)v[i]=((raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8))<<16>>16)*scale;
    return v;
  }
  function depth(kind,rand){
    layers??=window.plushModel.map(l=>l.map(unpack));
    let x=Array.from({length:14},(_,i)=>i<8?Number(i===kind):rand()*2-1);
    for(const [w,b] of layers){
      const y=b.slice();
      for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++)y[j]+=x[i]*w[i*y.length+j];
      x=y.length===2048?y:y.map(k=>Math.max(0,k));
    }
    return x;
  }
  const cache=new Map();
  function image(key){
    if(cache.has(key))return cache.get(key);
    const info=traits(key);
    if(info.item){
      const url=miniature(info);
      if(cache.size>=32)cache.delete(cache.keys().next().value);
      cache.set(key,url);return url;
    }
    const {kind,h,rand}=info,D=depth(kind,rand);
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,256);
    const rgb=colors[h].match(/../g).map(s=>parseInt(s,16)),patch=rand(),freq=2+rand()*4,tint=.86+rand()*.22;
    function val(x,y){
      const a=Math.abs(x-128)/4,b=y/4,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,k=i+j*32;
      if(i>=31||j<0||j>=63)return -3;
      return (D[k]*(1-u)+D[k+1]*u)*(1-v)+(D[k+32]*(1-u)+D[k+33]*u)*v;
    }
    for(let y=1;y<255;y++)for(let x=1;x<255;x++){
      const z=val(x,y),noise=rand()-.5;
      if(z+noise*.48<=0)continue;
      const dx=val(x+2,y)-val(x-2,y),dy=val(x,y+2)-val(x,y-2);
      const shade=.52+.43*Math.sqrt(z/15)+.18*Math.tanh(.7*dx+dy)+noise*.19;
      const u=(x-128)/4,v=y/4;
      const bib=(u/9)**2+((v-46)/8)**2<1;
      const light=bib||((u/14)**2+((v-30)/10)**2<1&&patch<.52);
      const mark=v<21&&Math.cos(u*.52+Math.sin(v*.23))>1-.5*patch||v>52&&Math.sin(v*freq*.21)>.4;
      const k=(y*256+x)*4;
      for(let i=0;i<3;i++)pixels.data[k+i]=(light?254-i*13:rgb[i]*tint+(mark?32:0))*shade;
      pixels.data[k+3]=255;
    }
    ctx.putImageData(pixels,0,0);ctx.scale(4,4);
    const oval=(x,y,w,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,r,0,0,Math.PI*2);ctx.fill()};
    const eye=6+rand()*2.4,ey=26+rand()*3,smile=rand()<.17;
    ctx.lineCap='round';ctx.strokeStyle='#472a22';ctx.lineWidth=.85;
    for(const sign of [-1,1]){
      const x=32+sign*eye;
      oval(x+sign*2,ey+3,2.7,1.55,'#fb8379a1');
      if(smile){ctx.beginPath();ctx.arc(x,ey+1,1.6,Math.PI,2*Math.PI);ctx.stroke()}
      else{oval(x,ey,1.52,1.82,'#362119');oval(x-.35,ey-.6,.45,.45,'#fff')}
    }
    oval(32,ey+1.4,1.25,.83,kind===7?'#f3870a':'#573023');
    ctx.beginPath();ctx.moveTo(29.5,ey+3);ctx.quadraticCurveTo(32,ey+5.7,34.5,ey+3);ctx.stroke();
    const accent=Math.floor(rand()*360);
    ctx.textAlign='center';ctx.font='bold 8px sans-serif';
    oval(32,46,5.2,5.2,'hsl('+accent+',49%,41%)');
    ctx.fillStyle='#fff3cb';ctx.fillText(charms[Math.floor(rand()*10)],32,48.7);
    const url=canvas.toDataURL('image/png');
    if(cache.size>=32)cache.delete(cache.keys().next().value);
    cache.set(key,url);return url;
  }
  async function owner(name){
    if(!name)throw Error('ベルから名前を決めてね');
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name));
    return Array.from(new Uint8Array(bytes).slice(0,12),v=>v.toString(16).padStart(2,'0')).join('');
  }
  // One immutable object per name / Tokyo date / turn. Storage rejects racing uploads.
  function vault(bucket){
    const folder='room-plush-v1';
    async function list(offset=0,search=''){
      const {data,error}=await bucket.list(folder,{limit:24,offset,search,sortBy:{column:'name',order:'desc'}});
      if(error||!data)throw Error('コレクションを読み込めませんでした');
      return data.map(f=>f.name.replace(/\.png$/,'')).filter(valid);
    }
    async function slots(d,name){
      const tag=await owner(name),items=await list(0,d+'-');
      return [0,1].map(i=>d+'-'+i+'-i'+tag).filter(k=>!items.includes(k)&&!items.includes(k.replace('-i','-')));
    }
    async function draw(d,name){
      const [key]=await slots(d,name);
      if(!key)throw Error('今日は２回引いたよ。また明日！');
      if(Math.floor((Date.now()+32400000)/86400000)!==d)throw Error('日付が変わったよ。もう一度試してね');
      // A compact thumbnail plus the immutable model seed keeps years of draws small.
      const art=new Image();art.src=image(key);await art.decode();
      const thumb=document.createElement('canvas');thumb.width=thumb.height=64;
      thumb.getContext('2d').drawImage(art,0,0,64,64);
      const png=await new Promise(r=>thumb.toBlob(r,'image/png'));
      if(!png)throw Error('画像を保存できませんでした');
      const {error}=await bucket.upload(folder+'/'+key+'.png',png,{contentType:'image/png',upsert:false});
      if(error)throw Error('保存を確認できません。コレクションを確認してね');
      return key;
    }
    return {list,slots,draw};
  }
  return {image,valid,traits,owner,vault};
})();
