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
      if(error||!data)throw Error('記録を読み込めませんでした');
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
    // One immutable receipt per person and visit. Toys never reduce the total.
    const purse=tag=>'room-coins-v1-'+tag;
    async function receipts(folder){
      const earned=new Set();
      for(let offset=0;;offset+=100){
        const page=await files(folder,offset);
        for(const k of page)if(/^\d{5}-[0-7]\.json$/.test(k))earned.add(k.slice(0,-5));
        if(page.length<100)return {coins:earned.size,earned:[...earned]};
      }
    }
    async function status(name){return receipts(purse(await owner(name)))}
    async function pair(name,partner){
      const mine=purse(await owner(name));
      let other;
      if(partner&&partner!==name)other=purse(await owner(partner));
      else{
        const {data,error}=await bucket.list('',{search:'room-coins-v1-',limit:100,offset:0});
        if(error||!data)throw Error('記録を確認できません');
        const candidates=data.map(f=>f.name).filter(n=>/^room-coins-v1-[a-f0-9]{24}$/.test(n)&&n!==mine);
        if(candidates.length>1)throw Error('相手を確認できません');
        other=candidates[0];
      }
      const [a,b]=await Promise.all([receipts(mine),other?receipts(other):{coins:0}]);
      return [a.coins,b.coins];
    }
    async function claim(slot,name,away){
      if(!slot||offer(Date.now(),away)!==slot)throw Error('また今度ね！');
      const tag=await owner(name);
      const {error}=await bucket.upload(purse(tag)+'/'+slot+'.json',new Blob(['1'],{type:'application/json'}),{contentType:'application/json',upsert:false});
      if(!error)return true;
      if(Number(error.statusCode)===409||/duplicate|exists/i.test(error.message||''))return false;
      throw Error('もう一度タップしてね');
    }
    return {list,status,claim,owns,pair};
  }
  const levels=[[0,'小さな空き瓶'],[10,'陶器の貯金箱'],[30,'木の宝箱'],[50,'銀の宝箱'],[100,'金の宝箱'],[200,'宝石の宝箱'],[500,'宝物庫']];
  function bank(count){
    const index=levels.filter(([n])=>count>=n).length-1;
    return {src:'bg/bank/'+index+'.webp',label:levels[index][1],goal:levels[index+1]?.[0]};
  }
  return {traits,image,valid,id,owner,offer,vault,levels,bank};
})();
