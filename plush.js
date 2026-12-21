// Personal toy inventory. Older receipts are only used to reconcile coins.
window.Plush=(()=>{
  async function owner(name){
    if(!name)throw Error('ベルから名前を決めてね');
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name));
    return Array.from(new Uint8Array(bytes).slice(0,12),v=>v.toString(16).padStart(2,'0')).join('');
  }
  const names=[
    'ミントの電話','目覚まし時計','虹のカメラ','木のラジオ',
    '小さなヨット','海辺の灯台','星空の天球儀','しましま気球',
    '花のポット','星のカップ','花サボテン','チューリップ',
    'ランタン','蓄音機','赤いポスト','宝箱',
    '白いピアノ','タイプライター','花のミシン','古書セット',
    'きのこランプ','香水びん','スノードーム','砂時計',
    '旅のかばん','赤いスクーター','森の家','メリーゴーランド',
    'ピクニックかご','星のランプ','青いじょうろ'
  ];
  const id=k=>Number(k.slice(9,11));
  const modern=k=>typeof k==='string'&&/^\d{5}-[01c]-g(?:[012]\d|30)[0-9a-f]{24}$/.test(k);
  const valid=k=>modern(k)&&k[6]==='c';
  const traits=k=>({name:names[id(k)]});
  const image=k=>'bg/goods/'+id(k)+'.webp';
  // One half-hour visit per two-hour block, stable across reloads, in JST.
  function offer(now,away){
    const minute=Math.floor((now+32400000)/60000),day=Math.floor(minute/1440);
    const block=Math.floor((minute%1440-360)/120);
    if(block<0||block>=8)return '';
    const base=day*144+36+block*12-54;
    const choices=[];
    for(let i=0;i<=9;i++){
      const start=base+i;
      if(![start,start+1,start+2].some(t=>away(t)))choices.push(start);
    }
    let seed=Math.imul(day*8+block+1,0x9e3779b1);
    seed=Math.imul(seed^(seed>>>16),0x85ebca6b);
    const start=choices[((seed^(seed>>>13))>>>0)%choices.length]*600000;
    return now>=start&&now<start+1800000?day+'-'+block:'';
  }
  function vault(bucket){
    const records=new Map();
    async function read(path){
      if(records.has(path))return records.get(path);
      const {data,error}=await bucket.download(path);
      if(error||!data)throw Error('記録を確認できません');
      const key=JSON.parse(await data.text());
      if(!modern(key))throw Error('記録を確認できません');
      records.set(path,key);
      return key;
    }
    async function files(path,offset=0){
      const {data,error}=await bucket.list(path,{limit:100,offset,search:'',sortBy:{column:'name',order:'asc'}});
      if(error||!data)throw Error('おもちゃ箱を読み込めませんでした');
      return data.map(f=>f.name);
    }
    const personal=tag=>'room-toys-v1-'+tag;
    async function draws(folder){
      const entries=await files(folder);
      const paths=entries.filter(n=>/^\d\d\.json$/.test(n)).sort();
      if(paths.some((n,i)=>n!==filename(i)))throw Error('記録を確認できません');
      return Promise.all(paths.map(n=>read(folder+'/'+n)));
    }
    async function load(tag){
      const fresh=await draws(personal(tag));
      if(fresh.some(k=>!valid(k)||!k.endsWith(tag)))throw Error('記録を確認できません');
      return fresh;
    }
    function filename(i){return String(i).padStart(2,'0')+'.json'}
    async function owns(key,name){
      if(!valid(key)||!name)return false;
      const tag=await owner(name);
      return key.endsWith(tag)&&(await load(tag)).includes(key);
    }
    async function list(name){
      const keys=await load(await owner(name));
      return {keys:keys.reverse(),total:keys.length};
    }
    // Receipts are immutable. A paid prize is itself the debit, so a failed
    // upload never costs a coin and earlier free prizes remain untouched.
    const purse=tag=>'room-coins-v1-'+tag;
    async function status(name){
      const tag=await owner(name);
      const [fresh,receipts,prior]=await Promise.all([load(tag),files(purse(tag)),draws('room-goods-v2-'+tag)]);
      const count=fresh.length;
      const earned=receipts.filter(k=>/^\d{5}-[0-7]\.json$/.test(k)).map(k=>k.slice(0,-5));
      const coins=Math.max(0,earned.length-count-prior.filter(k=>k[6]==='c').length);
      const remaining=names.map((_,n)=>n).filter(n=>!fresh.some(k=>id(k)===n));
      return {remaining,tag,count,earned,coins,keys:fresh.slice().reverse(),total:names.length-remaining.length};
    }
    async function claim(slot,name,away){
      if(!slot||offer(Date.now(),away)!==slot)throw Error('また今度ね！');
      const {tag,earned,coins,remaining}=await status(name);
      if(earned.includes(slot))return false;
      if(coins>=remaining.length)throw Error('全種類ぶん貯まったよ！');
      const {error}=await bucket.upload(purse(tag)+'/'+slot+'.json',new Blob(['1'],{type:'application/json'}),{contentType:'application/json',upsert:false});
      if(!error)return true;
      if(Number(error.statusCode)===409||/duplicate|exists/i.test(error.message||''))return false;
      throw Error('もう一度タップしてね');
    }
    // Two devices drawing the same owner's slot share one immutable record.
    async function draw(d,name){
      const {remaining,coins,tag,count}=await status(name);
      if(!remaining.length)throw Error('全31種類そろったよ！');
      if(!coins)throw Error('コインが１枚必要だよ');
      if(Math.floor((Date.now()+32400000)/86400000)!==d)throw Error('日付が変わったよ。もう一度試してね');
      const n=remaining[Math.floor(Math.random()*remaining.length)];
      const key=d+'-c-g'+String(n).padStart(2,'0')+tag;
      const file=personal(tag)+'/'+filename(count);
      const {error}=await bucket.upload(file,new Blob([JSON.stringify(key)],{type:'application/json'}),{contentType:'application/json',upsert:false});
      if(!error){records.set(file,key);return key}
      if(Number(error.statusCode)!==409&&!/duplicate|exists/i.test(error.message||''))throw Error('保存できませんでした。おもちゃ箱を確認してね');
      const winner=await read(file);
      if(winner.endsWith(tag))return winner;
      throw Error('保存できませんでした。おもちゃ箱を確認してね');
    }
    return {list,status,claim,draw,owns};
  }
  return {traits,image,valid,id,owner,offer,vault};
})();
