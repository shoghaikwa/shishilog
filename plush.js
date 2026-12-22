// Shared daily visits and personal coin receipts.
window.Plush=(()=>{
  async function owner(name){
    if(!name)throw Error('ベルから名前を決めてね');
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name));
    return Array.from(new Uint8Array(bytes).slice(0,12),v=>v.toString(16).padStart(2,'0')).join('');
  }
  // Deterministic draws shared across devices. Salary begins Dec 22, 2026 JST.
  function roll(seed){
    let x=Math.imul(seed^(seed>>>16),0x7feb352d);
    x=Math.imul(x^(x>>>15),0x846ca68b);
    return ((x^(x>>>16))>>>0)%100;
  }
  const launch=20809;
  function salary(d){
    if(d<launch)return 0;
    const n=roll(d^0x41a57);
    return n<60?1:n<85?2:n<95?3:n<99?4:5;
  }
  function payroll(now){
    const last=Math.floor((now-10*3600000)/86400000); // 10 UTC = 19 JST
    let total=0;
    for(let d=launch;d<=last;d++)total+=salary(d);
    return {last,total,amount:salary(last)};
  }
  function reward(slot){
    const [day,i]=slot.split('-').map(Number);
    return roll(day*8+i+8131)<5?3:1;
  }
  // Both phones use the same shuffled JST minutes. Keep receipt IDs stable.
  let cachedDay, cachedAway, starts;
  function offer(now,away){
    const minute=Math.floor(now/60000)+540,day=Math.floor(minute/1440);
    if(day!==cachedDay||away!==cachedAway){
      const choices=[];
      for(let i=0;i<=1420;i++){
        const start=day*1440+i-540;
        let free=true;
        for(let t=Math.floor(start/10);t<=Math.floor((start+19)/10);t++){
          if(away(t)){free=false;break}
        }
        if(free)choices.push(i);
      }
      let seed=day;
      starts=[];
      while(choices.length&&starts.length<6){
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
    const index=starts.findIndex(start=>m>=start&&m<start+20);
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
      let coins=0;
      for(let offset=0;;offset+=100){
        const page=await files(folder,offset);
        for(const k of page){
          // Old files are always one coin. A suffix records new three-coin finds.
          const hit=/^(\d{5}-[0-7])(-3)?\.json$/.exec(k);
          if(!hit||earned.has(hit[1]))continue;
          earned.add(hit[1]);coins+=hit[2]?3:1;
        }
        if(page.length<100)return {coins,earned:[...earned]};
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
      const value=reward(slot);
      if(value===3&&(await status(name)).earned.includes(slot))return false;
      const {error}=await bucket.upload(purse(tag)+'/'+slot+(value===3?'-3':'')+'.json',new Blob([String(value)],{type:'application/json'}),{contentType:'application/json',upsert:false});
      if(!error)return true;
      if(Number(error.statusCode)===409||/duplicate|exists/i.test(error.message||''))return false;
      throw Error('もう一度タップしてね');
    }
    return {status,claim,pair};
  }
  return {owner,offer,vault,reward,roll,salary,payroll};
})();
