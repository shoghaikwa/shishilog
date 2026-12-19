// v1 is immutable: the shared filename reproduces the same miniature on either phone.
window.Plush=(()=>{
  const kinds=['くま','ねこ','うさぎ','こいぬ','あざらし','こぐま','ウーパールーパー','ひよこ'];
  const shades=['いちご','あんず','はちみつ','抹茶','ミント','ラムネ','あじさい','すみれ','さくら','ココア'];
  const colors=['ea7983','ec9655','efba51','a9c570','64bca8','6eafdd','838fda','b591d9','ec97bc','bd825b'];
  const charms=['✦','✿','☾','♪','★','❄','♣','⚓','☀','♦'];
  const valid=k=>typeof k==='string'&&/^\d{5}-[01]-[0-9a-f]{24}$/.test(k);
  function traits(key){
    if(!valid(key))throw Error('アイテムを確認できません');
    // 128-bit state, including the original day/turn, not a 32-bit hash of all draws.
    const [day,turn,tag]=key.split('-');
    let [a,b,c]=tag.match(/.{8}/g).map(v=>parseInt(v,16)),d=Number(day)*2+Number(turn);
    function rand(){
      const t=(a^(a<<11))>>>0;
      a=b;b=c;c=d;d=(d^(d>>>19)^t^(t>>>8))>>>0;
      return d/4294967296;
    }
    for(let i=0;i<48;i++)rand();
    const kind=Math.floor(rand()*8),h=Math.floor(rand()*10);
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
    const {kind,h,rand}=traits(key),D=depth(kind,rand);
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
      return [0,1].map(i=>d+'-'+i+'-'+tag).filter(k=>!items.includes(k));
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
