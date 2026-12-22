// Shared daily visits and personal coin receipts.
window.Plush=(()=>{
  async function owner(name){
    if(!name)throw Error('ベルから名前を決めてね');
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name));
    return Array.from(new Uint8Array(bytes).slice(0,12),v=>v.toString(16).padStart(2,'0')).join('');
  }
  // Both phones use the same shuffled JST minutes. Keep receipt IDs stable.
  let cachedDay, cachedAway, starts;
  function offer(now,away){
    const minute=Math.floor(now/60000)+540,day=Math.floor(minute/1440);
    if(day!==cachedDay||away!==cachedAway){
      const choices=[];
      for(let i=0;i<=1410;i++){
        const start=day*1440+i-540;
        let free=true;
        for(let t=Math.floor(start/10);t<=Math.floor((start+29)/10);t++){
          if(away(t)){free=false;break}
        }
        if(free)choices.push(i);
      }
      let seed=day;
      starts=[];
      while(choices.length&&starts.length<8){
        seed=(seed+0x9e3779b9)|0;
        let r=Math.imul(seed^(seed>>>16),0x85ebca6b);
        r=Math.imul(r^(r>>>13),0xc2b2ae35);
        const index=((r^(r>>>16))>>>0)%choices.length;
        const [start]=choices.splice(index,1);
        if(starts.every(other=>Math.abs(other-start)>30))starts.push(start);
      }
      starts.sort((a,b)=>a-b);
      cachedDay=day;cachedAway=away;
    }
    const m=minute-day*1440;
    const index=starts.findIndex(start=>m>=start&&m<start+30);
    return index<0?'':day+'-'+index;
  }
  function vault(bucket){
    async function files(path,offset=0){
      const {data,error}=await bucket.list(path,{limit:100,offset,search:'',sortBy:{column:'name',order:'asc'}});
      if(error||!data)throw Error('記録を読み込めませんでした');
      return data.map(f=>f.name);
    }
    // One immutable receipt per person and visit.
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
    return {status,claim,pair};
  }
  const levels=[[0,'小さな空き瓶'],[10,'陶器の貯金箱'],[30,'木の宝箱'],[50,'銀の宝箱'],[100,'金の宝箱'],[200,'宝石の宝箱'],[500,'宝物庫']];
  function bank(count){
    const index=levels.filter(([n])=>count>=n).length-1;
    return {src:'bg/bank/'+index+'.webp',label:levels[index][1],goal:levels[index+1]?.[0]};
  }
  return {owner,offer,vault,bank};
})();
