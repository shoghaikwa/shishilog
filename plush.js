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
  const modern=k=>typeof k==='string'&&/^\d{5}-[01]-g(?:[012]\d|30)[0-9a-f]{24}$/.test(k);
  const valid=k=>modern(k)||legacy(k);
  const traits=k=>modern(k)?{name:names[id(k)]}:oldName(k);
  const oldImages=new Map();
  const image=k=>modern(k)?'bg/goods/'+id(k)+'.webp':oldImages.get(k)||'bg/life/prop15.webp';
  const previous='room-plush-v1',folder='room-goods-v1';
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
    async function read(filename){
      if(records.has(filename))return records.get(filename);
      const {data,error}=await bucket.download(folder+'/'+filename);
      if(error||!data)throw Error('記録を確認できません');
      const key=JSON.parse(await data.text());
      if(!modern(key))throw Error('記録を確認できません');
      records.set(filename,key);
      return key;
    }
    async function files(path,offset=0){
      const {data,error}=await bucket.list(path,{limit:100,offset,search:'',sortBy:{column:'name',order:'asc'}});
      if(error||!data)throw Error('コレクションを読み込めませんでした');
      return data.map(f=>f.name);
    }
    async function load(){
      const [entries,old]=await Promise.all([files(folder),files(previous)]);
      while(old.length&&old.length%100===0){
        const more=await files(previous,old.length);
        if(!more.length)break;
        old.push(...more);
      }
      const filesInOrder=entries.filter(n=>/^\d\d\.json$/.test(n)).sort();
      const fresh=await Promise.all(filesInOrder.map(read));
      if(new Set(fresh.map(id)).size!==fresh.length||filesInOrder.some((n,i)=>n!==filename(i)))throw Error('記録を確認できません');
      return {fresh,old:old.map(n=>n.replace(/\.png$/,'')).filter(legacy).reverse()};
    }
    function filename(i){return String(i).padStart(2,'0')+'.json'}
    async function list(start=0){
      const {fresh,old}=await load();
      const keys=fresh.slice().reverse().concat(old).slice(start,start+24);
      await Promise.all(keys.map(restore));
      return {keys,total:fresh.length,more:start+24<fresh.length+old.length};
    }
    async function status(d,name){
      const [{fresh,old},tag]=await Promise.all([load(),owner(name)]);
      const used=new Set(fresh.concat(old).filter(k=>k.startsWith(d+'-')&&k.endsWith(tag)).map(k=>Number(k[6])));
      const next=[0,1].filter(n=>!used.has(n));
      const remaining=names.map((_,n)=>n).filter(n=>!fresh.some(k=>id(k)===n));
      return {remaining,tag,next,left:Math.min(next.length,remaining.length),total:fresh.length};
    }
    // The Nth shared draw always claims the same immutable path. If both phones
    // race, the loser reloads the shared list before choosing another item.
    async function draw(d,name){
      for(let attempt=0;attempt<3;attempt++){
        const {remaining,next,tag,total}=await status(d,name);
        if(!remaining.length)throw Error('全31種類そろったよ！');
        if(!next.length)throw Error('今日は２回引いたよ。また明日！');
        if(Math.floor((Date.now()+32400000)/86400000)!==d)throw Error('日付が変わったよ。もう一度試してね');
        const n=remaining[Math.floor(Math.random()*remaining.length)];
        const key=d+'-'+next[0]+'-g'+String(n).padStart(2,'0')+tag;
        const file=filename(total);
        const {error}=await bucket.upload(folder+'/'+file,new Blob([JSON.stringify(key)],{type:'application/json'}),{contentType:'application/json',upsert:false});
        if(!error){records.set(file,key);return key}
        if(Number(error.statusCode)!==409&&!/duplicate|exists/i.test(error.message||''))break;
        const winner=await read(file);
        if(winner.endsWith(tag))return winner;
      }
      throw Error('保存できませんでした。コレクションを確認してね');
    }
    return {list,status,draw,restore};
  }
  return {traits,image,valid,legacy,owner,vault};
})();
