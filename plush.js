// Fixed art catalog. Keep the old filename-to-label mapping for saved items.
window.Plush=(()=>{
  const items=['花びん','マグカップ','香水びん','ランプ','ジャム','紅茶缶','植木鉢','キャンドル'];
  const patterns=['星空','花園','木の葉','雪の日','水玉','朝日'];
  const kinds=['くま','ねこ','うさぎ','こいぬ','あざらし','こぐま','ウーパールーパー','ひよこ'];
  const shades=['いちご','あんず','はちみつ','抹茶','ミント','ラムネ','あじさい','すみれ','さくら','ココア'];
  const legacy=k=>typeof k==='string'&&/^\d{5}-[01]-i?[0-9a-f]{24}$/.test(k);
  function oldName(key){
    if(!legacy(key))throw Error('アイテムを確認できません');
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
      return {name:patterns[motif]+'の'+items[kind]};
    }
    return {name:shades[h]+'の'+kinds[kind]};
  }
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
  const valid=k=>modern(k)||legacy(k);
  const traits=k=>modern(k)?{name:names[id(k)]}:oldName(k);
  const oldImages=new Map();
  const image=k=>modern(k)?'bg/goods/'+id(k)+'.webp':oldImages.get(k)||'bg/life/prop15.webp';
  const previous='room-plush-v1',shared='room-goods-v1';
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
    // Earlier versions saved actual PNG thumbnails. Never regenerate those images.
    const loading=new Map();
    function restore(key){
      if(!legacy(key)||oldImages.has(key))return Promise.resolve();
      if(!loading.has(key))loading.set(key,bucket.download(previous+'/'+key+'.png').then(({data,error})=>{
        if(data&&!error)oldImages.set(key,URL.createObjectURL(data));
      }).catch(()=>{}).finally(()=>loading.delete(key)));
      return loading.get(key);
    }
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
      if(error||!data)throw Error('コレクションを読み込めませんでした');
      return data.map(f=>f.name);
    }
    const personal=tag=>'room-goods-v2-'+tag;
    async function draws(folder){
      const entries=await files(folder);
      const paths=entries.filter(n=>/^\d\d\.json$/.test(n)).sort();
      if(paths.some((n,i)=>n!==filename(i)))throw Error('記録を確認できません');
      return Promise.all(paths.map(n=>read(folder+'/'+n)));
    }
    async function load(tag){
      const [mine,prior,old]=await Promise.all([draws(personal(tag)),draws(shared),files(previous)]);
      if(mine.some(k=>!k.endsWith(tag)))throw Error('記録を確認できません');
      while(old.length&&old.length%100===0){
        const more=await files(previous,old.length);
        if(!more.length)break;
        old.push(...more);
      }
      // Import earlier draws in place. Only the original drawer keeps each item.
      const fresh=prior.filter(k=>k.endsWith(tag)).concat(mine);
      const legacyKeys=old.map(n=>n.replace(/\.png$/,'')).filter(k=>legacy(k)&&k.endsWith(tag)).reverse();
      return {fresh,old:legacyKeys,count:mine.length};
    }
    function filename(i){return String(i).padStart(2,'0')+'.json'}
    async function owns(key,name){
      if(!valid(key)||!name)return false;
      const tag=await owner(name);
      if(!key.endsWith(tag))return false;
      const {fresh,old}=await load(tag);
      return fresh.includes(key)||old.includes(key);
    }
    async function list(name,start=0){
      const {fresh,old}=await load(await owner(name));
      const keys=fresh.slice().reverse().concat(old).slice(start,start+24);
      await Promise.all(keys.map(restore));
      return {keys,total:new Set(fresh.map(id)).size,more:start+24<fresh.length+old.length};
    }
    // Receipts are immutable. A paid prize is itself the debit, so a failed
    // upload never costs a coin and earlier free prizes remain untouched.
    const purse=tag=>'room-coins-v1-'+tag;
    async function status(name){
      const tag=await owner(name);
      const [{fresh,count},receipts]=await Promise.all([load(tag),files(purse(tag))]);
      const earned=receipts.filter(k=>/^\d{5}-[0-7]\.json$/.test(k)).map(k=>k.slice(0,-5));
      const coins=Math.max(0,earned.length-fresh.filter(k=>k[6]==='c').length);
      const remaining=names.map((_,n)=>n).filter(n=>!fresh.some(k=>id(k)===n));
      return {remaining,tag,count,earned,coins,total:names.length-remaining.length};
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
      if(Number(error.statusCode)!==409&&!/duplicate|exists/i.test(error.message||''))throw Error('保存できませんでした。コレクションを確認してね');
      const winner=await read(file);
      if(winner.endsWith(tag))return winner;
      throw Error('保存できませんでした。コレクションを確認してね');
    }
    return {list,status,claim,draw,restore,owns};
  }
  return {traits,image,valid,legacy,owner,offer,vault};
})();
