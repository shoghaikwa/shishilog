{
const BUILD='20261228225334';(()=>{let tries=0;const chk=()=>{fetch(location.href,{cache:'no-store'}).then(r=>r.text()).then(t=>{const m=t.match(/app\.js\?v=(\d+)/);if(m&&m[1]>BUILD&&!sessionStorage.getItem('shishi-rl')){if(window.__shishiBusy&&window.__shishiBusy()&&tries<24){tries++;setTimeout(chk,5000);return}sessionStorage.setItem('shishi-rl','1');location.reload()}}).catch(()=>{})};setTimeout(chk,5000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)chk()})})();
const VTAG='16.5';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const INK=['k','b','r','g','n'],INK_FG={k:'#0a0a0b',b:'#2b5fe0',r:'#e0353c',g:'#2a9a55',n:'#a8642f'},INK_NAME={k:'黒',b:'青',r:'赤',g:'緑',n:'茶'};
const MAXLEN=14;
let downloads=null,db=null,assets=null,me=null,photos=[],letterPhotos=[],trash=[],replyTo=null,pending=[],loaded=false,cur=null;
let viewMode=(()=>{try{return localStorage.getItem('shishi-view')==='cal'?'cal':'list'}catch(e){return 'list'}})();
let month=(()=>{try{return localStorage.getItem('shishi-month')||'all'}catch(e){return 'all'}})();
let tagF=(()=>{try{return localStorage.getItem('shishi-tag')||''}catch(e){return ''}})();
let q='';
/* one busy test for every reload path: a sheet or confirm dialog is open, or a draft / queued upload / send / photo upload is in flight */
window.__shishiBusy=()=>{try{const a=document.getElementById('askd');return !!(document.querySelector('#lifePanel[open],.room-scene,#gardenLive')||(typeof dlg!=='undefined'&&dlg.open)||(a&&a.open)||pending.length||drafts.length||sendFiles||posting||photos.some(p=>p.busy))}catch(e){return true}};
const qMatch=p=>{if(!q)return true;const t=q.trim().toLowerCase();if(!t)return true;if((p.memo||'').toLowerCase().includes(t))return true;if((p.tags||[]).some(x=>x.toLowerCase().includes(t)))return true;if((p.date||'').includes(t)||penDate(p.date).includes(t)||monthLabel((p.date||'').slice(0,7)).includes(t))return true;const w=wxC[wxKey(p)];if(w&&WXN[wxName(w[0])]&&WXN[wxName(w[0])].includes(t))return true;return false};
const cleanTag=t=>String(t||'').replace(/^[#＃\s]+/,'').trim().slice(0,20);
const allTags=()=>{const m=new Map();for(const p of photos)for(const t of p.tags)m.set(t,(m.get(t)||0)+1);return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ja')).map(x=>x[0])};

const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const penDate=s=>{const [y,m,d]=String(s||'').split('-');return y&&m&&d?`${y}.${+m}.${+d}`:''};
const monthLabel=s=>{const [y,m]=String(s).split('-');return `${y}年${+m}月`};
const thumbOf=p=>p.thumb?(local.get(p.thumb)||blobUrl(p.thumb)):srcOf(p);
/* a copy saved on this phone that fails to open falls back to the online one */
document.addEventListener('error',e=>{const i=e.target;if(i.tagName!=='IMG'||!i.closest('.ph'))return;if(i.dataset.net&&i.getAttribute('src')!==i.dataset.net){const k=[...local].find(([,v])=>v===i.getAttribute('src'));if(k)local.delete(k[0]);i.src=i.dataset.net}else i.classList.add('bad')},true);
document.addEventListener('load',e=>{const i=e.target;if(i.tagName==='IMG'){i.classList.remove('bad');}},true);
/* small copies kept on this phone (IndexedDB), so reopening the album shows them at once */
const local=new Map();let idb=null;
const idbReady=new Promise(res=>{
  try{const r=indexedDB.open('shishi-thumbs',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('t');
    r.onerror=()=>res();
    r.onsuccess=()=>{idb=r.result;res();try{const q=idb.transaction('t').objectStore('t').openCursor();
      q.onsuccess=()=>{const c=q.result;if(c){if(c.value instanceof Blob)local.set(c.key,URL.createObjectURL(c.value));c.continue()}else res()};q.onerror=()=>res()}catch(e){res()}};
  }catch(e){res()}
  setTimeout(res,1500);
});
let caching=false;
async function cacheThumbs(){
  if(!idb||caching)return;caching=true;
  try{for(const p of photos){if(!p.thumb||local.has(p.thumb))continue;
    try{const r=await fetch(blobUrl(p.thumb));if(!r.ok)continue;const b=await r.blob();if(!/^image\//.test(b.type)||!b.size)continue;
      await new Promise((ok,ng)=>{const t=idb.transaction('t','readwrite');t.objectStore('t').put(b,p.thumb);t.oncomplete=ok;t.onerror=ng});
      local.set(p.thumb,blobUrl(p.thumb)); /* stays on the network copy this visit; next open uses the saved one */
    }catch(e){}}}
  finally{caching=false}
}
const srcOf=p=>p.preview||blobUrl(p.asset);

/* ---------- Supabase backend (the same small interface the album used before) ---------- */
const SB_URL='https://pvoyjkuykovvqroouzxm.supabase.co',SB_KEY='sb_publishable_aSaGmDExCSzBSFIc5RK8dw_nnAdCBG8';
const LOGIN_EMAIL='futari@shishilog.app',BUCKET='photos';
const sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'shishi-auth'}});
const urlCache=(()=>{try{return JSON.parse(localStorage.getItem('shishi-urls')||'{}')}catch(e){return {}}})();
const DAY=864e5,blank='data:image/gif;base64,R0lGODlhAQABAAAAACw=';
function blobUrl(path){if(!path)return blank;const c=urlCache[path];return c&&c[1]>Date.now()+6e4?c[0]:blank}
async function ensureUrls(paths){
  const need=[...new Set(paths.filter(p=>p&&!(urlCache[p]&&urlCache[p][1]>Date.now()+DAY)))];
  for(let i=0;i<need.length;i+=200){
    const part=need.slice(i,i+200);
    const {data,error}=await sb.storage.from(BUCKET).createSignedUrls(part,7*DAY/1000);
    if(error)throw error;
    for(const r of data||[])if(r.signedUrl&&!r.error)urlCache[r.path]=[r.signedUrl,Date.now()+7*DAY-DAY/2];
  }
  if(need.length){for(const k in urlCache)if(urlCache[k][1]<Date.now())delete urlCache[k];try{localStorage.setItem('shishi-urls',JSON.stringify(urlCache))}catch(e){}}
}
const FIELDS={asset:'path',thumb:'thumb',date:'date',memo:'memo',ink:'ink',memoImg:'memo_img',crop:'crop',tags:'tags',tilt:'tilt',ord:'ord',at:'at',geo:'geo',letterOnly:'letter_only',stickers:'stickers',wall:'wall',deleted:'deleted_at'};
const toRow=o=>{const r={};for(const [k,c] of Object.entries(FIELDS))if(o[k]!==undefined)r[c]=o[k];return r};
const fromRow=r=>{const o={};for(const [k,c] of Object.entries(FIELDS))o[k]=r[c]??undefined;if(o.memoImg===undefined)o.memoImg=null;return o};
const chk=({error})=>{if(error)throw error};
let reloadT=null,reloadFn=null;
const reloadSoon=(ms=150)=>{clearTimeout(reloadT);reloadT=setTimeout(()=>reloadFn&&reloadFn(),ms)};
const sbDb={collection:()=>({
  add:async o=>{let r=await sb.from('photos').insert(toRow(o)).select('id');if(r.error&&o.geo&&/geo/.test(r.error.message||'')){const {geo,...rest}=o;r=await sb.from('photos').insert(toRow(rest)).select('id')}chk(r);reloadSoon();return {id:r.data&&r.data[0]?r.data[0].id:null}},
  doc:id=>({
    update:async patch=>{const result=await sb.from('photos').update(toRow(patch)).eq('id',id).select('id');chk(result);if(!result.data?.length)throw Error('photo no longer available');reloadSoon()},
    delete:async()=>{chk(await sb.from('photos').delete().eq('id',id));reloadSoon()}
  }),
  onSnapshot:(next,fail)=>{
    let busy=false,again=false;
    reloadFn=async()=>{
      if(busy){again=true;return}busy=true;
      try{
        const {data,error}=await pages(()=>sb.from('photos').select('*',{count:'exact'}).order('date').order('at'));
        if(error)throw error;
        const rows=data||[];const rjs=JSON.stringify(rows);if(rjs!==reloadFn._rjs){reloadFn._rjs=rjs;try{localStorage.setItem('shishi-rows',rjs)}catch(e){}}
        await ensureUrls(rows.flatMap(r=>[r.path,r.thumb,r.memo_img]));
        next({docs:rows.map(r=>({id:r.id,data:()=>fromRow(r)})),metadata:{fromCache:false}});
      }catch(e){console.error(e);if(!reloadFn.cached){reloadFn.cached=true;try{const c=JSON.parse(localStorage.getItem('shishi-rows')||'null');if(c&&c.length)next({docs:c.map(r=>({id:r.id,data:()=>fromRow(r)})),metadata:{fromCache:true}})}catch(x){}}fail&&fail(e)}
      finally{busy=false;if(again){again=false;reloadSoon(50)}}
    };
    reloadFn();
    sb.channel('photos-live').on('postgres_changes',{event:'*',schema:'public',table:'photos'},()=>reloadSoon(300)).subscribe();
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reloadSoon(50)});
    setInterval(()=>{if(document.visibilityState==='visible')reloadSoon(0)},5*60e3);
    return ()=>{};
  }
})};
const sbAssets={
  upload:async (blob,sign=true)=>{
    const ext=/png/.test(blob.type)?'png':'jpg';
    const path=`${new Date().toISOString().slice(0,7)}/${crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2)}.${ext}`;
    chk(await sb.storage.from(BUCKET).upload(path,blob,{contentType:blob.type||'image/jpeg',cacheControl:'31536000',upsert:false}));
    if(sign)await ensureUrls([path]);
    return {id:path,url:null};
  },
  delete:async path=>{if(path)chk(await sb.storage.from(BUCKET).remove([path]))}
};
/* saving to the phone: iOS needs the share sheet opened straight from a tap, so files are fetched first, then one more tap opens it */
const sbDownloads={
  prepare:async list=>{const files=[];for(const p of list){const r=await fetch(srcOf(p));if(!r.ok)throw new Error('fetch');const b=await r.blob();files.push(new File([b],`shishi_${(p.date||'photo').replace(/-/g,'')}_${String(p.id).slice(0,6)}.jpg`,{type:b.type||'image/jpeg'}))}return files},
  give:async files=>{
    if(navigator.canShare&&navigator.canShare({files})){await navigator.share({files});return}
    for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
  }
};

function toast(msg,ms){const t=$('#toast');t.textContent=msg;t.hidden=!msg;clearTimeout(toast.t);if(msg&&ms)toast.t=setTimeout(()=>t.hidden=true,ms)}

/* marker lettering: a thin handwriting face drawn with a wide round stroke,
   the same nib as the finger pen, so typed words and dates match drawn ones */
const inkEdge=c=>{const n=parseInt(c.slice(1),16);if(n<0x202020)return c;const f=.68;return '#'+[16,8,0].map(k=>Math.round(((n>>k)&255)*f).toString(16).padStart(2,'0')).join('')};
const inkCore=c=>{const n=parseInt(c.slice(1),16);if(n>=0x202020)return c;return '#2b2b2e'};
function marker(text,seed,W,H,maxFs,sw,col){
  const chars=[...String(text)];if(!chars.length)return '';
  let h=2166136261;for(const ch of String(seed))h=Math.imul(h^ch.charCodeAt(0),16777619);
  const rnd=()=>{h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return ((h>>>0)%1000)/1000-.5};
  const units=chars.reduce((a,c)=>a+(/[ -~]/.test(c)?.56:1),0);
  const fs=Math.min(maxFs,(W*.92)/units);
  const rot=chars.map(()=>(rnd()*2.4).toFixed(1)).join(' '),dy=chars.map((c,i)=>(i?rnd()*fs*.022:0).toFixed(1)).join(' ');
  return `<svg class="mk" viewBox="0 0 ${W} ${H}" aria-label="${esc(text)}" role="img"><text x="${W/2}" y="${H/2}" dy="${dy}" rotate="${rot}" text-anchor="middle" dominant-baseline="central" font-family="zatsuA, zatsuB, Yomogi, sans-serif" font-size="${fs.toFixed(1)}" fill="${col}" stroke="${col}" stroke-width="${(fs*sw).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round" opacity=".97" transform="rotate(${(rnd()*.8).toFixed(2)} ${W/2} ${H/2})">${esc(chars.join(''))}</text></svg>`;
}
/* ---------- weather of the day (Open-Meteo, no key). Place: where the photo was taken if the phone recorded it, otherwise Tokyo ---------- */
const HOME={lat:35.68,lon:139.69};
function wxKey(p){const g=p.geo&&Number.isFinite(p.geo.lat)?p.geo:HOME;return `${g.lat.toFixed(1)},${g.lon.toFixed(1)}|${p.date}`}
let wxC={};try{wxC=JSON.parse(localStorage.getItem('shishi-wx')||'{}')}catch(e){}
const WXN={sunny:'晴れ',partly:'晴れ時々くもり',cloudy:'くもり',fog:'霧',drizzle:'小雨',rain:'雨',heavy:'大雨',sleet:'みぞれ',snow:'雪',thunder:'雷雨'};
const wxName=c=>c===0?'sunny':c<=2?'partly':c===3?'cloudy':c<=48?'fog':c<=55?'drizzle':c<=57?'sleet':c<=63?'rain':c===65?'heavy':c<=67?'sleet':c<=77?'snow':c<=81?'rain':c===82?'heavy':c<=86?'snow':'thunder';
const WXI=c=>{const n=wxName(c);return `<img src="wx/${n}.png" alt="${WXN[n]}" title="${WXN[n]}">`};
function applyWx(root){for(const el of (root||document).querySelectorAll('.wx[data-wk]')){const w=wxC[el.dataset.wk];const h=w?`${WXI(w[0])}${Number.isFinite(w[1])?`<small>${Math.round(w[1])}°/${Math.round(w[2])}°</small>`:''}`:'';if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}}}
let wxBusy=false;
async function loadWx(){
  if(wxBusy||!navigator.onLine)return;wxBusy=true;
  try{
    const td=today(),need=new Map();
    for(const p of photos){if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||p.date>td)continue;const k=wxKey(p);if(wxC[k]&&(!wxC[k][3]||Date.now()-wxC[k][3]<3*3600e3))continue;const [loc]=k.split('|');if(!need.has(loc))need.set(loc,[]);need.get(loc).push(p.date)}
    const recentFrom=new Date(Date.now()-6*864e5).toISOString().slice(0,10);
    for(const [loc,dates] of need){
      const [lat,lon]=loc.split(',');
      for(const part of [dates.filter(d=>d<recentFrom),dates.filter(d=>d>=recentFrom)]){
        if(!part.length)continue;part.sort();
        const host=part[0]>=recentFrom?'https://api.open-meteo.com/v1/forecast':'https://archive-api.open-meteo.com/v1/archive';
        const u=`${host}?latitude=${lat}&longitude=${lon}&start_date=${part[0]}&end_date=${part[part.length-1]}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo`;
        try{const r=await fetch(u);if(!r.ok)continue;const j=await r.json(),d=j.daily||{};
          (d.time||[]).forEach((t,i)=>{if(d.weather_code[i]==null)return;wxC[`${loc}|${t}`]=[d.weather_code[i],d.temperature_2m_max[i],d.temperature_2m_min[i],t>=recentFrom?Date.now():0]})}catch(e){}
      }
    }
    try{localStorage.setItem('shishi-wx',JSON.stringify(wxC))}catch(e){}
    applyWx();
  }finally{wxBusy=false}
}
const topHtml=p=>`<div class="top">${marker(penDate(p.date),(p.id||'x')+'d',840,95,62,.032,'#0a0a0b')}${p.date&&!p.nowx&&!/^e$/.test(p.id||'')?`<span class="wx" data-wk="${esc(wxKey(p))}"></span>`:''}</div>`;
function mgHtml(p){
  const ink=INK.includes(p.ink)?p.ink:'k',memo=String(p.memo||'').slice(0,MAXLEN),n=[...memo].length;
  if(p.memoImg)return `<div class="mg"><img class="hand" src="${esc(p.hand?p.memoImg:blobUrl(p.memoImg))}" alt="${esc(memo||'手書き')}"></div>`;
  return `<div class="mg">${memo?marker(memo,(p.id||'x')+'m',900,200,104,.038,INK_FG[ink]):''}</div>`;
}
const cropOf=p=>{const c=p.crop||{};const n=(v,d,lo,hi)=>Number.isFinite(+v)?Math.max(lo,Math.min(hi,+v)):d;return{x:n(c.x,50,0,100),y:n(c.y,50,0,100),z:n(c.z,1,1,3)}};
const cropCss=c=>`object-position:${c.x}% ${c.y}%;transform-origin:${c.x}% ${c.y}%;transform:scale(${c.z})`;
const stickyHtml=p=>{const s=p.sticky;if(!s||(!s.t&&!s.img))return '';const col=INK_FG[s.ink]||INK_FG.k;const n=[...(s.t||'')].length;const fs=n>24?5.4:n>12?6.3:7.3;
  return `<span class="sticky" aria-hidden="true">${s.img?`<img src="${blobUrl(s.img)}" data-mi="${esc(s.img)}" alt="">`:`<span class="sticky-t" style="color:${col};font-size:${fs}cqw">${esc(s.t)}</span>`}</span>`};
function chekiHtml(p,tag='button',extra=''){
  const cr=cropOf(p);
  const r=Math.max(-3,Math.min(3,+p.tilt||0));
  return `<${tag} class="cheki${p.busy?' busy':''}${p.queued?' queued':''}" style="--r:${r}deg;position:relative" ${extra}><span class="chk"></span>${topHtml(p)}<div class="ph${p.src?'':' noimg'}"${p.bg?` style="background:#eee ${cr.x}% ${cr.y}%/cover url('${esc(p.bg)}')"`:''}>${p.src?`<img src="${esc(p.src)}"${p.net&&p.net!==p.src?` data-net="${esc(p.net)}"`:''} alt="${esc((p.date||'').replace(/-/g,'.')+'の写真'+(p.memo?'「'+String(p.memo).slice(0,40)+'」':''))}" style="${cropCss(cr)}" ${p.eager?'':'loading="lazy" '}decoding="async">`:''}</div>${mgHtml(p)}${stkHtml(p)}${rxBadge(p)}${stickyHtml(p)}</${tag}>`;
}
/* ---------- stickers (images listed in stickers/list.json) ---------- */
let STK=[];const stkFile=id=>{const s=STK.find(x=>x.id===id);return s?'stickers/'+s.file:null};
fetch('stickers/list.json',{cache:'no-cache'}).then(r=>r.json()).then(l=>{STK=Array.isArray(l)?l.filter(x=>x&&x.id&&x.file):[];lastKey='';if(typeof render==='function'&&loaded)render()}).catch(()=>{});
function stkHtml(p){const l=p.stickers||[];if(!l.length)return '';return l.map(x=>{const f=stkFile(x.s);return f?`<span class="stk" style="left:${+x.x||50}%;top:${+x.y||50}%;width:${Math.max(8,Math.min(70,+x.w||26))}%;rotate:${+x.r||0}deg"><img src="${esc(f)}" alt="" draggable="false"></span>`:''}).join('')}

let lastKey='';
const ordOf=p=>Number.isFinite(p.ord)?p.ord:1e9;
const byOrder=(a,b)=>(b.date||'').localeCompare(a.date||'')||ordOf(a)-ordOf(b)||(b.at||0)-(a.at||0);
const sibsOf=p=>photos.filter(x=>x.date===p.date).sort(byOrder);
/* ---------- しし丸の出発案内 (JST, fixed station areas only) ---------- */
const forecastURL='https://api.open-meteo.com/v1/forecast?latitude=35.652,35.743&longitude=139.544,139.601&current=weather_code,temperature_2m,is_day,precipitation&daily=temperature_2m_max,temperature_2m_min&hourly=precipitation_probability,weather_code,is_day,precipitation&timezone=Asia%2FTokyo&forecast_days=2';
const railLinks=[
  ['T','東西線','東京メトロ','https://www.tokyometro.jp/unkou/history/touzai.html'],
  ['SI','西武池袋線','西武鉄道','https://www.seiburailway.jp/railway/railwayinfo/'],
  ['JB','中央・総武各駅停車','JR東日本','https://traininfo.jreast.co.jp/train_info/line.aspx?gid=1&lineid=chuo_sobuline_local']
];
const jstNow=()=>new Date(Date.now()+9*3600e3);
function briefIcon(code,day){
  const kind=code===1?'sunny':wxName(code);
  const light=day
    ? '<circle cx="24" cy="24" r="11" fill="#ffb524"/><path d="M24 4v4m0 32v4M4 24h4m32 0h4M10 10l3 3m22 22 3 3M10 38l3-3m22-22 3-3" stroke="#f69b13" stroke-width="3.4"/>'
    : '<path d="M30 6a18 18 0 1 0 12 25A19 19 0 0 1 30 6" fill="#ffbe3e"/><path d="m37 9 1.8 5.2L44 16l-5.2 1.8L37 23l-1.8-5.2L30 16l5.2-1.8Z" fill="#ffa231"/>';
  const cloud='<path d="M12 32a9 9 0 0 1-1-18 12.5 12.5 0 0 1 24.2 2.1A8 8 0 1 1 37 32Z" fill="#91a6be"/><path d="M12 29a7 7 0 1 1 .8-13.9A10.5 10.5 0 0 1 33.5 18 6 6 0 1 1 37 29Z" fill="#f9fcff"/>';
  let art=kind==='sunny'?light:kind==='partly'?'<g transform="translate(14 -1) scale(.74)">'+light+'</g><g transform="translate(0 13) scale(.83)">'+cloud+'</g>':kind==='cloudy'?'<g transform="translate(0 5)">'+cloud+'</g>':cloud;
  if(kind==='fog')art+='<path d="M7 37h34M15 43h18" stroke="#8198af" stroke-width="3"/>';
  if(kind==='thunder')art+='<path d="M23 25h9l-6 8h5L17 47l5-10h-6Z" fill="#f39817"/>';
  if(['drizzle','rain','heavy','sleet'].includes(kind))art+='<path d="M15 36l-3 6m14-6-3 6m14-6-3 6" stroke="#4588d4" stroke-width="4"/>';
  if(kind==='snow')art+='<path d="M13 38h.1M24 42h.1M35 38h.1" stroke="#6e9bcb" stroke-width="6"/>';
  return `<svg viewBox="0 0 48 48" stroke-linecap="round" role="img" aria-label="${WXN[kind]}">${art}</svg>`;
}
function stationForecast(data,now){
  const {current:c,daily:d,hourly:h}=data||{};
  const stamp=now.toISOString(),i=d?.time?.indexOf(stamp.slice(0,10)),j=h?.time?.indexOf(stamp.slice(0,13)+':00');
  const age=Date.now()-Date.parse(c?.time+'+09:00');
  const valid=n=>[0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99].includes(n);
  if(!(age>=-60000&&age<30*60e3&&i>=0&&j>=0)||!valid(c.weather_code)||!Number.isFinite(c.temperature_2m))return null;
  const high=d.temperature_2m_max?.[i],low=d.temperature_2m_min?.[i];
  const hour=now.getUTCHours();
  // Open-Meteo hourly precipitation values describe the hour ending at that timestamp.
  const slot=n=>{
    const k=j+n,prob=h.precipitation_probability?.[k],code=h.weather_code?.[k],mm=h.precipitation?.[k];
    const end=new Date(+now+n*3600e3);
    const ok=h.time[k]===end.toISOString().slice(0,13)+':00';
    return {hour:end.getUTCHours(),prob:ok&&Number.isFinite(prob)&&prob>=0&&prob<=100?prob:null,
      code:ok&&valid(code)?code:null,mm:ok&&Number.isFinite(mm)&&mm>=0?mm:null,day:h.is_day?.[k]};
  };
  const hours=[1,2,3].map(slot);
  const start=hour>=21?hour:Math.max(17,hour),end=hour>=21?hour+3:21;
  const commute=Array.from({length:end-start},(_,k)=>slot(start-hour+k+1));
  const label=hour>=21?'この先3時間':hour>=17?'帰りの傘　今〜21時':'帰りの傘　17〜21時';
  const peak=commute.every(x=>x.prob!==null)?Math.max(...commute.map(x=>x.prob)):null;
  const peaks=peak===null?[]:commute.filter(x=>x.prob===peak);
  const peakHour=peaks.length===1&&commute.length>1?peaks[0].hour:null;
  const wet=x=>x.code>=51||x.mm>0;
  const mm=Number.isFinite(c.precipitation)&&c.precipitation>=0?c.precipitation:null;
  const wetNow=wet({code:c.weather_code,mm}),includeNow=hour>=17&&wetNow;
  const risk=includeNow||commute.some(x=>wet(x)||x.prob>=60)?2:commute.some(x=>x.prob>=30)?1:
    peak===null||commute.some(x=>x.code===null&&x.mm===null)?null:0;
  return {time:c.time.slice(11,16),temp:Math.round(c.temperature_2m),code:c.weather_code,day:c.is_day,high,low,hours,
    label,peak,peakHour,risk,mm,minutes:c.interval/60,wet:wetNow,includeNow};
}
function weatherPanel(name,w,pending){
  const city=`<strong>${name}</strong>`;
  if(!w)return city+`<div class="br-empty">${pending?'予報を取得中…':'天気を取得できません'}</div>`;
  const deg=v=>Number.isFinite(v)?Math.round(v)+'°':'–';
  const kind=wxName(w.code);
  const sky=kind==='partly'?(w.code===1?'晴れ':'薄曇り'):WXN[kind];
  const state=w.wet?(w.code>=51?sky:'降水あり'):sky;
  const amount=w.mm===null||w.minutes!==15?'':(w.mm>0&&w.mm<0.1?'＜0.1':w.mm.toFixed(1))+' mm';
  const when=w.peakHour===null?'降水確率':((w.peakHour+23)%24)+'〜'+w.peakHour+'時';
  const chance=w.includeNow?'現在、降水あり':w.peak===null?'降水確率 —':when+' 最大'+w.peak+'%';
  const advice=['出番は少なめ','折りたたみ傘','傘を忘れずに'][w.risk]||'予報を確認できず';
  const umbrella='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="M12 2v2M2 13a10 9 0 0 1 20 0q-2.5-2-5 0-2.5-2-5 0-2.5-2-5 0-2.5-2-5 0ZM12 13v6a2.5 2.5 0 0 1-5 0"/></svg>';
  return `<div class="br-city">${city}<span aria-label="今日の最高と最低">↑${deg(w.high)} ↓${deg(w.low)}</span></div>
    <div class="br-now">${briefIcon(w.code,w.day)}<b>${w.temp}°</b></div>
    <div class="br-rain">${state}${amount?`<span>${amount}</span>`:''}</div>
    <div class="br-hours">${w.hours.map(x=>`<div>${x.hour}時${x.code===null?'<i>–</i>':briefIcon(x.code,x.day)}<b>${x.prob===null?'–':x.prob+'%'}</b></div>`).join('')}</div>
    <div class="br-trip" data-risk="${w.risk}"><b>${umbrella}${advice}</b><div>${chance}</div></div>`;
}
// Only derive a local summary. A line-wide alert need not affect the commute.
const commutes=[
  ['三鷹','大手町',['JB','T']],
  ['石神井公園','池袋',['SI']]
];
const tracks={
  JB:'三鷹 吉祥寺 西荻窪 荻窪 阿佐ケ谷 高円寺 中野 東中野 大久保 新宿 代々木 千駄ケ谷 信濃町 四ツ谷 市ケ谷 飯田橋 水道橋 御茶ノ水 秋葉原 浅草橋 両国 錦糸町 亀戸 平井 新小岩 小岩 市川 本八幡 下総中山 西船橋 船橋 東船橋 津田沼 幕張本郷 幕張 新検見川 稲毛 西千葉 千葉',
  T:'中野 落合 高田馬場 早稲田 神楽坂 飯田橋 九段下 竹橋 大手町 日本橋 茅場町 門前仲町 木場 東陽町 南砂町 西葛西 葛西 浦安 南行徳 行徳 妙典 原木中山 西船橋',
  SI:'池袋 椎名町 東長崎 江古田 桜台 練馬 中村橋 富士見台 練馬高野台 石神井公園 大泉学園 保谷 ひばりヶ丘 東久留米 清瀬 秋津 所沢 西所沢 小手指 狭山ヶ丘 武蔵藤沢 稲荷山公園 入間市 仏子 元加治 飯能 東飯能 高麗 武蔵横手 東吾野 吾野'
};
const railNormal={level:0,label:'平常運転'};
function railImpact(line,status,body){
  const text=(status+' '+body).normalize('NFKC').replace(/\s|駅/g,'').replace(/ヶ|が(?=谷)/g,'ケ');
  const through=/(直通|乗り入れ|乗入れ)/.test(text);
  const direct=through&&/直通(?:運転)?(?:を|は|の)?(?:中止|取りやめ|取止|取り止め|見合)/.test(text);
  const jrThrough=line==='JB'?/東西線/:/三鷹|中央[・総]|総武/;
  if(direct&&line!=='SI'&&jrThrough.test(text)&&!(/東葉/.test(text)&&!/ともに|双方|両線/.test(text)))return {level:3,label:'直通中止'};
  const action=/見合|運転中止|不通/.test(status)?'運転見合わせ':/運休/.test(status)?'運休あり':
    /遅れ|遅延|乱れ/.test(status)?'遅延あり':/再開/.test(status)?'運転再開':'運行情報あり';
  const stations=tracks[line].replaceAll('ヶ','ケ').split(' ');
  const end=stations.indexOf({JB:'中野',T:'大手町',SI:'石神井公園'}[line]);
  const names=stations.slice().sort((a,b)=>b.length-a.length).join('|');
  const ranges=new RegExp('('+names+')(?:から|[〜~ー―−–—-])+('+names+')','g');
  let outside=false;
  // Don't treat the site of an incident as the section with disrupted service.
  for(const match of text.matchAll(ranges)){
    const tail=text.slice(match.index+match[0].length);
    if(/^(?:間)?(?:で|において|付近|の)?(?:発生|起き|人身|車両|信号|踏切|安全|架線|線路|異音|ポイント|お客)/.test(tail))continue;
    const a=stations.indexOf(match[1]),b=stations.indexOf(match[2]);
    if(a===b)continue;
    if(Math.min(a,b)<end&&Math.max(a,b)>0)return {level:3,label:action};
    outside=true;
  }
  if(/全線|全区間/.test(text)&&!through)return {level:3,label:action};
  if(outside&&!through&&!/遅れ|遅延|乱れ|一部列車/.test(text))return {level:1,label:'区間外の情報'};
  return {level:2,label:direct?'直通に注意':'影響の可能性',detail:action};
}
function railStatus(line,raw){
  if(!raw)return null;
  if(line==='T'){
    const t=JSON.parse(raw)?.jp?.lines?.find(x=>x.line_name==='東西線');
    if(!t)return null;
    if(t.status===0&&t.status_icon==='heijou'&&t.status_info==='平常運転')return railNormal;
    return t.status_info?railImpact(line,t.status_info,[t.section,t.contents].join(' ')):null;
  }
  if(line==='JB'){
    if(!raw.includes('中央・総武各駅停車'))return null;
    const section=raw.match(/<section[^>]*id="susp_service_info"[^>]*>([\s\S]*?)<\/section>/)?.[1];
    if(!section)return null;
    const doc=new DOMParser().parseFromString(section,'text/html');
    const rows=[...doc.querySelectorAll('.traininfo-line-info__item')];
    const reports=rows.map(row=>{
      const tag=row.querySelector('.traininfo-line-info__status');
      if(!tag)return null;
      const status=tag.textContent.trim();
      if(tag.classList.contains('normal')&&status==='平常運転')return railNormal;
      return railImpact(line,status,row.textContent);
    });
    const worst=reports.filter(Boolean).sort((a,b)=>b.level-a.level)[0];
    if(!worst||(!worst.level&&reports.some(r=>!r)))return null;
    return worst;
  }
  const xml=new DOMParser().parseFromString(raw.trim(),'application/xml');
  const dif=xml.querySelector('IDS2Web > info > dif'),note=xml.querySelector('info > txt');
  if(!dif||!note||xml.querySelector('parsererror'))return null;
  const reports=[...dif.querySelectorAll('lif')],body=note.textContent.trim();
  if(!reports.length&&dif.getAttribute('all')==='0'&&!dif.children.length&&!body&&xml.querySelector('chk')?.textContent==='0')return railNormal;
  const status=reports.filter(r=>/池袋線|西武線全線/.test(r.querySelector('lin nm')?.textContent))
    .map(r=>r.querySelector('sts nm')?.textContent).filter(Boolean).join(' ');
  return status?railImpact(line,status,body):null;
}
function routeInfo(lines,rail){
  const entries=lines.map(line=>[line,rail[railLinks.findIndex(x=>x[0]===line)]]);
  const top=entries.filter(([,s])=>s).sort((a,b)=>b[1].level-a[1].level)[0];
  const missing=entries.filter(([,s])=>s===null);
  const pending=entries.some(([,s])=>s===undefined);
  const short=line=>({JB:'JR',T:'東西線',SI:'西武'})[line];
  if(top?.[1].level>=2){
    const extra=missing.length?'・'+short(missing[0][0])+'未確認':'';
    return ['alert',top[1].label,lines.length>1?short(top[0])+extra:top[1].detail||''];
  }
  if(missing.length)return ['unknown',missing.length===1&&lines.length>1?short(missing[0][0])+'未確認':'要確認',top?short(top[0])+' '+top[1].label:''];
  if(pending)return ['unknown','確認中…',''];
  return top[1].level?['outside',top[1].label,'']:['normal','平常運転',''];
}
function launchMessage(weather,rail){
  const places=weather.filter(Boolean);
  if(weather.length&&!places.length)return '天気は今、確認できなかったよ';
  if(places.some(w=>[w,...w.hours].some(x=>x.code>=95)))return '雷に気をつけてね';
  if(places.some(w=>[w,...w.hours].some(x=>['snow','sleet'].includes(wxName(x.code)))))return '足もとに気をつけてね';
  if(places.some(w=>w.wet))return '外に出るなら傘を忘れずにね';
  if(places.some(w=>w.hours.some(x=>x.prob>=40||x.code>=51||x.mm>0)))return 'このあと雨に備えてね';
  if(places.some(w=>w.risk>0))return jstNow().getUTCHours()<21?'帰りに備えて傘を持ってね':'夜のお出かけには傘を持ってね';
  if(rail.some(s=>s?.level>=2))return '電車の運行情報を確認してね';
  if(places.some(w=>w.temp<=10))return '寒いから、暖かくしてね';
  if(places.some(w=>w.temp>=30))return 'こまめに水分をとってね';
  return 'ふたりの街の様子をお届け！';
}
async function fadeLogo(){
  const logo=$('#splash');
  if(!logo)return;
  await logo.hold;
  logo.classList.add('out');
  setTimeout(()=>logo.remove(),300);
}
$('#weatherAgain')?.addEventListener('click',()=>showBriefing(true));
function showBriefing(reopen=false){
  if($('#briefing'))return;
  const panel=document.createElement('div');
  panel.id='briefing';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-modal','true');
  panel.setAttribute('aria-label','しし丸の天気予報と運行情報');
  panel.innerHTML=`<div class="br-wrap">
    <div class="br-top"><img src="logo-w.png" alt="ししログ"><time></time></div>
    <div class="br-host"><picture class="br-mascot"><img alt="しし丸"></picture><div><strong></strong><span aria-live="polite"></span></div></div>
    <div class="br-label">今の天気<small class="br-wtime"></small></div>
    <div class="br-board">
      <div class="br-weather"><div></div><div></div></div>
      <div class="br-period"></div><div class="br-trips"></div>
      <div class="br-credit"><button type="button" aria-expanded="false" aria-controls="brHourly">時間ごとの予報</button><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></div>
      <div id="brHourly" hidden><div class="br-hourgrid"></div><small>降水量は15分間の推定値・％は降水確率</small></div>
    </div>
    <div class="br-label">通勤ルート<small class="br-rtime"></small></div>
    <div class="br-rails">${commutes.map(([from,to,lines],i)=>`<details name="routes">
      <summary><div><small>${i?'西武池袋線':'JR中央・総武線 各停 ＋ 東西線'}</small>${from} <i>→</i> ${to}</div><span aria-live="polite"></span></summary>
      <div class="br-sources">${lines.map(line=>{
        const [,name,,url]=railLinks.find(x=>x[0]===line);
        const segment={JB:'三鷹〜中野',T:'中野〜大手町',SI:'石神井公園〜池袋'}[line];
        return `<a data-source="${line}" href="${url}" target="_blank" rel="noopener noreferrer"><div>${name}<small>${segment}</small></div><b></b> ↗</a>`;
      }).join('')}<small>各社の公式発表に基づく目安です。区間が不明な場合は影響を断定できません。${i?'':'JRは原則30分以上の遅れが対象です。'}</small></div>
    </details>`).join('')}</div>
    <button type="button" data-enter-album>アルバムを開く</button>
  </div>`;
  const el=s=>panel.querySelector(s);
  const mascot=el('.br-mascot');
  dressBriefingMascot(mascot);
  const behind=[...document.body.children].filter(node=>!node.inert&&!node.matches('script,style,#splash'));
  behind.forEach(node=>node.inert=true);
  document.body.appendChild(panel);
  panel.tabIndex=-1;
  panel.focus({preventScroll:true});
  fadeLogo();
  let weather=[],rail=[],request,updated=0;
  function greet(){
    dressBriefingMascot(mascot);
    const now=jstNow(),h=now.getUTCHours();
    el('time').textContent=`${now.getUTCMonth()+1}月${now.getUTCDate()}日（${'日月火水木金土'[now.getUTCDay()]}） ${now.toISOString().slice(11,16)}`;
    el('.br-host strong').textContent=h<5||h>=17?'こんばんは！':h<11?'おはよう！':'こんにちは！';
    const message=launchMessage(weather,rail);
    if(el('.br-host span').textContent!==message)el('.br-host span').textContent=message;
  }
  const hourly=el('#brHourly'),toggle=el('.br-credit button');
  const routes=panel.querySelectorAll('.br-rails details');
  routes.forEach(route=>route.ontoggle=()=>{
    if(!route.open)return;
    routes.forEach(other=>{if(other!==route)other.open=false});
    hourly.hidden=true;
    toggle.setAttribute('aria-expanded','false');
  });
  toggle.onclick=()=>{
    routes.forEach(route=>route.open=false);
    hourly.hidden=!hourly.hidden;
    toggle.setAttribute('aria-expanded',String(!hourly.hidden));
  };
  function drawWeather(pending){
    const first=weather.find(Boolean);
    el('.br-wtime').textContent=first?first.time+' 時点の推定':pending?'確認中…':'取得できませんでした';
    const grid=el('.br-hourgrid');
    const trips=el('.br-trips');
    trips.replaceChildren();
    grid.replaceChildren();
    panel.querySelectorAll('.br-weather > div').forEach((card,i)=>{
      const name=['調布市','石神井'][i];
      card.innerHTML=weatherPanel(name,weather[i],pending);
      const trip=card.querySelector('.br-trip')||document.createElement('div');
      if(!weather[i])trip.textContent='—';
      trips.append(trip);
      const col=document.createElement('div');
      col.textContent=name;
      const hours=card.querySelector('.br-hours');
      if(hours)col.append(hours);
      else col.append(' —');
      grid.append(col);
    });
    el('.br-period').textContent=first?.label||'帰りの傘';
    toggle.disabled=!first;
    greet();
  }
  const fetched=[];
  function drawRail(i,pending){
    const [line]=railLinks[i],report=rail[i];
    fetched[i]=pending?null:jstNow().toISOString().slice(11,16);
    const stamp=fetched.filter(Boolean).sort()[0];
    el('.br-rtime').textContent=stamp?stamp+' 照会':'確認中…';
    el('[data-source="'+line+'"] b').textContent=report?[report.detail,report.label].filter(Boolean).join('・'):pending?'確認中…':'公式で確認';
    panel.querySelectorAll('.br-rails summary span').forEach((row,k)=>{
      const [style,label,detail]=routeInfo(commutes[k][2],rail);
      row.className=style;
      row.innerHTML='<b>'+label+'</b>'+(detail?'<small>'+detail+'</small>':'');
    });
    greet();
  }
  function refresh(){
    if(document.hidden)return;
    request?.abort();
    request=new AbortController();
    const controller=request,{signal}=controller;
    const stale=Date.now()-updated>90000;
    updated=Date.now();
    // Update each source as it arrives. Drop stale data on resume or failure.
    const timer=setTimeout(()=>controller.abort(),8000);
    const run=async(load,draw)=>{
      let value=null;
      try{value=await load()}catch{}
      if(request===controller)draw(signal.aborted?null:value);
    };
    if(stale){weather=[];rail=[];fetched.length=0;drawWeather(true)}
    const forecast=run(async()=>{
      const res=await fetch(forecastURL,{cache:'no-store',referrerPolicy:'no-referrer',signal});
      if(!res.ok)return null;
      const data=await res.json(),now=jstNow();
      return [0,1].map(i=>stationForecast(data[i],now));
    },data=>{weather=data||[null,null];drawWeather(false)});
    const trains=railLinks.map(([line],i)=>{
      if(stale)drawRail(i,true);
      return run(async()=>{
        const {data,error}=await (line==='JB'?sb.rpc('shishi_jr',{}):sb.rpc('shishi_rail',{line})).abortSignal(signal);
        return error?null:railStatus(line,data);
      },value=>{rail[i]=value;drawRail(i,false)});
    });
    Promise.allSettled([forecast,...trains]).then(()=>clearTimeout(timer));
  }
  function resume(){if(!document.hidden&&Date.now()-updated>15000)refresh()}
  const interval=setInterval(()=>{if(!document.hidden&&Date.now()-updated>=60000)refresh()},10000);
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',refresh);
  // Each device sees this announcement once, independently of app version bumps.
  function enterAlbum(){
    panel.classList.add('out');
    behind.forEach(node=>node.inert=false);
    setTimeout(()=>{panel.remove();if(reopen)$('#weatherAgain')?.focus({preventScroll:true})},280);
  }
  const next=el('[data-enter-album]');
  if(reopen)next.textContent='アルバムに戻る';
  next.onclick=()=>{
    clearInterval(interval);
    document.removeEventListener('visibilitychange',resume);
    window.removeEventListener('online',refresh);
    request?.abort();request=null;
    enterAlbum();
  };
  refresh();
}
function afterLaunch(fn,delay){
  const attempt=()=>{
    if($('#splash')||$('#briefing'))return setTimeout(attempt,150);
    fn();
  };
  setTimeout(attempt,delay);
}
async function moveCur(d){
  const sb=sibsOf(cur),i=sb.findIndex(x=>x.id===cur.id),j=i+d;
  if(i<0||j<0||j>=sb.length)return;
  [sb[i],sb[j]]=[sb[j],sb[i]];
  const ups=[];sb.forEach((p,k)=>{if(p.ord!==k*10){p.ord=k*10;ups.push([p.id,k*10])}});
  render();showOrder();
  try{await Promise.all(ups.map(([id,o])=>db.collection('photos').doc(id).update({ord:o})))}catch(e){toast('並び順を保存できませんでした。もう一度お試しください',3000)}
}
const setHtml=(sel,h)=>{const el=$(sel);if(el.dataset.h!==h){el.dataset.h=h;el.innerHTML=h}};
function swapSrc(img,want){if(img.getAttribute('src')===want||img.dataset.want===want)return;img.dataset.want=want;const pre=new Image();pre.onload=()=>{if(img.dataset.want===want)img.src=want};pre.src=want}
const sig=p=>[p.date,p.memo,p.ink,p.memoImg,p.tilt,p.asset,p.geo?.lat,p.geo?.lon,JSON.stringify(p.crop||null),JSON.stringify(p.stickers||[])].join('|');
let openY=null;
{const j=document.getElementById('jump'),jt=document.getElementById('jTop'),jb=document.getElementById('jBot');
const upd=()=>{if(document.documentElement.classList.contains('locked'))return;const max=document.documentElement.scrollHeight-innerHeight;j.hidden=document.getElementById('fab').hidden||max<innerHeight*.6;jt.disabled=scrollY<8;jb.disabled=scrollY>max-8};
/* one smooth ride to the end: page heights are stable now (no content-visibility
   guessing), so no re-aiming loop — re-issued smooth scrolls made the header vibrate */
const chase=dir=>{const target=dir>0?Math.max(0,document.documentElement.scrollHeight-innerHeight):0;scrollTo({top:target,behavior:'auto'})};
jt.addEventListener('click',()=>chase(-1));
jb.addEventListener('click',()=>chase(1));
let jr=0;const q=()=>{if(!jr)jr=requestAnimationFrame(()=>{jr=0;upd()})};addEventListener('scroll',q,{passive:true});addEventListener('resize',q);new ResizeObserver(q).observe(document.getElementById('main'));new MutationObserver(q).observe(document.getElementById('fab'),{attributes:true})}

{let wr=0;const mo=new MutationObserver(()=>{if(!wr)wr=requestAnimationFrame(()=>{wr=0;applyWx()})});mo.observe(document.getElementById('main'),{childList:true,subtree:true});mo.observe(document.getElementById('sheet'),{childList:true})}
/* seasonal backdrop follows the month of the photos on screen: Apr–Jun spring, Jul–Sep summer, Oct–Nov autumn, Dec–Mar winter */
{const seasonOf=m=>m>=4&&m<=6?'spring':m>=7&&m<=9?'summer':m>=10&&m<=11?'autumn':'winter';let curS='';
const setS=s=>{if(s===curS)return;curS=s;document.querySelectorAll('.sbg').forEach(e=>{const on=e.dataset.s===s;if(on&&!e.style.backgroundImage)e.style.backgroundImage=`url(bg/${s}.webp)`;e.classList.toggle('on',on)})};
const pick=()=>{if(document.documentElement.classList.contains('locked'))return;const mid=innerHeight*.45;let m=0;
  const hs=document.querySelectorAll('#main h2[data-mk]');for(const h of hs){if(h.getBoundingClientRect().top>mid&&m)break;m=+(h.dataset.mk.slice(5,7))}
  setS(seasonOf(m||new Date().getMonth()+1))};
let raf=0;addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;pick()})},{passive:true});
new MutationObserver(()=>pick()).observe(document.getElementById('main'),{childList:true});pick()}
{const tb=document.getElementById('topbar');let st=false;const chk=()=>{if(document.documentElement.classList.contains('locked'))return;const v=window.scrollY>12;if(v!==st){st=v;tb.classList.toggle('stuck',v)}};addEventListener('scroll',chk,{passive:true});chk()}
const memoryDay=()=>jstNow().toISOString().slice(0,10);
let memoryClosed=false,memoryPick=null;
try{
  memoryClosed=localStorage.getItem('shishi-mem-closed')==='1';
  memoryPick=JSON.parse(localStorage.getItem('shishi-mem-pick'));
}catch{}
function memoryHtml(){
  if(tagF||q||month!=='all'||!photos.length)return '';
  const now=jstNow(),day=memoryDay(),num=now.getUTCDate();
  now.setUTCMonth(now.getUTCMonth()-1);
  const previous=now.getUTCDate()===num?now.toISOString().slice(0,10):null;
  const pool=photos.filter(p=>!p.busy);
  if(!pool.length)return '';
  let mem=previous?pool.filter(p=>p.date===previous):[];
  const random=!mem.length;
  const label=random?'ランダムな1枚':'1か月前の今日';
  if(random){
    let pick=memoryPick?.day===day&&pool.find(p=>p.id===memoryPick.id);
    if(!pick){
      const choices=pool.length>1?pool.filter(p=>p.id!==memoryPick?.id):pool;
      pick=choices[Math.floor(Math.random()*choices.length)];
      memoryPick={day,id:pick.id};
      try{localStorage.setItem('shishi-mem-pick',JSON.stringify(memoryPick))}catch{}
    }
    mem=[pick];
  }
  const cards=mem.slice(0,6).map(p=>chekiHtml({...p,src:thumbOf(p),net:p.thumb?blobUrl(p.thumb):srcOf(p)},'button',
    `data-id="${esc(p.id)}" data-k="${esc(sig(p))}" aria-label="${esc(penDate(p.date))}の写真"${selMode?` aria-pressed="${sel.has(p.id)}"`:''}`)).join('');
  return `<h2 class="memh"><button type="button" aria-controls="memories" aria-expanded="${!memoryClosed}">思い出<small>${label}</small></button></h2><div class="memrow${random?' random':''}" id="memories"${memoryClosed?' hidden':''}>${cards}</div>`;
}
$('#main').addEventListener('click',e=>{
  const toggle=e.target.closest('.memh button');
  if(!toggle)return;
  memoryClosed=!memoryClosed;
  $('#memories').hidden=memoryClosed;
  toggle.setAttribute('aria-expanded',String(!memoryClosed));
  try{localStorage.setItem('shishi-mem-closed',memoryClosed?'1':'0')}catch{}
});
function render(){
  const all=[...pending,...photos].sort(byOrder);
  $('#count').textContent=photos.length?`${photos.length}枚`:'';
  const qr=$('#qrow');if(qr)qr.hidden=!photos.length;
  const keys=[...new Set(all.map(p=>(p.date||'').slice(0,7)))];
  if(month!=='all'&&loaded&&!keys.includes(month))month='all';
  const tl=allTags();if(tagF&&loaded&&!tl.includes(tagF))tagF='';
  setHtml('#tags','');
  const tagChip=tl.length?`<button type="button" class="tagpick" data-tp aria-pressed="${!!tagF}" aria-label="タグで絞り込む">${tagF?`#${esc(tagF)}<span class="x">✕</span>`:'＃タグ'}</button>`:'';
  const reChip='<button type="button" class="rechip" data-reload aria-label="写真を読み込み直す"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg></button>';
  setHtml('#months',reChip+tagChip+(keys.length<2?'':[['all',photos.length?`すべて ${photos.length}`:'すべて'],...[...keys].sort().reverse().map(k=>[k,monthLabel(k)])].map(([k,l])=>`<button type="button" data-m="${esc(k)}" aria-pressed="${month===k}">${esc(l)}</button>`).join('')));
  document.body.classList.toggle('searchingPhotos',!!q&&!!all.length);
  const filterState=$('#filterState');
  if(filterState)filterState.hidden=!all.length||!(q||tagF||month!=='all');
  if(!all.length){lastKey='';
    $('#main').innerHTML=loaded&&db?`<div class="empty"><div class="cheki">${topHtml({date:today(),id:'e'})}<div class="ph"></div>${mgHtml({memo:'はじまり',id:'e'})}</div><img src="mascot-face.webp" alt="" style="height:84px;width:auto"><p>まだ写真がありません。<br>画面下の「写真を追加」から最初の1枚をどうぞ。</p></div>`:'';
    return;
  }
  const groups=new Map();
  let shown=0;for(const p of all){const k=(p.date||'').slice(0,7);if(month!=='all'&&k!==month)continue;if(tagF&&!(p.tags||[]).includes(tagF))continue;if(!qMatch(p))continue;shown++;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)}
  if(filterState&&!filterState.hidden){
    const scope=[month!=='all'&&monthLabel(month),tagF&&'#'+tagF].filter(Boolean).join('・');
    filterState.querySelector('span').textContent=shown+'枚　'+(scope||'検索結果');
  }
  if(!shown){lastKey='';$('#main').innerHTML=`<div class="empty"><img src="mascot-face.webp" alt="" style="height:84px;width:auto"><p>${q?`「${esc(q)}」は見つかりませんでした。`:'この条件の写真はありません。'}</p></div>`;return}
  /* nothing on screen changed but lighter copies: swap those in place and leave the page alone */
  const vis=[...groups].flatMap(([k,list])=>list);
  if(viewMode==='cal'&&!selMode){renderCal(groups,shown);return}
  const key=[memoryDay(),q,tagF,month,selMode,...vis.map(p=>p.busy?'busy:'+p.id+p.date+p.queued:p.id+'~'+sig(p)+'~'+(selMode&&sel.has(p.id)))].join('\n');
  if(!selMode&&key===lastKey&&$('#main').querySelector('.cheki')){
    for(const p of vis){if(p.busy)continue;for(const img of $('#main').querySelectorAll(`.cheki[data-id="${CSS.escape(p.id)}"] .ph img`))swapSrc(img,thumbOf(p))}
    return;
  }
  const memHtml=memoryHtml();
  lastKey=key;const keepY=(typeof dlg!=='undefined'&&dlg.open&&openY!=null)?openY:window.scrollY;
  const html=memHtml+[...groups].map(([k,list])=>`<h2 data-mk="${esc(k)}">${esc(monthLabel(k))}<small style="font-size:13px">${list.length}枚</small></h2><div class="wall">${list.map(p=>chekiHtml({...p,src:p.busy?p.preview:thumbOf(p),net:p.thumb?blobUrl(p.thumb):srcOf(p)},'button',p.busy?`disabled aria-label="アップロード中" data-tmp="${esc(p.id)}"`:`data-id="${esc(p.id)}" data-k="${esc(sig(p))}" aria-label="${esc(penDate(p.date))}の写真"${selMode?` aria-pressed="${sel.has(p.id)}"`:''}`)).join('')}</div>`).join('');
  /* keep cards whose content did not change, so their loaded photos never reload or flash */
  // The same photo has two independent DOM nodes in memories and the monthly wall.
  const cardKey=n=>(n.closest('.memrow')?'memory:':'wall:')+n.dataset.id;
  const old=new Map([...document.querySelectorAll('#main .cheki[data-id]')].map(n=>[cardKey(n),n]));
  const t=document.createElement('template');t.innerHTML=html;
  for(const n of t.content.querySelectorAll('.cheki[data-id]')){const o=old.get(cardKey(n));if(o&&o.dataset.k===n.dataset.k){if(n.hasAttribute('aria-pressed'))o.setAttribute('aria-pressed',n.getAttribute('aria-pressed'));else o.removeAttribute('aria-pressed');
    /* a lighter copy arrived: load it first, then swap, so the print never goes blank */
    const want=n.querySelector('.ph img')?.getAttribute('src'),img=o.querySelector('.ph img');
    if(img&&want)swapSrc(img,want);
    n.replaceWith(o)}}
  $('#main').replaceChildren(t.content);
  if(Math.abs(window.scrollY-keepY)>2)window.scrollTo(0,keepY);
}
/* ---------- calendar ---------- */
function renderCal(groups,shown){
  const key=['cal',memoryDay(),q,tagF,month,...[...groups].flatMap(([k,l])=>l.map(p=>p.id+'~'+sig(p)+'~'+(p.thumb||p.asset||p.preview||'')))].join('\n');
  if(key===lastKey&&$('#main').querySelector('.cal'))return;
  const memHtml=memoryHtml();
  lastKey=key;const keepY=window.scrollY,td=today();
  const html=memHtml+[...groups].map(([k,list])=>{
    const [y,m]=k.split('-').map(Number);if(!y||!m)return '';
    const first=new Date(y,m-1,1).getDay(),days=new Date(y,m,0).getDate(),byDay=new Map();
    for(const p of list){const d=+(p.date||'').slice(8,10);if(!byDay.has(d))byDay.set(d,[]);byDay.get(d).push(p)}
    let cells=['日','月','火','水','木','金','土'].map((w,i)=>`<span class="wd${i===0?' su':i===6?' sa':''}">${w}</span>`).join('')+'<span class="cday blank"></span>'.repeat(first);
    for(let d=1;d<=days;d++){const ds=`${k}-${String(d).padStart(2,'0')}`,l=byDay.get(d),p=l&&(l.find(x=>!x.busy)||l[0]),isT=ds===td?' today':'';
      cells+=p?`<button type="button" class="cday has${isT}" ${p.busy?'disabled':`data-id="${esc(p.id)}"`} data-k="${ds}" aria-label="${m}月${d}日の写真 ${l.length}枚"><span class="dn">${d}</span><img src="${esc(p.busy?p.preview:(thumbOf(p)||srcOf(p)))}" alt="" loading="lazy" decoding="async">${l.length>1?`<span class="n">${l.length}</span>`:''}</button>`
        :`<span class="cday${isT}" data-k="${ds}"><span class="dn">${d}</span></span>`}
    return `<section class="calcard"><h2 data-mk="${esc(k)}"><span class="cy">${y}年</span><b>${m}月</b><em>${list.length}枚</em></h2><div class="cal">${cells}</div></section>`}).join('');
  $('#main').innerHTML=html;
  if(Math.abs(window.scrollY-keepY)>2)window.scrollTo(0,keepY);
}
function setView(v){viewMode=v;try{localStorage.setItem('shishi-view',v)}catch(e){}$('#calBtn').setAttribute('aria-pressed',v==='cal');$('#calBtn').setAttribute('aria-label',v==='cal'?'写真の一覧に戻す':'カレンダー表示');lastKey='';render();window.scrollTo({top:0});if(typeof selUI==='function')selUI()}
$('#calBtn').addEventListener('click',()=>{if(selMode)return;setView(viewMode==='cal'?'list':'cal')});
$('#tags').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;tagF=b.dataset.t;try{localStorage.setItem('shishi-tag',tagF)}catch(err){}render();window.scrollTo({top:0})});
function setTagF(t){tagF=t;try{localStorage.setItem('shishi-tag',tagF)}catch(err){}lastKey='';render();window.scrollTo({top:0})}
function showTagPick(){
  const tl=allTags(),cnt=t=>photos.filter(p=>p.tags.includes(t)).length;
  room(0);
  sheet.innerHTML=`<div class="act tagsheet"><h3>タグで絞り込む</h3><div class="chips">${tl.map(t=>`<button type="button" data-pick="${esc(t)}" aria-pressed="${tagF===t}">#${esc(t)} <small>${cnt(t)}</small></button>`).join('')}</div>
  <div class="row">${tagF?'<button class="btn" type="button" data-pick="">絞り込みをやめる</button>':''}<button class="btn" type="button" data-a="close">閉じる</button></div></div>`;
  if(!dlg.open){setLite(true);dlg.showModal()}
}
/* reload: forget the saved photo links (they may have gone stale) and start the page fresh */
function hardReload(){try{localStorage.removeItem('shishi-urls')}catch(e){}toast('読み込み直しています…');setTimeout(()=>location.reload(),150)}
document.addEventListener('click',e=>{if(e.target.closest('[data-reload]'))hardReload()});
{let qT=null;const qi=$('#q');if(qi){qi.addEventListener('input',()=>{q=qi.value;$('#qclear').hidden=!q;clearTimeout(qT);qT=setTimeout(()=>{lastKey='';render()},160)});$('#qclear').addEventListener('click',()=>{q='';qi.value='';$('#qclear').hidden=true;lastKey='';render();qi.focus()})}}
document.addEventListener('click',e=>{if(!e.target.closest('[data-clearf]'))return;q='';const qi=$('#q');if(qi)qi.value='';const qc=$('#qclear');if(qc)qc.hidden=true;month='all';tagF='';try{localStorage.setItem('shishi-month','all');localStorage.setItem('shishi-tag','')}catch(err){}lastKey='';render();window.scrollTo({top:0})});
$('#months').addEventListener('click',e=>{if(e.target.closest('[data-tp]')){showTagPick();return}const b=e.target.closest('[data-m]');if(!b)return;month=b.dataset.m;try{localStorage.setItem('shishi-month',month)}catch(err){}render();window.scrollTo({top:0})});

/* Read the original before canvas re-encoding strips EXIF. No location lookup or upload here. */
function validGeo(value){
  if(typeof value==='string'){try{value=JSON.parse(value)}catch{return null}}
  const number=v=>typeof v==='string'&&/^[+-]?\d+(\.\d+)?$/.test(v.trim())?Number(v):v;
  const lat=number(value?.lat??value?.latitude),lon=number(value?.lon??value?.lng??value?.longitude);
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||(!lat&&!lon))return null;
  return {lat,lon};
}
async function readPhotoInfo(file){
  const {parse}=await import('./vendor/photo-exif.js');
  const info=await parse(file,{gps:true,reviveValues:false,translateValues:false,ihdr:false,jfif:false});
  const stamp=info?.DateTimeOriginal||info?.CreateDate||info?.ModifyDate;
  const m=stamp?.match?.(/^(\d{4}):(\d{2}):(\d{2})/);
  const date=m&&m[1]!=='0000'&&+m[2]>=1&&+m[2]<=12&&+m[3]>=1&&+m[3]<=new Date(+m[1],+m[2],0).getDate()?
    `${m[1]}-${m[2]}-${m[3]}`:null;
  const g=['N','S'].includes(info?.GPSLatitudeRef)&&['E','W'].includes(info?.GPSLongitudeRef)?validGeo(info):null;
  return [date,g?validGeo({lat:+g.lat.toFixed(3),lon:+g.lon.toFixed(3)}):null];
}

/* ---------- shrink before upload ---------- */
// Decode each selected image once. Keep only one full-size bitmap alive on iPhone.
async function resizePhoto(file,sizes){
  let src,url;
  const canvas=document.createElement('canvas');
  try{
    try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}
    catch{
      url=URL.createObjectURL(file);
      src=new Image();src.src=url;await src.decode();
    }
    const w=src.width,h=src.height,out=[];
    for(const [max,quality] of sizes){
      const k=Math.min(1,max/Math.max(w,h));
      canvas.width=Math.max(1,Math.round(w*k));canvas.height=Math.max(1,Math.round(h*k));
      canvas.getContext('2d').drawImage(src,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      if(!blob)throw Error('image conversion failed');
      out.push(blob);
    }
    return out;
  }finally{
    src?.close?.();if(url)URL.revokeObjectURL(url);canvas.width=canvas.height=0;
  }
}
async function shrink(file,max=1800,q=.86){return (await resizePhoto(file,[[max,q]]))[0]}
const preparations=new WeakMap();
let resizeTail=Promise.resolve();
function preparePhoto(file){
  if(!preparations.has(file)){
    const headers=readPhotoInfo(file).catch(()=>[null,null]);
    const images=resizeTail.then(()=>resizePhoto(file,[[1800,.86],[640,.8]]));
    resizeTail=images.then(()=>{},()=>{});
    preparations.set(file,{headers,images});
  }
  return preparations.get(file);
}

/* ---------- photos added without signal wait on this phone, then upload by themselves ---------- */
let qdb=null;
const qReady=new Promise(res=>{try{const r=indexedDB.open('shishi-queue',1);r.onupgradeneeded=()=>r.result.createObjectStore('q',{autoIncrement:true});r.onsuccess=()=>{qdb=r.result;res()};r.onerror=()=>res()}catch(e){res()}});
const qTx=(mode,fn)=>new Promise((ok,ng)=>{if(!qdb)return ok(null);const t=qdb.transaction('q',mode),st=t.objectStore('q');let out=null;fn(st,v=>out=v);t.oncomplete=()=>ok(out);t.onerror=()=>ng(t.error)});
const qPut=async it=>{await qReady;try{return await qTx('readwrite',(st,set)=>{const r=st.add(it);r.onsuccess=()=>set(r.result)})}catch(e){return null}};
const qDel=async k=>{await qReady;try{await qTx('readwrite',st=>st.delete(k))}catch(e){}};
const qAll=async()=>{await qReady;try{return await qTx('readonly',(st,set)=>{const out=[];const c=st.openCursor();c.onsuccess=()=>{const x=c.result;if(x){out.push([x.key,x.value]);x.continue()}else set(out)}})||[]}catch(e){return []}};
async function loadQueue(){
  const items=await qAll();
  for(const p of pending.filter(p=>p.queued))releasePrint(p);
  pending=pending.filter(p=>!p.queued).concat(items.map(([k,it])=>({id:'q'+k,qk:k,busy:true,queued:true,...it.meta,...(it.hand?{hand:it.hand,memoImg:URL.createObjectURL(it.hand)}:{}),preview:URL.createObjectURL(it.small)})));
  render();return items.length;
}
let flushing=false;
async function flushQueue(){
  if(flushing||!db||!navigator.onLine)return;flushing=true;const ids=[];
  try{for(const [k,it] of await qAll()){
      try{const id=await uploadOne(it.blob,it.small,it.meta,it.hand);await qDel(k);if(id)ids.push(id)}catch(e){console.error(e);break}}}
  finally{flushing=false}
  if(ids.length){await loadQueue();toast(`待機中だった${ids.length}枚を追加しました`,3500);logAct('add',ids,'')}
}
addEventListener('online',()=>setTimeout(flushQueue,1500));
setInterval(()=>{if(!document.hidden)flushQueue()},30e3);
async function uploadOne(blob,small,meta,hand){
  // Originals and thumbnails are independent. The snapshot signs all paths together.
  const results=await Promise.allSettled([
    assets.upload(blob,false),assets.upload(small,false),...(hand?[assets.upload(hand,false)]:[])
  ]);
  if(results[0].status==='rejected'||results[2]?.status==='rejected'){
    for(const r of results)if(r.status==='fulfilled')void discard(r.value.id);
    throw Error('photo upload failed');
  }
  const asset=results[0].value.id,thumb=results[1].value?.id||null;
  const row={...meta,asset,thumb,...(hand?{memoImg:results[2].value.id}:{})};
  if(meta.letterOnly)await ensureUrls([asset,thumb]);
  const {id}=await db.collection('photos').add(row);
  if(!id)throw Error('missing photo id');
  if(meta.letterOnly&&!letterPhotos.some(p=>p.id===id))letterPhotos.push({...row,id});
  if(thumb&&!local.has(thumb)){
    local.set(thumb,URL.createObjectURL(small));
    try{idb?.transaction('t','readwrite').objectStore('t').put(small,thumb)}catch{}
  }
  return id;
}
/* ---------- shutter sound (made on the fly, no file to load) ---------- */
let actx=null;
const soundOn=()=>{try{return localStorage.getItem('shishi-sound')!=='off'}catch(e){return true}};
function unlockAudio(){if(!soundOn())return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();
  const b=actx.createBuffer(1,1,22050),s=actx.createBufferSource();s.buffer=b;s.connect(actx.destination);s.start(0)}catch(e){}}
function noise(t,dur,f,q,gain,type='bandpass'){
  const n=Math.ceil(actx.sampleRate*dur),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
  const s=actx.createBufferSource();s.buffer=b;const fl=actx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  const g=actx.createGain();g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl).connect(g).connect(actx.destination);s.start(t);s.stop(t+dur)}
function shutter(){
  if(!soundOn()||!actx)return;try{if(actx.state==='suspended')actx.resume();const t=actx.currentTime+.02;
    noise(t,.05,3200,.9,.9);noise(t+.012,.03,900,1.2,.6);          /* カシャ */
    noise(t+.09,.06,2600,.9,.7);noise(t+.1,.04,700,1.4,.45);        /* ッ */
    const o=actx.createOscillator(),g=actx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(118,t+.24);o.frequency.linearRampToValueAtTime(132,t+.95);
    const lp=actx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;
    g.gain.setValueAtTime(.0001,t+.22);g.gain.exponentialRampToValueAtTime(.07,t+.3);g.gain.setValueAtTime(.07,t+.85);g.gain.exponentialRampToValueAtTime(.0001,t+1);
    o.connect(lp).connect(g).connect(actx.destination);o.start(t+.22);o.stop(t+1.02);  /* ジー（フィルムが出てくる音） */
  }catch(e){}}
$('#fab').addEventListener('click',unlockAudio);
// Previews stay visible until the server snapshot replaces them.
function newPrint(file,date,preview){
  return {id:'tmp'+Math.random(),file,preview:preview||URL.createObjectURL(file),
    date:date||(file.lastModified?ymd(new Date(file.lastModified)):today()),fixedDate:!!date,
    at:Date.now(),memo:'',ink:'k',tags:tagF?[tagF]:[],tilt:Math.round((Math.random()*5-2.5)*10)/10};
}
function releasePrint(p){
  URL.revokeObjectURL(p.preview);
  if(p.hand)URL.revokeObjectURL(p.memoImg);
}
function removePending(p){
  pending=pending.filter(x=>x!==p);
  releasePrint(p);
}
function settlePending(){
  for(const p of pending)if(p.posted&&photos.some(x=>x.id===p.posted))removePending(p);
}
async function postBatch(list){
  const ids=[];let queued=0,failed=0,index=0,done=0;
  const started=Date.now();
  const progress=()=>toast(list.length===1?'投稿中…':`投稿中… ${done} / ${list.length}枚`,0);
  progress();
  let frame;
  function preview(){if(!frame)frame=requestAnimationFrame(()=>{frame=null;render()})}
  async function worker(){
    while(index<list.length){
      const i=index++,p=list[i];
      p.busy=true;p.at=started-i;pending.push(p);preview();shutter();
      let item;
      try{
        const {headers,images}=preparePhoto(p.file);
        const [exif,geo]=await headers;
        if(!p.fixedDate&&exif&&p.date!==exif){p.date=exif;preview()}
        const [blob,small]=await images;
        const {date,memo,ink,tags,tilt,at,crop,stickers,hand}=p;
        const meta={date,memo,ink,tags,tilt,at,crop,stickers,...(geo?{geo}:{})};
        item={blob,small,meta,hand};
        if(!navigator.onLine)throw Error('offline');
        const id=await uploadOne(blob,small,meta,hand);
        p.posted=id;ids[i]=id;
        settlePending();
      }catch(e){
        if(item&&await qPut(item))queued++;else failed++;
        removePending(p);
      }
      preparations.delete(p.file);p.file=null;
      done++;if(done<list.length)progress();
    }
  }
  await Promise.all(Array.from({length:Math.min(2,list.length)},worker));
  if(frame)cancelAnimationFrame(frame);
  if(queued)await loadQueue();else render();
  const added=ids.filter(Boolean);
  if(added.length){logAct('add',added,'');if(!dlg.open)focusPhoto(added[0])}
  toast([added.length&&`${added.length}枚追加しました`,queued&&`${queued}枚は電波が戻ったら追加します`,failed&&`${failed}枚を追加できませんでした`].filter(Boolean).join('。'),queued||failed?5000:2200);
}

// Editing is entirely local until the user chooses to publish.
let drafts=[];
const isDraft=p=>!!p&&drafts.includes(p);
function nextDraft(){
  if(!drafts.length){cur=null;dlg.close();return}
  const p=cur=drafts[0];
  p.preview ||= URL.createObjectURL(p.file);
  NAV.stack=[];NAV.cur=null;
  showView();sheet.scrollTop=0;
  preparePhoto(p.file).headers.then(([date])=>{
    if(!date||p.fixedDate||cur!==p||!isDraft(p))return;
    p.date=date;
    const top=sheet.querySelector('.cheki .top');
    if(top)top.outerHTML=topHtml(p);
  });
}
function publishDraft(){
  if(!isDraft(cur))return;
  const p=drafts.shift();
  nextDraft();
  postBatch([p]);
}
function dropAllDrafts(){
  for(const p of drafts)if(p.preview)releasePrint(p);
  drafts=[];cur=null;
}
// Clean up abandoned server drafts made by older versions only.
async function sweepDrafts(){
  const key='shishi-drafts';let old=[];
  try{old=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
  if(!Array.isArray(old)||!old.length)return;
  for(const id of old){
    const p=letterPhotos.find(x=>String(x.id)===id);
    if(p&&!letters.some(l=>String(l.photo_id)===id)){try{await purgePhoto(p)}catch{}}
  }
  try{localStorage.removeItem(key)}catch{}
}
/* ---------- ask before posting: into the album, or as a cheki for the other one ---------- */
let upList=[],upUrls=[];
function clearUp(){for(const u of upUrls)URL.revokeObjectURL(u);upUrls=[];upList=[]}
function confirmUpload(files){
  const list=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|heic|heif|webp)$/i.test(f.name));if(!list.length)return;
  clearUp();upList=list;upUrls=list.slice(0,9).map(f=>URL.createObjectURL(f));room(0);
  preparePhoto(list[0]);
  sheet.innerHTML=`<div class="act upc"><h3 id="upQ">この写真をアルバムに載せますか？</h3>
  <div class="upgrid n${Math.min(upUrls.length,3)}">${upUrls.map((u,i)=>`<span><img src="${u}" alt="">${i===8&&list.length>9?`<b>+${list.length-9}</b>`:''}</span>`).join('')}</div>
  <p class="me" style="margin:6px 0 2px">${list.length}枚の写真</p>
  <div class="update"><button type="button" class="upd${''}" data-up="dmode" aria-pressed="false">写真の日付のまま</button><input type="date" id="upDate" value="${today()}" max="${today()}" hidden></div>
  <div id="up1" class="upyes"><button type="button" class="btn pri" data-up="yes">はい</button><button type="button" class="btn" data-up="cancel">やめる</button></div>
  <div id="up2" hidden><div class="choice"><button type="button" class="btn pri" data-up="album">そのまま載せる<small>ふたりのアルバムに並びます${tagF?`（#${esc(tagF)} を付けます）`:''}</small></button>
  <button type="button" class="btn" data-up="albumedit">加工してから載せる<small>${list.length>1?'1枚目に':'写真に'}書き込み・シール・位置を付けられます</small></button></div>
  <div class="row"><button type="button" class="btn" data-up="no">戻る</button></div></div></div>`;
  setLite(true);if(!dlg.open)dlg.showModal();
  requestAnimationFrame(()=>{const f=document.activeElement;if(f&&sheet.contains(f))f.blur()});
}
$('#file').addEventListener('change',e=>{confirmUpload(e.target.files);e.target.value=''});


/* ---------- detail sheet ---------- */
const dlg=$('#dlg'),sheet=$('#sheet');

let lite=false;
const setLite=v=>{lite=v;dlg.classList.toggle('lite',v)};
const photoOr=()=>lite?'':chekiHtml({...cur,src:srcOf(cur),bg:thumbOf(cur),eager:true},'div');
let sheetAnchor=null;
function openPhoto(id){cur=photos.find(p=>p.id===id);if(!cur)return;{const gel=document.querySelector('#main .cheki[data-id="'+(window.CSS&&CSS.escape?CSS.escape(String(id)):String(id))+'"]');if(!dlg.open)sheetAnchor={id:String(id),top:gel?gel.getBoundingClientRect().top:null}}setLite(false);showView();if(!dlg.open)dlg.showModal();liftCard(id)}
const room=px=>sheet.style.setProperty('--room',px+'px');
function showView(){
  if(lite)setLite(false);
  rxOpen=false;rxTarget=String(cur.id);
  const sb=sibsOf(cur),si=sb.findIndex(x=>x.id===cur.id);
  room(cur.tags.length?416:372);
  sheet.innerHTML=`${isDraft(cur)?chekiHtml({...cur,src:srcOf(cur),bg:thumbOf(cur),eager:true},'div'):chekiHtml({...cur,src:srcOf(cur),bg:thumbOf(cur),eager:true},'div').replace(/<\/div>$/,'<div class="vback" aria-hidden="true"><img src="cheki-back.webp" alt=""><span class="vbackhint">タップで表にもどります</span></div></div>')}${cur.tags.length?`<div class="tagline">${cur.tags.map(t=>`<span>#${esc(t)}</span>`).join('')}</div>`:''}
  ${isDraft(cur)?'':`<div class="rxbar" id="rxbar">${rxBarHtml()}</div>`}
  <div class="vtools">${[['note','<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>','書き込む','a'],['open','<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h9.5L21 14.5V5a2 2 0 0 0-2-2z"/><path d="M15 21v-4a2 2 0 0 1 2-2h4"/>','シール','sk'],['pos','<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>','位置','a'],['date','<rect x="3" y="4.5" width="18" height="17" rx="3"/><path d="M3 10h18M8 2.5v4M16 2.5v4"/>','日付','a'],['tag','<path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/>','タグ','a'],...(sb.length>1&&!isDraft(cur)?[['order','<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>','並び替え','a']]:[])].map(([k,d,l,t])=>`<button type="button" data-${t}="${k}"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg><span>${l}</span></button>`).join('')}</div>
  ${isDraft(cur)?`<div class="vacts draft"><button type="button" class="btn" data-a="dropdraft">やめる</button><button type="button" class="btn pri" data-a="pubdraft">アルバムに載せる${drafts.length>1?`<small>あと${drafts.length-1}枚</small>`:''}</button></div>`:`<div class="vacts"><button type="button" class="vic del" data-a="ask" aria-label="削除"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg></button>${downloads?'<button type="button" class="btn" data-a="dl"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>保存</button>':''}<button type="button" class="vic" data-a="close" aria-label="閉じる"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`}`;
}
/* ---------- swipe left/right between photos in the big view (follows the album's visible order) ---------- */
const viewIds=()=>viewMode==='cal'&&!selMode?photos.filter(p=>(month==='all'||(p.date||'').slice(0,7)===month)&&(!tagF||(p.tags||[]).includes(tagF))).sort(byOrder).map(p=>p.id):visibleIds().filter(id=>photos.some(p=>p.id===id));
const inView=()=>dlg.open&&!lite&&!!sheet.querySelector('[data-a=pos]');
function stepPhoto(d,card){
  const ids=viewIds(),i=ids.indexOf(cur&&cur.id),j=i+d;
  if(i<0||j<0||j>=ids.length){if(card){card.style.transition='transform .25s';card.style.transform=''}return false}
  const go=()=>{if(card&&!card.isConnected)return;const next=photos.find(p=>p.id===ids[j]);if(!next||!inView())return;cur=next;showView();const n=sheet.querySelector('.cheki');if(n){n.style.transition='none';n.style.transform=`translateX(${d*40}%)`;n.style.opacity='0';requestAnimationFrame(()=>requestAnimationFrame(()=>{n.style.transition='transform .22s ease-out, opacity .22s';n.style.transform='';n.style.opacity=''}))}};
  if(card){card.style.transition='transform .18s ease-in, opacity .18s';card.style.transform=`translateX(${-d*110}%)`;card.style.opacity='0';setTimeout(go,170)}else go();
  return true;
}
{let sx=0,sy=0,card=null,dir=0;
sheet.addEventListener('touchstart',e=>{if(card&&e.touches.length>1)card.style.transform='';card=null;if(!inView()||isDraft(cur)||e.touches.length!==1)return;const c=e.target.closest('#sheet > .cheki');if(!c||(c.dataset.zs&&+c.dataset.zs>1.02))return;card=c;sx=e.touches[0].clientX;sy=e.touches[0].clientY;dir=0;c.style.transition='none'},{passive:true});
sheet.addEventListener('touchmove',e=>{if(!card)return;const dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;
  if(!dir){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;dir=Math.abs(dx)>Math.abs(dy)*1.2?1:-1}
  if(dir!==1){card=null;return}
  e.preventDefault();card.style.transform=`translateX(${dx}px) rotate(${dx/40}deg)`},{passive:false});
const end=e=>{if(!card)return;const c=card;card=null;if(dir!==1)return;const dx=(e.changedTouches[0]||{}).clientX-sx;
  if(Math.abs(dx)>Math.min(60,c.offsetWidth*.2)){lpFired=false;stepPhoto(dx<0?1:-1,c)}else{c.style.transition='transform .25s';c.style.transform=''}};
sheet.addEventListener('touchend',end);sheet.addEventListener('touchcancel',e=>{if(card){card.style.transition='transform .25s';card.style.transform='';card=null}});
/* tap the viewer cheki to see the back of the film — view only, nothing else happens */
{let tx=0,ty=0,tMoved=false;
sheet.addEventListener('touchstart',e=>{if(!inView())return;if(!e.target.closest('#sheet > .cheki'))return;tx=e.touches[0].clientX;ty=e.touches[0].clientY;tMoved=false},{passive:true});
sheet.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientX-tx)>10||Math.abs(e.touches[0].clientY-ty)>10)tMoved=true},{passive:true});
function applyZoom(c){const s=+(c.dataset.zs||1),x=+(c.dataset.zx||0),y=+(c.dataset.zy||0),f=c.classList.contains('flipped');c.style.transform=(s>1.001||x||y)?'translate('+x+'px,'+y+'px) scale('+s+')'+(f?' rotateY(180deg)':''):(f?'rotateY(180deg)':'');c.classList.toggle('zoomed',s>1.02)}
function resetZoom(c){if(!c.dataset.zs)return;c.style.transition='transform .25s';c.dataset.zs='1';c.dataset.zx='0';c.dataset.zy='0';applyZoom(c);setTimeout(()=>{c.style.transition=''},280)}
let zg=null;
sheet.addEventListener('gesturestart',e=>{if(inView())e.preventDefault()});
sheet.addEventListener('touchstart',e=>{if(!inView())return;const c=e.target.closest('#sheet > .cheki');if(!c||!c.querySelector('.vback'))return;
  if(e.touches.length===2){const t0=e.touches[0],t1=e.touches[1],r=c.getBoundingClientRect(),s0=+(c.dataset.zs||1),x0=+(c.dataset.zx||0),y0=+(c.dataset.zy||0);zg={c,d0:Math.hypot(t1.clientX-t0.clientX,t1.clientY-t0.clientY)||1,s0,x0,y0,mx0:(t0.clientX+t1.clientX)/2,my0:(t0.clientY+t1.clientY)/2,cx:r.left+r.width/2-x0,cy:r.top+r.height/2-y0};tMoved=true}
  else if(e.touches.length===1&&+(c.dataset.zs||1)>1.02)zg={c,pan:true,lx:e.touches[0].clientX,ly:e.touches[0].clientY}},{passive:true});
sheet.addEventListener('touchmove',e=>{if(!zg)return;const c=zg.c;
  if(zg.pan){const t=e.touches[0];if(!t)return;const dx=t.clientX-zg.lx,dy=t.clientY-zg.ly;zg.lx=t.clientX;zg.ly=t.clientY;const s=+(c.dataset.zs||1),mx=(s-1)*c.offsetWidth/2+50,my=(s-1)*c.offsetHeight/2+50;c.dataset.zx=Math.max(-mx,Math.min(mx,+(c.dataset.zx||0)+dx));c.dataset.zy=Math.max(-my,Math.min(my,+(c.dataset.zy||0)+dy));applyZoom(c);e.preventDefault();return}
  if(e.touches.length!==2)return;const t0=e.touches[0],t1=e.touches[1],d=Math.hypot(t1.clientX-t0.clientX,t1.clientY-t0.clientY),mx=(t0.clientX+t1.clientX)/2,my=(t0.clientY+t1.clientY)/2,s=Math.max(1,Math.min(3.2,zg.s0*d/zg.d0)),px=(zg.mx0-zg.cx-zg.x0)/zg.s0,py=(zg.my0-zg.cy-zg.y0)/zg.s0,mxx=(s-1)*c.offsetWidth/2+50,myy=(s-1)*c.offsetHeight/2+50;c.dataset.zs=s;c.dataset.zx=Math.max(-mxx,Math.min(mxx,mx-zg.cx-px*s));c.dataset.zy=Math.max(-myy,Math.min(myy,my-zg.cy-py*s));applyZoom(c);e.preventDefault()},{passive:false});
const zend=e=>{if(!zg)return;const c=zg.c;zg=null;if(e.touches.length===1&&+c.dataset.zs>1.05){const t=e.touches[0];zg={c,pan:true,lx:t.clientX,ly:t.clientY};return}if(+(c.dataset.zs||1)<=1.05)resetZoom(c)};
sheet.addEventListener('touchend',zend);sheet.addEventListener('touchcancel',zend);
function flipViewer(c){if(c.dataset.turning)return;c.dataset.turning='1';c.classList.add('turning');const toBack=!c.classList.contains('flipped');c.classList.toggle('flipped',toBack);const a=c.animate([{transform:'rotateY('+(toBack?0:180)+'deg)'},{transform:'rotateY('+(toBack?180:0)+'deg)'}],{duration:480,easing:'cubic-bezier(.3,.7,.3,1)',fill:'forwards'});a.onfinish=()=>{a.cancel();c.classList.remove('turning');applyZoom(c);delete c.dataset.turning}}
sheet.addEventListener('click',e=>{if(!inView()||tMoved)return;const c=e.target.closest('#sheet > .cheki');if(!c||!c.querySelector('.vback'))return;if(+(c.dataset.zs||1)>1.02){resetZoom(c);return}flipViewer(c)});
}
document.addEventListener('keydown',e=>{if(!inView()||/INPUT|TEXTAREA/.test(document.activeElement?.tagName||''))return;if(e.key==='ArrowRight')stepPhoto(1);else if(e.key==='ArrowLeft')stepPhoto(-1)});
}
function showOrder(){
  const sb=sibsOf(cur),si=sb.findIndex(x=>x.id===cur.id);
  if(sb.length<2)return showView();
  room(170);
  sheet.innerHTML=`${photoOr()}<p class="ask" style="margin:4px 0 0">同じ日の写真の中で順番を入れ替えます</p>
  ${`<div class="order"><button class="btn" data-a="mvL" ${si<=0?'disabled':''} aria-label="前へ移動">◀ 前へ</button><span>同じ日の ${si+1} / ${sb.length} 枚目</span><button class="btn" data-a="mvR" ${si>=sb.length-1?'disabled':''} aria-label="次へ移動">次へ ▶</button></div>`}
  <div class="row"><button class="btn pri" data-a="view">完了</button></div>`;
}
function miniHtml(){
  const memo=cur.memo?esc(cur.memo):cur.memoImg?'（手書きの書き込み）':'';
  return `<div class="mhead"><div class="mini">${chekiHtml({...cur,src:thumbOf(cur),eager:true},'div')}</div><div><b>${esc(penDate(cur.date))}</b>${memo?`<span>${memo}</span>`:''}${cur.tags.length?`<span>${cur.tags.map(t=>'#'+esc(t)).join(' ')}</span>`:''}</div></div>`;
}
function showMenu(){
  room(0);
  sheet.innerHTML=`${miniHtml()}
  <div class="lmenu">${downloads?'<button type="button" data-a="dl"><i><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg></i><span>カメラロールに保存</span></button>':''}<button type="button" class="del" data-a="ask"><i><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg></i><span>削除</span></button></div>
  <button type="button" class="btn lclose" data-a="close">閉じる</button>`;
}
/* ---------- trash: a deleted photo stays 30 days in 「最近削除した項目」 ---------- */

async function purgePhoto(p){
  const refs=await relatedLetters(p.id);
  if(refs.length){
    await db.collection('photos').doc(p.id).update({letterOnly:true,deleted:null});
    return;
  }
  await db.collection('photos').doc(p.id).delete();
  for(const path of [p.asset,p.thumb])if(path)await discard(path);
  if(p.memoImg)await releaseInk(p.memoImg);
}
async function trashPhoto(p){
  await db.collection('photos').doc(p.id).update({deleted:new Date().toISOString()});
  return true;
}
const trashLeft=p=>Math.max(0,30-Math.floor((Date.now()-Date.parse(p.deleted))/864e5));
let purged=false;
async function autoPurge(){if(purged)return;purged=true;for(const p of trash.filter(p=>trashLeft(p)<=0)){try{await purgePhoto(p)}catch(e){}}}
function showTrash(){
  room(0);
  sheet.innerHTML=`<div class="act trash"><div class="shead"><h3>最近削除した項目</h3><p>削除から30日を過ぎると、次にアプリを開いたときに完全に消えます</p></div>
  ${trash.length?`<div class="tgrid">${trash.map(p=>`<button type="button" data-tr="${esc(p.id)}"><img src="${thumbOf(p)}" alt="" loading="lazy"><em>あと${trashLeft(p)}日</em></button>`).join('')}</div>
  <p class="lhint">写真をタップすると、元に戻すか選べます</p>
  <div class="trbtns"><button type="button" class="btn" data-ta="restoreAll">すべて元に戻す</button><button type="button" class="btn danger-t" data-ta="purgeAll">すべて完全に削除</button></div>`
  :`<div class="tempty"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg><p>削除した写真はありません</p></div>`}
  <button class="btn lclose" type="button" data-ta="back">戻る</button></div>`;
  if(!dlg.open)dlg.showModal();
}
async function restore(list){let ok=0;for(const p of list){try{await db.collection('photos').doc(p.id).update({deleted:null});ok++}catch(e){}}return ok}
sheet.addEventListener('click',async e=>{
  const t=e.target.closest('.trash [data-tr]');
  if(t){const p=trash.find(x=>String(x.id)===t.dataset.tr);if(!p)return;
    const k=await ask('この写真をどうしますか？',`${md(p.date)}の写真・あと${trashLeft(p)}日で完全に消えます`,[{k:'back',label:'アルバムに戻す',cls:'pri'},{k:'purge',label:'完全に削除',cls:'danger-t'}]);
    if(k==='back'){if(await restore([p]))toast('アルバムに戻しました',2200);else toast('戻せませんでした。もう一度お試しください',3000)}
    else if(k==='purge'){if(!await ask('完全に削除しますか？','もとに戻せません。おてがみで使っている写真はポストに残ります。',[{k:'y',label:'完全に削除',cls:'pri danger'}]))return;try{await purgePhoto(p);toast('完全に削除しました',2200)}catch(err){toast('削除できませんでした',3000)}}
    return}
  const b=e.target.closest('.trash [data-ta]');if(!b)return;const a=b.dataset.ta;
  if(a==='back')back();
  else if(a==='restoreAll'){const n=await restore([...trash]);toast(`${n}枚をアルバムに戻しました`,2500)}
  else if(a==='purgeAll'){if(!await ask(`${trash.length}枚を完全に削除しますか？`,'もとに戻せません。おてがみで使っている写真はポストに残ります。',[{k:'y',label:'すべて完全に削除',cls:'pri danger'}]))return;let n=0;for(const p of [...trash]){try{await purgePhoto(p);n++}catch(err){}}toast(`${n}枚を完全に削除しました`,2500)}
});
function showAsk(){
  room(250);
  sheet.innerHTML=`${lite?miniHtml():photoOr()}<p class="ask">この写真をアルバムから削除しますか？<br><small style="color:var(--mute)">30日間は「最近削除した項目」から戻せます</small></p>
  <div class="vacts"><button class="btn" data-a="view">やめる</button><button class="btn pri danger" data-a="del"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg>削除する</button></div>`;
}
function showDate(){
  room(235);
  sheet.innerHTML=`${photoOr()}<label class="fld dt">写真の日付<input type="date" id="dIn" value="${esc(cur.date)}"></label>
  <div class="row"><button class="btn" data-a="view">やめる</button><button class="btn pri" data-a="saveDate">保存</button></div>`;
  $('#dIn').addEventListener('input',e=>{const t=sheet.querySelector('.top');if(t)t.outerHTML=topHtml({...cur,date:e.target.value})});
}
let draft=null;
/* tags: single photo (cur) or the selected set (bulk) */
let tagDraft=null,tagBulk=false;
function showTags(bulk){
  tagBulk=bulk;tagDraft=new Set(bulk?[]:cur.tags);
  room(bulk?0:420);
  const list=[...new Set([...allTags(),...tagDraft])];
  sheet.innerHTML=`${bulk?`<p class="ask" style="font-weight:700;margin-top:6px">選んだ${sel.size}枚にタグを付ける</p>`:photoOr()}
  <div class="fld">タグ（タップで付け外し）<div class="chips" id="chips">${list.length?list.map(t=>`<button type="button" data-tag="${esc(t)}" aria-pressed="${tagDraft.has(t)}">#${esc(t)}</button>`).join(''):'<span style="font-size:14px">まだタグはありません。下で作れます。</span>'}</div></div>
  ${(()=>{const sg=tagSuggest(bulk);return sg.length?`<div class="fld">おすすめ<div class="chips sugg" id="sugg">${sg.map(t=>`<button type="button" data-sg="${esc(t)}">＋ #${esc(t)}</button>`).join('')}</div></div>`:''})()}
  <div class="fld">新しいタグ<div class="addtag"><input type="text" id="tIn" maxlength="20" placeholder="例：沖縄旅行" enterkeyhint="done"><button class="btn" type="button" data-a="addTag">追加</button></div></div>
  <div class="row tight"><button class="btn" data-a="${bulk?'close':'view'}">やめる</button><button class="btn pri" data-a="saveTags">保存</button></div>`;
  $('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-tag]');if(!b)return;const t=b.dataset.tag;tagDraft.has(t)?tagDraft.delete(t):tagDraft.add(t);b.setAttribute('aria-pressed',tagDraft.has(t))});
  $('#tIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addTag()}});
  $('#sugg')?.addEventListener('click',e=>{const b=e.target.closest('[data-sg]');if(!b)return;const t=b.dataset.sg;tagDraft.add(t);const c=$('#chips');if(!c.querySelector('button'))c.innerHTML='';
    let x=[...c.querySelectorAll('[data-tag]')].find(y=>y.dataset.tag===t);if(!x)c.insertAdjacentHTML('beforeend',`<button type="button" data-tag="${esc(t)}" aria-pressed="true">#${esc(t)}</button>`);else x.setAttribute('aria-pressed','true');
    b.remove();if(!$('#sugg').children.length)$('#sugg').parentElement.remove()});
}
/* suggestions: tags on photos taken within two days of these, then the tags used most recently */
function tagSuggest(bulk){
  const targets=bulk?photos.filter(p=>sel.has(p.id)):[cur];if(!targets.length)return [];
  const have=new Set(bulk?(targets[0]?targets[0].tags.filter(t=>targets.every(p=>p.tags.includes(t))):[]):cur.tags),day=d=>Date.parse(d+'T00:00:00')/864e5,ds=targets.map(p=>day(p.date)).filter(Number.isFinite);
  const near=new Map();
  for(const p of photos){if(targets.includes(p))continue;const d=day(p.date);if(!ds.some(x=>Math.abs(x-d)<=2))continue;for(const t of p.tags)near.set(t,(near.get(t)||0)+1)}
  const out=[...near].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  for(const p of [...photos].sort((a,b)=>(b.at||0)-(a.at||0))){for(const t of p.tags)if(!out.includes(t))out.push(t);if(out.length>=8)break}
  return out.filter(t=>!have.has(t)).slice(0,6);
}
function addTag(){
  const t=cleanTag($('#tIn').value);if(!t)return;
  tagDraft.add(t);const c=$('#chips');if(!c.querySelector('button'))c.innerHTML='';
  let b=[...c.querySelectorAll('[data-tag]')].find(x=>x.dataset.tag===t);
  if(!b){c.insertAdjacentHTML('beforeend',`<button type="button" data-tag="${esc(t)}" aria-pressed="true">#${esc(t)}</button>`)}else b.setAttribute('aria-pressed','true');
  $('#tIn').value='';
}
async function saveTags(){
  const pend=cleanTag($('#tIn').value);if(pend)tagDraft.add(pend);
  const add=[...tagDraft].slice(0,12);
  if(!tagBulk)return save({tags:add},'タグを保存しました');
  if(!add.length){dlg.close();return}
  const ids=[...sel];let ok=0;dlg.close();
  for(const id of ids){const p=photos.find(x=>x.id===id);if(!p)continue;
    toast(`タグを付けています… ${ok}/${ids.length}`);
    try{await db.collection('photos').doc(id).update({tags:[...new Set([...p.tags,...add])].slice(0,12)});ok++}catch(e){}}
  toast(ok===ids.length?`${ok}枚に #${add.join(' #')} を付けました`:`${ids.length-ok}枚にタグを付けられませんでした`,3500);
  if(ok===ids.length)setSel(false);
}
/* framing: drag the photo inside the frame, slider to zoom */
let posDraft=null;
function applyPos(){const img=sheet.querySelector('.ph img');if(img)img.style.cssText=cropCss(posDraft);const z=$('#zIn');if(z)z.value=posDraft.z}
function showPos(){
  posDraft=cropOf(cur);room(250);
  sheet.innerHTML=`${chekiHtml({...cur,src:srcOf(cur),eager:true},'div')}
  <p class="hint" style="margin:0">写真を指で動かして、写したい部分を枠に収めてください</p>
  <label class="fld" style="grid-template-columns:auto 1fr;align-items:center;gap:12px">拡大<input type="range" id="zIn" min="1" max="3" step="0.01" value="${posDraft.z}" style="width:100%;accent-color:var(--acc);min-height:44px"></label>
  <div class="row tight"><button class="btn" data-a="posReset">元に戻す</button><button class="btn" data-a="view">やめる</button><button class="btn pri" data-a="savePos">保存</button></div>`;
  bindPos();
}
function bindPos(){
  const ph=sheet.querySelector('.ph'),img=ph&&ph.querySelector('img');if(!img)return;ph.style.touchAction='none';ph.style.cursor='grab';
  $('#zIn').addEventListener('input',e=>{posDraft.z=+e.target.value;applyPos()});
  let last=null;
  ph.addEventListener('pointerdown',e=>{if(ph.closest('.lmedit')&&!ph.closest('.lmedit.pos'))return;e.preventDefault();ph.setPointerCapture(e.pointerId);last=[e.clientX,e.clientY]});
  ph.addEventListener('pointermove',e=>{
    if(!last||!img.naturalWidth)return;
    const fw=ph.clientWidth,fh=ph.clientHeight,k=Math.max(fw/img.naturalWidth,fh/img.naturalHeight),z=posDraft.z;
    const ox=img.naturalWidth*k*z-fw,oy=img.naturalHeight*k*z-fh;
    const dx=e.clientX-last[0],dy=e.clientY-last[1];last=[e.clientX,e.clientY];
    if(ox>1)posDraft.x=Math.max(0,Math.min(100,posDraft.x-dx/ox*100));
    if(oy>1)posDraft.y=Math.max(0,Math.min(100,posDraft.y-dy/oy*100));
    posDraft.x=Math.round(posDraft.x*10)/10;posDraft.y=Math.round(posDraft.y*10)/10;applyPos();
  });
  const end=()=>{last=null};ph.addEventListener('pointerup',end);ph.addEventListener('pointercancel',end);
}
let strokes=[];
function showNote(){
  draft={memo:cur.memo||'',ink:cur.ink||'k',mode:cur.memoImg?'pen':'text'};strokes=[];
  noteUI();
}
function noteUI(){
  const pen=draft.mode==='pen';
  room(pen?470:400);
  const has=cur.memo||cur.memoImg;
  sheet.innerHTML=`${chekiHtml({...cur,src:srcOf(cur),bg:thumbOf(cur),eager:true},'div')}
  <div class="seg"><button type="button" data-mode="text" aria-pressed="${!pen}">文字で書く</button><button type="button" data-mode="pen" aria-pressed="${pen}">指で書く</button></div>
  ${pen?`<p class="padhint">下の白い欄に、指でなぞって書けます</p><canvas class="pad" id="pad"></canvas><div class="row tight"><button class="btn" data-a="undo">1画戻す</button><button class="btn" data-a="wipe">全部消す</button></div>`
  :`<label class="fld">余白に書く言葉（${MAXLEN}文字まで）<input type="text" id="nIn" maxlength="${MAXLEN}" placeholder="例：気をつけてね!!" value="${esc(draft.memo)}" enterkeyhint="done"></label>`}
  <div class="sw" id="swI" aria-label="ペンの色"><span class="swlab" aria-hidden="true">ペンの色</span>${INK.map(i=>`<button type="button" data-i="${i}" style="color:${INK_FG[i]}" aria-label="${INK_NAME[i]}ペン" aria-pressed="${draft.ink===i}"><span class="pen" style="width:20px;height:20px;border-radius:50%"></span></button>`).join('')}</div>
  <div class="row tight">${has?'<button class="btn del" data-a="peel">消す</button>':''}<button class="btn" data-a="view">やめる</button><button class="btn pri" data-a="saveNote">保存</button></div>`;
  const drawMg=()=>{sheet.querySelector('.mg').outerHTML=pen?'<div class="mg"><canvas class="hand" id="mini"></canvas></div>':mgHtml({...cur,...draft,memoImg:null})};
  drawMg();
  sheet.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{draft.mode=b.dataset.mode;noteUI()}));
  $('#swI').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;draft.ink=b.dataset.i;$('#swI').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));pen?paint():drawMg()});
  if(!pen){$('#nIn').addEventListener('input',e=>{draft.memo=e.target.value;drawMg()});return}
  const pad=$('#pad');let curS=null;
  const pt=e=>{const r=pad.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);curS=[pt(e)];strokes.push(curS);paint()});
  pad.addEventListener('pointermove',e=>{if(!curS)return;for(const ce of (e.getCoalescedEvents?.()||[e]))curS.push(pt(ce));paint()});
  const end=()=>{curS=null};pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end);
  paint();
}
/* marker ink: round nib, slightly translucent so crossings darken, edges a touch uneven */
function drawInk(c,W,H,col,S=strokes){
  const x=c.getContext('2d');x.clearRect(0,0,W,H);x.lineCap='round';x.lineJoin='round';
  const lw=W*.016;
  for(const s of S){
    x.globalAlpha=.9;x.strokeStyle=col;x.fillStyle=col;
    if(s.length<2){x.beginPath();x.arc(s[0][0]*W,s[0][1]*H,lw/2,0,7);x.fill();continue}
    for(const [k,a] of [[1,.9],[.55,.35]]){
      x.globalAlpha=a;x.lineWidth=lw*k;x.beginPath();x.moveTo(s[0][0]*W,s[0][1]*H);
      for(let i=1;i<s.length-1;i++){const mx=(s[i][0]+s[i+1][0])/2*W,my=(s[i][1]+s[i+1][1])/2*H;x.quadraticCurveTo(s[i][0]*W,s[i][1]*H,mx,my)}
      const l=s[s.length-1];x.lineTo(l[0]*W,l[1]*H);x.stroke();
    }
  }
  x.globalAlpha=1;
}
function paint(){
  const col=INK_FG[draft.ink]||'#1d1d1f';
  for(const c of [$('#pad'),$('#mini')]){if(!c)continue;const r=c.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1);
    const W=Math.round(r.width*d),H=Math.round(r.height*d);if(c.width!==W)c.width=W;if(c.height!==H)c.height=H;drawInk(c,W,H,col)}
}
async function savePen(){
  const target=cur,old=cur.memoImg;
  if(!strokes.length){if(!old)return showView();if(await save({memoImg:null,memo:'',ink:draft.ink},'書き込みを消しました'))void releaseInk(old);return}
  const c=document.createElement('canvas');c.width=1000;c.height=222;drawInk(c,1000,222,INK_FG[draft.ink]||'#1d1d1f');
  if(!isDraft(target))toast('保存中…');
  try{const blob=await new Promise(r=>c.toBlob(r,'image/png'));
    if(cur!==target||!dlg.open)return;
    if(isDraft(target)){
      if(old)URL.revokeObjectURL(old);
      return save({hand:blob,memoImg:URL.createObjectURL(blob),memo:'',ink:draft.ink},'書き込みました');
    }
    const up=await assets.upload(blob);
    if(!await save({memoImg:up.id,memo:'',ink:draft.ink,note:null},'書き込みました'))return;logAct('memo',[cur.id],'');
    if(old)void releaseInk(old)}
  catch(e){toast('保存できませんでした。もう一度お試しください。',3500)}
}
async function save(patch,msg){
  if(isDraft(cur)){
    if(patch.date)cur.fixedDate=true;
    if(patch.memoImg===null)cur.hand=null;
    Object.assign(cur,patch);showView();return true;
  }
  const id=cur.id;
  try{await db.collection('photos').doc(id).update(patch);if(cur?.id===id){Object.assign(cur,patch);toast(msg,2000);showView()}return true}
  catch(e){toast('保存できませんでした。もう一度お試しください。',3500)}
}
sheet.addEventListener('click',async e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  if(a==='close'||a==='back')back();
  else if(a==='view'){if(NAV.stack.length)back();else showView()}
  else if(a==='pubdraft')publishDraft();
  else if(a==='dropdraft'&&isDraft(cur)){releasePrint(drafts.shift());toast(drafts.length?'この写真はやめました':'加工をやめました',2200);nextDraft()}
  else if(a==='ask')showAsk();
  else if(a==='date')showDate();
  else if(a==='note')showNote();
  else if(a==='saveDate'){const v=$('#dIn').value;if(/^\d{4}-\d{2}-\d{2}$/.test(v))save({date:v},'日付を変更しました')}
  else if(a==='saveNote'){
    if(draft.mode==='pen')savePen();
    else{const t=draft.memo.trim().slice(0,MAXLEN),old=cur.memoImg;const wasMemo=cur.memo;if(!await save({memo:t,ink:draft.ink,memoImg:null,note:null},t?'書き込みました':'書き込みを消しました'))return;if(t&&t!==wasMemo)logAct('memo',[cur.id],t);if(old)void releaseInk(old)}}
  else if(a==='peel'){const old=cur.memoImg;if(!await save({memo:'',memoImg:null,note:null},'書き込みを消しました'))return;if(old)void releaseInk(old)}
  else if(a==='undo'){strokes.pop();paint()}
  else if(a==='wipe'){strokes=[];paint()}
  else if(a==='bulkDel')bulkDelete();
  else if(a==='dl')savePhoto(cur);
  else if(a==='order')showOrder();
  else if(a==='mvL')moveCur(-1);
  else if(a==='mvR')moveCur(1);
  else if(a==='pos')showPos();
  else if(a==='posReset'){posDraft={x:50,y:50,z:1};applyPos()}
  else if(a==='savePos')save({crop:{...posDraft}},'位置を保存しました');
  else if(a==='tag')showTags(false);
  else if(a==='addTag')addTag();
  else if(a==='saveTags')saveTags();
  else if(a==='del'){
    const p=cur;
    try{const soft=await trashPhoto(p);dlg.close();toast(soft?'削除しました。30日間は「最近削除した項目」から戻せます':'削除しました',soft?3200:2000)}
    catch(err){toast('削除できませんでした。もう一度お試しください。',3500)}
  }
});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
/* keep the album where it was: the iPhone keyboard (writing a memo) can shift the page while the sheet is open */
const _show=dlg.showModal.bind(dlg);
/* stop the page scrolling under a sheet without pinning the body: position:fixed on body
   made iOS (home-screen app) shrink the visible height and leave an unpainted strip at the bottom */
const lockPage=y=>{document.documentElement.classList.add('locked')};
const unlockPage=()=>{document.documentElement.classList.remove('locked')};
dlg.showModal=()=>{if(dlg.open)return;openY=window.scrollY;if(!sheetAnchor)sheetAnchor={y:openY};lockPage(openY);_show()};
dlg.addEventListener('close',()=>{setLite(false);if(document.activeElement)document.activeElement.blur();
  const y=openY;openY=null;unlockPage();const sa=sheetAnchor;sheetAnchor=null;if(y==null&&!sa)return;
  let until=Date.now()+1600;addEventListener('touchstart',()=>{until=0},{once:true});
  const back=()=>{if(dlg.open||Date.now()>until)return;let acted=false;
    const cid=cur&&cur.id,el=cid?document.querySelector('#main .cheki[data-id="'+(window.CSS&&CSS.escape?CSS.escape(String(cid)):String(cid))+'"]'):(sa&&sa.id?document.querySelector('#main .cheki[data-id="'+(window.CSS&&CSS.escape?CSS.escape(sa.id):sa.id)+'"]'):null);
    if(el&&sa&&sa.top!=null){const d=el.getBoundingClientRect().top-sa.top;if(Math.abs(d)>1){window.scrollBy(0,d);acted=true}}
    else if(y!=null&&Math.abs(window.scrollY-y)>2){window.scrollTo(0,y);acted=true}
    setTimeout(back,acted?60:120)};
  back();requestAnimationFrame(back)});
$('#main').addEventListener('click',e=>{const cd=e.target.closest('.cday[data-id]');if(cd){openPhoto(cd.dataset.id);return}const b=e.target.closest('.cheki[data-id]');if(!b)return;if(lpFired){lpFired=false;return}
  if(selMode){const id=b.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);for(const card of $('#main').querySelectorAll(`.cheki[data-id="${CSS.escape(id)}"]`))card.setAttribute('aria-pressed',sel.has(id));selUI();return}
  openPhoto(b.dataset.id)});

/* ---------- select & bulk delete ---------- */
let selMode=false;const sel=new Set();
function selUI(){
  for(const id of [...sel])if(!photos.some(p=>p.id===id))sel.delete(id);
  document.body.classList.toggle('selecting',selMode);
  $('#selBtn').textContent=selMode?'完了':'選択';
  $('#selBar').hidden=!selMode;$('#fab').hidden=selMode||!assets;
  $('#selN').textContent=sel.size?`${sel.size}枚を選択中`:(innerWidth<=360?'選んでください':'写真を選んでください');
  $('#selDel').disabled=!sel.size;$('#selTag').disabled=!sel.size;$('#selDate').disabled=!sel.size;$('#selSave').disabled=!sel.size;
  $('#selAll').textContent=sel.size&&sel.size===visibleIds().length?'解除':'全選択';
}
const visibleIds=()=>[...document.querySelectorAll('#main .wall .cheki[data-id]')].map(b=>b.dataset.id);
function setSel(on){selMode=on;sel.clear();render();selUI()}
$('#selBtn').addEventListener('click',()=>setSel(!selMode));
$('#selAll').addEventListener('click',()=>{const ids=visibleIds();if(sel.size===ids.length)sel.clear();else ids.forEach(i=>sel.add(i));render();selUI()});
$('#selSave').addEventListener('click',async()=>{
  const list=[...sel].map(id=>photos.find(x=>x.id===id)).filter(Boolean);
  if(list.length>20){toast('一度に保存できるのは20枚までです',3000);return}
  savePhotos(list);
});
$('#selTag').addEventListener('click',()=>{if(!sel.size)return;cur=null;showTags(true);dlg.showModal()});
$('#selDate').addEventListener('click',()=>{
  if(!sel.size)return;cur=null;room(0);
  const list=[...sel].map(id=>photos.find(x=>x.id===id)).filter(Boolean),ds=[...new Set(list.map(p=>p.date))].sort();
  sheet.innerHTML=`<div class="act bdate"><div class="shead"><h3>${list.length}枚の日付を変える</h3><p>${ds.length===1?`今は ${esc(md(ds[0]))}`:`今は ${esc(md(ds[0]))} 〜 ${esc(md(ds[ds.length-1]))}`}</p></div>
  <div class="upgrid sm n${Math.min(list.length,3)}">${list.slice(0,9).map(p=>`<span><img src="${thumbOf(p)}" alt=""></span>`).join('')}</div>
  <div class="scard"><label class="bdl">新しい日付<input type="date" id="bdIn" value="${esc(ds[0]||today())}"></label></div>
  <div class="row"><button class="btn" type="button" data-a="close">やめる</button><button class="btn pri" type="button" id="bdGo">変更する</button></div></div>`;
  dlg.showModal();
});
sheet.addEventListener('click',async e=>{const b=e.target.closest('#bdGo');if(!b)return;
  const d=$('#bdIn').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){toast('日付を選んでください',2500);return}
  b.disabled=true;const ids=[...sel];let ok=0;
  for(const id of ids){toast(`日付を変えています… ${ok}/${ids.length}`);try{await db.collection('photos').doc(id).update({date:d,ord:null});ok++}catch(err){}}
  dlg.close();toast(ok===ids.length?`${ok}枚を${md(d)}にしました`:`${ids.length-ok}枚を変えられませんでした`,3000);if(ok===ids.length)setSel(false);else selUI()});
$('#selDel').addEventListener('click',()=>{
  if(!sel.size)return;cur=null;room(330);
  sheet.innerHTML=`<p class="ask" style="font-size:18px;font-weight:700;margin-top:10px">${sel.size}枚の写真を削除しますか？</p><p class="ask" style="color:var(--mute)">30日間は「最近削除した項目」から戻せます。</p>
  <div class="row"><button class="btn" data-a="close">やめる</button><button class="btn pri" data-a="bulkDel" style="background:#c0262d;border-color:#c0262d">削除する</button></div>`;
  dlg.showModal();
});
async function bulkDelete(){
  const ids=[...sel];let ok=0;dlg.close();
  for(const id of ids){
    const p=photos.find(x=>x.id===id);
    toast(`削除中… ${ok}/${ids.length}`);
    try{if(p)await trashPhoto(p);ok++;sel.delete(id)}catch(e){}
  }
  toast(ok===ids.length?`${ok}枚削除しました。30日間は「最近削除した項目」から戻せます`:`${ids.length-ok}枚を削除できませんでした`,3200);
  if(ok===ids.length)setSel(false);else selUI();
}

/* ---------- long press: grid print or the big print opens the menu ---------- */
let lpT=null,lpFired=false,lpXY=null;
const lpTarget=e=>posDraft&&sheet.querySelector('#zIn')?null:(e.target.closest('#sheet .flip, #sheet .lbox, #sheet .send, #sheet .stedit')?null:e.target.closest('#main .cheki[data-id], #sheet .ph'));
document.addEventListener('pointerdown',e=>{
  const t=lpTarget(e);if(!t||selMode||isDraft(cur))return;
  lpFired=false;lpXY=[e.clientX,e.clientY];clearTimeout(lpT);
  lpT=setTimeout(()=>{
    if(t.dataset.id){const p=photos.find(x=>x.id===t.dataset.id);if(!p)return;cur=p}
    if(!cur)return;
    lpFired=true;try{navigator.vibrate?.(12)}catch(err){}
    if(!dlg.open)setLite(true);
    showMenu();if(!dlg.open)dlg.showModal();
  },480);
});
document.addEventListener('pointermove',e=>{if(lpXY&&Math.hypot(e.clientX-lpXY[0],e.clientY-lpXY[1])>10){clearTimeout(lpT);lpXY=null}});
for(const ev of ['pointerup','pointercancel','scroll'])document.addEventListener(ev,()=>{clearTimeout(lpT);lpXY=null},{passive:true,capture:true});
document.addEventListener('contextmenu',e=>{if(lpTarget(e))e.preventDefault()});

/* ---------- save the full-size photo (not the small copy) to the phone ---------- */
async function savePhotos(list,print=false){
  const origin=sheet.firstElementChild;
  if(!list.length)return;
  const wasOpen=dlg.open;
  toast(list.length>1?`写真を用意しています… (${list.length}枚)`:'写真を用意しています…');
  let files;
  try{files=print?[await printCard(list[0])]:await downloads.prepare(list);if(print&&(!dlg.open||origin!==sheet.firstElementChild)){toast('',0);return}}catch(e){toast('写真を用意できませんでした。もう一度お試しください。',3500);return}
  toast('',0);
  room(0);
  sheet.innerHTML=`<div class="share"><p><b>${files.length}枚の写真の準備ができました</b></p><p style="font-size:14px;color:var(--mute)">下のボタンで開くメニューから「${files.length>1?`${files.length}枚の画像を保存`:'画像を保存'}」を選ぶと、カメラロールに入ります。</p>
  <button class="btn pri" type="button" id="shareGo" style="width:100%">カメラロールに保存する</button><button class="btn" type="button" data-a="close" style="width:100%">やめる</button></div>`;
  if(!wasOpen){setLite(true);dlg.showModal()}
  $('#shareGo').addEventListener('click',async()=>{
    try{await downloads.give(files);back();toast('保存しました',2500)}
    catch(e){if(e&&e.name==='AbortError')return;toast('保存できませんでした。もう一度お試しください。',3500)}
  });
}
async function savePhoto(p){
  if(!p)return;
  const mode=await ask('保存する画像を選んでね','',[{k:'print',label:'チェキのまま',cls:'pri'},{k:'raw',label:'元の写真'}]);
  if(mode)savePhotos([p],mode==='print');
}

/* ---------- small copies for the wall: older photos get one made once, in the background ---------- */
const tried=new Set();let filling=false;
async function backfill(){
  if(filling||!assets||!db)return;filling=true;
  try{
    for(;;){
      const p=photos.find(x=>!x.thumb&&x.asset&&!tried.has(x.id));if(!p)break;tried.add(p.id);
      try{
        const r=await fetch(srcOf(p));if(!r.ok)continue;
        const small=await shrink(await r.blob(),640,.8);
        const fresh=photos.find(x=>x.id===p.id);if(!fresh||fresh.thumb)continue;
        const up=await assets.upload(small);
        await db.collection('photos').doc(p.id).update({thumb:up.id});
      }catch(e){}
      await new Promise(r=>setTimeout(r,150));
    }
  }finally{filling=false}
}

/* ---------- one-time move of the photos from the earlier album (staged in the private "import" bucket) ---------- */
const IMPORT_DIR='import-6f8b8b6716fde4613f346ca4';let importing=false;
async function importOld(){
  if(importing||localStorage.getItem('shishi-imported')===IMPORT_DIR)return;importing=true;
  try{
    const imp=sb.storage.from('import');
    const {data:mf,error}=await imp.download(IMPORT_DIR+'/manifest.json');
    if(error||!mf)return;
    const items=JSON.parse(await mf.text());
    let n=0;
    for(const it of items){
      n++;toast(`以前の写真を移しています… ${n}/${items.length}`);
      const path=`old/${it.asset}.jpg`;
      const {data:ex}=await sb.from('photos').select('id').eq('path',path).limit(1);
      if(ex&&ex.length)continue;
      const cp=async(src,dst)=>{const {error}=await imp.copy(src,dst,{destinationBucket:BUCKET});if(error&&!/exist|duplicate/i.test(error.message||''))throw error};
      await cp(`${IMPORT_DIR}/${it.asset}.jpg`,path);
      let mi=null;if(it.memoImg){mi=`old/${it.memoImg}.png`;await cp(`${IMPORT_DIR}/${it.memoImg}.png`,mi)}
      chk(await sb.from('photos').insert(toRow({asset:path,...(validGeo(it.geo)?{geo:validGeo(it.geo)}:{}),memoImg:mi,date:it.date,memo:it.memo,ink:it.ink,crop:it.crop||null,tags:it.tags||[],tilt:it.tilt,ord:Number.isFinite(it.ord)?it.ord:null,at:it.at})));
    }
    const {data:left}=await imp.list(IMPORT_DIR,{limit:1000});
    if(left&&left.length)await imp.remove(left.map(f=>IMPORT_DIR+'/'+f.name));
    localStorage.setItem('shishi-imported',IMPORT_DIR);toast(`以前の写真${items.length}枚を移しました`,4000);reloadSoon(0);
  }catch(e){console.error(e);toast('以前の写真を移す途中で止まりました。開き直すと続きから再開します。',5000)}
  finally{importing=false}
}

/* ---------- sign in with the shared passphrase, then connect ---------- */
/* stay signed in: the passphrase is kept on this phone, so a dropped session is quietly signed back in */
const PW_KEY='shishi-pw';
const isNet=e=>!!e&&(e.name==='AuthRetryableFetchError'||/fetch|network|load failed|timed? ?out/i.test(e.message||''));
async function autoLogin(){
  /* the passphrase itself is no longer kept on the device (older copies are dropped here);
     the persisted Supabase session is what keeps both phones signed in */
  try{localStorage.removeItem(PW_KEY)}catch(e){}
  return false;
}
const keepStore=()=>{try{navigator.storage?.persist?.()}catch(e){}};
$('#loginF').addEventListener('submit',async e=>{
  e.preventDefault();const b=$('#loginB'),m=$('#loginMsg');b.disabled=true;m.textContent='確認しています…';
  try{
    const {error}=await sb.auth.signInWithPassword({email:LOGIN_EMAIL,password:$('#pw').value});
    if(error){m.textContent=/invalid/i.test(error.message)?'合言葉が違います':'うまくつながりませんでした。もう一度お試しください。';return}
    keepStore();
    m.textContent='';$('#login').hidden=true;start();
  }finally{b.disabled=false}
});
/* ---------- activity: who added photos / wrote on them, unread count + home-screen badge ---------- */
let myName=localStorage.getItem('shishi-name')||'';
let acts=[],actT=null;
const seenAt=()=>localStorage.getItem('shishi-seen')||'';
async function logAct(kind,ids,memo){
  ids=ids.filter(i=>!drafts.some(p=>p.id===i));if(!ids.length)return;
  if(kind==='add'||kind==='memo')queueRoom(kind,ids[0]);
  try{const {error}=await sb.from('activity').insert({actor:myName||'だれか',kind,photo_ids:ids.map(String),memo:memo||''});if(error)throw error;loadActs()}catch(e){console.error(e)}
}
async function loadActs(){
  try{const {data,error}=await sb.from('activity').select('*').order('created_at',{ascending:false}).limit(100);if(error)throw error;acts=data||[]}
  catch(e){console.error(e);return}
  if(!seenAt()&&acts.length)localStorage.setItem('shishi-seen',acts[0].created_at);
  updBadge();if(dlg.open&&sheet.querySelector('.acts'))showActs(true);
  loadRx();try{roomActs()}catch(e){}
}
const unread=()=>{const s=seenAt();return acts.filter(a=>a.kind!=='reaction'&&a.actor!==myName&&(!s||a.created_at>s)).length};
function updBadge(){
  const n=unread(),b=$('#bellN');b.hidden=!n;b.textContent=n>99?'99+':n;
  /* the home-screen icon only counts what came in before the last 6:00 a.m., so news arrives once a day in the morning */
  const cut=new Date();if(cut.getHours()<6)cut.setDate(cut.getDate()-1);cut.setHours(6,0,0,0);
  const sn=seenAt(),bn=acts.filter(a=>a.kind!=='reaction'&&a.actor!==myName&&(!sn||a.created_at>sn)&&new Date(a.created_at)<=cut).length;
  try{if(navigator.setAppBadge){bn?navigator.setAppBadge(bn):navigator.clearAppBadge()}}catch(e){}
  clearTimeout(updBadge.t);const nx=new Date(cut);nx.setDate(nx.getDate()+1);updBadge.t=setTimeout(updBadge,Math.min(nx-Date.now()+1000,2**31-1));
}
/* ---------- reactions: a Shishimaru stamp pressed on a photo, no editing, no words needed ---------- */
const RX=[['rx-love','すき'],['rx-good','いいね'],['rx-laugh','わらった'],['rx-melo','メロメロ'],['rx-wow','すごい'],['rx-thanks','ありがとう'],['rx-waku','わくわく'],['rx-otsu','おつかれさま']];
const rxLabel=id=>(RX.find(r=>r[0]===id)||[])[1]||'リアクション';
let reacts=[],rxOpen=false,rxTarget=null,rxMap=new Map();
const buildRxMap=()=>{rxMap=new Map();for(const r of reacts){for(const pid of (r.photo_ids||[]).map(String)){let a=rxMap.get(pid);if(!a){a=[];rxMap.set(pid,a)}if(!a.some(x=>x.actor===r.actor))a.push(r)}}};
async function loadRx(){
  try{const {data,error}=await sb.from('activity').select('*').eq('kind','reaction').order('created_at',{ascending:false}).limit(3000);if(error)throw error;reacts=data||[];buildRxMap()}catch(e){console.error(e);return}
  patchRxBadges();if(dlg.open&&sheet.querySelector('#rxbar'))renderRxBar();
}
const rxFor=id=>rxMap.get(String(id))||[];
const rxBadge=p=>{const rs=rxFor(p.id);return rs.length?`<span class="rxbd">${rs.slice(0,2).map(r=>`<img src="stickers/${esc(r.memo)}.webp" alt="">`).join('')}</span>`:''};
function patchRxBadges(){for(const el of document.querySelectorAll('#main .cheki[data-id]')){const b=el.querySelector('.rxbd'),rs=rxFor(el.dataset.id);
  if(!rs.length){if(b)b.remove();continue}
  const html=rs.slice(0,2).map(r=>`<img src="stickers/${esc(r.memo)}.webp" alt="">`).join('');
  if(b)b.innerHTML=html;else{const s=document.createElement('span');s.className='rxbd';s.innerHTML=html;el.appendChild(s)}}}
function rxBarHtml(letter=false){
  const rs=rxFor(rxTarget),mine=rs.find(r=>r.actor===myName),other=rs.find(r=>r.actor!==myName);
  if(rxOpen||letter)return `<div class="rxstrip"><button type="button" class="rxclose" data-rxclose aria-label="閉じる"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>${RX.map(([id,label])=>`<button type="button" data-rxp="${id}" class="${mine&&mine.memo===id?'on':''}" aria-label="${esc(label)}" aria-pressed="${!!mine&&mine.memo===id}"><img src="stickers/${id}.webp" alt="">${other&&other.memo===id?`<i class="rxwho">${esc(other.actor.slice(0,1))}</i>`:''}<span>${esc(label)}</span></button>`).join('')}</div>`;
  return `<div class="rxrow">${rs.map(r=>r.actor===myName?`<button type="button" class="rxchip me" data-rxp="${esc(r.memo)}" aria-label="自分のリアクションを消す"><span class="rxst"><img src="stickers/${esc(r.memo)}.webp" alt=""><small>${esc(rxLabel(r.memo))}</small></span>あなた</button>`:`<span class="rxchip"><span class="rxst"><img src="stickers/${esc(r.memo)}.webp" alt=""><small>${esc(rxLabel(r.memo))}</small></span>${esc(r.actor)}</span>`).join('')}<button type="button" class="rxadd" data-rxadd aria-expanded="false"><svg viewBox="0 0 24 24" width="16" height="16" fill="${mine?'currentColor':'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.8 4.6a5 5 0 0 0-7.1 0l-.7.7-.7-.7a5 5 0 1 0-7.1 7.1l7.8 7.8 7.8-7.8a5 5 0 0 0 0-7.1z"/></svg>リアクションをする！</button></div>`;
}
function renderRxBar(){const b=sheet.querySelector('#rxbar');if(b){
  const x=b.querySelector('.rxstrip')?.scrollLeft||0;
  b.innerHTML=rxBarHtml(!!$('#flip'));if(x&&b.firstChild)b.firstChild.scrollLeft=x;
}}
const sendingRx=new Set();
async function toggleRx(stamp){
  if(!myName){askName(()=>showView());return}
  const target=rxTarget,mine=rxFor(target).find(r=>r.actor===myName);
  if(sendingRx.has(target))return;
  sendingRx.add(target);
  try{
    if(mine){const {error}=await sb.from('activity').delete().eq('id',mine.id);if(error)throw error;reacts=reacts.filter(r=>String(r.id)!==String(mine.id))}
    if(!mine||mine.memo!==stamp){
      const {data,error}=await sb.from('activity').insert({actor:myName,kind:'reaction',photo_ids:[String(target)],memo:stamp}).select();if(error)throw error;
      if(data&&data[0])reacts.unshift(data[0]);
      queueRoom('reaction',target);
    }
    buildRxMap();
    if(rxTarget===target){
      rxOpen=false;renderRxBar();
      if(mine?.memo!==stamp&&$('#flip')){
        pulse();
        if(motionOK())sheet.querySelector('.rxstrip .on img')?.animate([{transform:'scale(.75)'},{transform:'scale(1.2) rotate(-8deg)'},{transform:'none'}],{duration:330});
      }
    }
    patchRxBadges();loadActs();
  }catch(e){console.error(e);mailNotice('リアクションできませんでした')}finally{sendingRx.delete(target)}
}
sheet.addEventListener('click',e=>{
  if(e.target.closest('[data-rxadd]')){rxOpen=true;renderRxBar();return}
  if(e.target.closest('[data-rxclose]')){rxOpen=false;renderRxBar();return}
  const b=e.target.closest('[data-rxp]');if(b)toggleRx(b.dataset.rxp);
});
function ago(t){const d=(Date.now()-new Date(t))/1000;if(d<60)return 'たった今';if(d<3600)return `${Math.floor(d/60)}分前`;if(d<86400)return `${Math.floor(d/3600)}時間前`;if(d<604800)return `${Math.floor(d/86400)}日前`;if(d<2592000)return `${Math.floor(d/604800)}週間前`;const x=new Date(t);return `${x.getFullYear()}.${x.getMonth()+1}.${x.getDate()}`}
function actLine(a){
  const n=(a.photo_ids||[]).length;
  if(a.kind==='add')return `が写真を${n>1?n+'枚':''}追加しました`;
  if(a.kind==='letter')return 'がおてがみを送りました';
  if(a.kind==='memo')return a.memo?`が書き込みました：<q>${esc(a.memo)}</q>`:'が手書きで書き込みました';
  if(a.kind==='reaction')return `が「${esc(rxLabel(a.memo))}」とリアクションしました`;
  return 'が更新しました';
}
function showLetterNotice(){
  setLite(true);
  sheet.innerHTML=`<div class="lnot">
  <img class="lnot-mascot" src="stickers/shishi-letter.webp" alt="">
  <h3>おてがみのお知らせ</h3>
  <p class="lnot-sub">しし丸郵便局から、大切なお知らせです</p>
  <p class="lnot-body">おてがみが届いたら、通知でお知らせします。</p>
  <div class="lnot-vis">
    <figure><span class="lnot-icon"><img src="apple-touch-icon.png" alt=""><em>1</em></span><figcaption>ホーム画面のアイコンに<br>バッジが出ます</figcaption></figure>
    <figure><span class="lnot-bell"><svg viewBox="0 0 24 24" width="27" height="27" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><em>1</em></span><figcaption>アプリのベルにも<br>数字が出ます</figcaption></figure>
  </div>
  <button type="button" class="lnot-btn" data-a="close">わかった</button>
  </div>`;
  if(!dlg.open)dlg.showModal();
}
function showActs(keep){
  const s=keep?(sheet.dataset.seen||''):seenAt();sheet.dataset.seen=s;
  const list=acts.filter(a=>a.kind!=='reaction'); /* reactions never notify: not in the feed, not in the badge */
  const canBadge='setAppBadge' in navigator&&'Notification' in window&&Notification.permission==='default';
  sheet.innerHTML=`<div class="act acts"><div class="shead"><h3>アクティビティ</h3><p>ふたりの最近のできごと <span class="verline">ver.${VTAG}</span></p></div>
  <div class="mecard"><span class="av">${esc([...(myName||'?')][0])}</span><span class="mn"><small>あなた</small><b>${esc(myName||'未設定')}</b></span><button type="button" data-a="rename">名前を変える</button><button type="button" data-guide>使い方</button></div>
  <div class="lsec"><b>最近</b>${list.length>1?'<button type="button" class="delall" data-del-all>すべて消す</button>':''}</div>
  ${list.length?`<ul class="alist">${list.map(a=>{const ps=(a.photo_ids||[]).map(id=>photos.find(x=>String(x.id)===String(id))).filter(Boolean),p=ps[0];const mine=a.actor===myName;const isNew=!mine&&(!s||a.created_at>s);const multi=ps.length>1;
    return `<li data-open="${p?esc(p.id):''}"><span class="av${mine?' me2':''}">${esc([...(a.actor||'?')][0])}</span>
    <span class="tx"><b>${esc(a.actor)}</b> ${actLine(a)}${isNew?'<i class="new"></i>':''}${multi?`<span class="strip">${ps.slice(0,5).map(q=>`<img data-op="${esc(String(q.id))}" data-tiny="${esc(String(q.id))}" src="${tinyC[q.id]||blank}" alt="${esc(md(q.date))}の写真">`).join('')}${ps.length>5?`<em>+${ps.length-5}</em>`:''}</span>`:p&&a.kind==='add'?`<small class="pd">${esc(md(p.date))}の写真</small>`:''}</span>
    ${p&&!multi?(a.kind==='reaction'?`<img class="th rxth" src="stickers/${esc(a.memo)}.webp" alt="">`:`<img class="th" data-tiny="${esc(String(p.id))}" src="${tinyC[p.id]||blank}" alt="">`):''}<button type="button" class="adel" data-del-act="${esc(String(a.id))}" aria-label="この通知を消す"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li>`}).join('')}</ul>`:'<div class="alist aempty"><img src="mascot.webp" alt="" style="height:92px;width:auto"><svg viewBox="0 0 24 24" width="28" height="28" style="display:none" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg><p>まだアクティビティはありません。<br><span class="aem2">写真の追加や書き込みが、ここに表示されます。</span></p></div>'}
  <div class="lsec"><b>設定</b><button class="duoLink" data-duo="home">ふたりの記録 ›</button></div>
  <div class="lmenu"><button type="button" data-a="weather"><i><img src="mascot-face.webp" width="30" alt=""></i><span class="t2"><b>天気と運行情報</b><small>アルバム左上のロゴからも開けます</small></span><span class="chev">›</span></button><button type="button" class="tgl" data-a="sound" aria-pressed="${soundOn()}"><i><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></i><span class="t2"><b>シャッター音</b><small>写真を追加したときに鳴らす</small></span><em class="sw2"></em></button>${canBadge?'<button type="button" data-a="badgeOn"><i><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="18" cy="6" r="3" fill="currentColor"/></svg></i><span class="t2"><b>アイコンに件数を表示</b><small>朝6時までに届いた分を、ホーム画面のアイコンに数字で出します</small></span><svg class="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>':''}<button type="button" data-a="trash"><i><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5"/></svg></i><span class="t2"><b>最近削除した項目</b><small>${trash.length?`${trash.length}枚・30日間は元に戻せます`:'削除した写真は30日間ここに残ります'}</small></span><svg class="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div>
  <button class="btn lclose" type="button" data-a="close">閉じる</button></div>`;
  if(acts.length&&!keep)localStorage.setItem('shishi-seen',acts[0].created_at);updBadge();fillTiny();
}
/* tiny previews for the activity list: drawn once from the album thumbnail, kept on the phone */
let tinyC={};try{localStorage.removeItem('shishi-tiny')}catch(e){}
let tinyBusy=false;
async function fillTiny(){
  if(tinyBusy)return;tinyBusy=true;
  try{for(const el of [...sheet.querySelectorAll('img[data-tiny]')]){const id=el.dataset.tiny;
    if(tinyC[id]){el.src=tinyC[id];continue}
    const p=photos.find(x=>String(x.id)===id);if(!p)continue;const url=thumbOf(p);if(!url||url===blank)continue;
    try{const im=new Image();im.crossOrigin='anonymous';im.src=url;await im.decode();
      const W=128,H=96,c=document.createElement('canvas');c.width=W;c.height=H;const k=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;
      c.getContext('2d').drawImage(im,(W-w)/2,(H-h)/2,w,h);tinyC[id]=c.toDataURL('image/jpeg',.62);
      for(const e of sheet.querySelectorAll(`img[data-tiny="${CSS.escape(id)}"]`))e.src=tinyC[id];
      await new Promise(r=>setTimeout(r,30))}catch(e){el.src=url}}
    const keep=new Set(photos.map(p=>String(p.id)));for(const k in tinyC)if(!keep.has(k))delete tinyC[k];
    
  }finally{tinyBusy=false}
}
/* first-time guide: a few cards explaining the album, shown once per phone and again from the bell */
const CAL_I='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/></svg>',BELL_I='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
const GUIDE=[
 {art:'<img src="mascot.webp" alt="" style="height:84px;width:auto">',t:'ししログへようこそ',d:'ふたりだけのチェキアルバムです。<br>見られるのは、合言葉を知るふたりだけ。<br>案内役は、ライオンの子の<b>しし丸</b>です。'},
 {art:'<span class="gbtn wide">＋ 写真を追加</span>',t:'写真を追加する',d:'画面下のボタンから、<br>iPhoneの写真を選びます。<br>そのまま載せるか、加工してから載せるかを選べます。'},
 {art:'<span class="gcard">タップ</span>',t:'見る・書き込む',d:'写真をタップすると大きく開きます。<br>書き込み・シール・保存はここから。<br>左右スワイプで、前後の写真へ移れます。'},
 {art:'<span class="gcard press">長押し</span>',t:'長押しで保存・削除',d:'長押しで、保存と削除ができます。<br>まとめて選ぶときは、右上の「選択」から。'},
 {art:`<span class="gbtn">${CAL_I}</span><span class="gbtn">${BELL_I}</span><span class="gbtn sm">↻</span><span class="gbtn sm">#タグ</span>`,t:'上のボタン',d:`<span class="gl">ロゴ　天気と運行情報をもう一度見る</span><span class="gl">${CAL_I} カレンダーで見る</span><span class="gl">${BELL_I} ふたりの更新（写真の追加・書き込み）</span><span class="gl">↻ うまく表示されないときに読み込み直す</span><span class="gl">#タグ・月 で写真を絞り込む</span>`},
 {art:'<img src="bg/bank/0.webp" alt="">',t:'ふたりの貯金箱',d:'部屋に金貨が現れたらタップ。<br>棚の左が自分の瓶、右が相手の瓶です。<br>しし丸も毎日19時に1〜5枚を自動で貯金。<br>「貯金箱」で合計を見られます。'},
 {art:'<img src="bg/garden/pose0.webp" alt="" style="height:90px;width:auto">',t:'しし丸の菜園',d:'<span class="garden-intro">部屋の左の鉢をタップすると、<br>今日までの成長を見返せます。<br>何が育つかは、収穫までひみつ。<br>詳しくは部屋の下の「使い方」へ。</span>'},
 {art:'<img src="post-shishi.png" alt="" style="height:88px;width:auto">',t:'おてがみ',d:'左下のしし丸から、カメラで今撮ったチェキを送り合えます。<br>届くと、しし丸が揺れて知らせます。<br>バッジとベルの数字でも分かります。<br>既読はなし。気が向いたときにどうぞ。'}];
function showGuide(i){
  i=Math.max(0,Math.min(GUIDE.length-1,i));const g=GUIDE[i],last=i===GUIDE.length-1;room(0);
  sheet.innerHTML=`<div class="act guide"><div class="gart">${g.art}${i?'<img class="gface" src="mascot-face.webp" alt="">':''}</div><h3>${g.t}</h3><p class="gd">${g.d}</p>
  <div class="gdots">${GUIDE.map((_,k)=>`<i${k===i?' class="on"':''}></i>`).join('')}</div>
  <div class="row">${i?`<button class="btn" type="button" data-gi="${i-1}">戻る</button>`:'<button class="btn" type="button" data-gi="skip">スキップ</button>'}<button class="btn pri" type="button" data-gi="${last?'done':i+1}">${last?'はじめる':'次へ'}</button></div></div>`;
  setLite(false);if(!dlg.open)dlg.showModal();
}
sheet.addEventListener('click',e=>{const b=e.target.closest('[data-gi],[data-guide]');if(!b)return;
  if(b.dataset.guide!==undefined){showGuide(0);return}
  const v=b.dataset.gi;if(v==='done'||v==='skip'){localStorage.setItem('shishi-guide','1');back();return}showGuide(+v)});
function askName(then){
  sheet.innerHTML=`<div class="act"><h3>あなたの名前</h3><p class="me" style="margin-top:6px">アクティビティに「○○が写真を追加しました」と表示する名前です。<br>この iPhone だけに保存されます。</p>
  ${(()=>{const ns=[...new Set([...acts.map(a=>a.actor),...letters.map(l=>l.sender)].filter(Boolean))].slice(0,4);return ns.length?`<div class="chips" style="justify-content:center;margin-top:10px">${ns.map(n=>`<button type="button" data-nm="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''})()}
  <input class="nameIn" id="nmIn" maxlength="12" value="${esc(myName)}" placeholder="例：しょう" autocomplete="nickname">
  <div class="row"><button class="btn pri" data-a="saveName">決定</button></div></div>`;
  askName.then=then;if(!dlg.open)dlg.showModal();
}
sheet.addEventListener('click',async e=>{const b=e.target.closest('[data-del-all]');if(!b)return;
  const del=acts.filter(a=>a.kind!=='reaction');
  if(!await ask(`通知${del.length}件をすべて消しますか？`,'ふたりの画面から消えます（写真や書き込みは消えません）。',[{k:'y',label:'すべて消す',cls:'pri danger'}]))return;b.disabled=true;
  try{const ids=del.map(a=>a.id);const {error}=await sb.from('activity').delete().in('id',ids);if(error)throw error;acts=acts.filter(a=>a.kind==='reaction');showActs(true);updBadge();toast('通知をすべて消しました',2200)}
  catch(err){console.error(err);b.disabled=false;toast('消せませんでした。もう一度お試しください',3000)}});
sheet.addEventListener('click',async e=>{const x=e.target.closest('[data-del-act]');if(!x)return;e.stopPropagation();const id=x.dataset.delAct,li=x.closest('li');
  try{const {error}=await sb.from('activity').delete().eq('id',id);if(error)throw error;acts=acts.filter(a=>String(a.id)!==id);li.remove();if(!acts.length)showActs(true);updBadge();loadRx()}
  catch(err){console.error(err);toast('消せませんでした。もう一度お試しください',3000)}},true);
sheet.addEventListener('click',e=>{const n=e.target.closest('[data-nm]');if(n){$('#nmIn').value=n.dataset.nm;sheet.querySelector('[data-a=saveName]').click()}});
sheet.addEventListener('click',e=>{const b=e.target.closest('[data-pick]');if(!b)return;dlg.close();setTagF(b.dataset.pick)});
sheet.addEventListener('click',async e=>{
  const op=e.target.closest('.act [data-op]');if(op){const q=photos.find(x=>String(x.id)===op.dataset.op);if(q){openPhoto(q.id);return}}
  const li=e.target.closest('.act li[data-open]');if(li&&li.dataset.open){const p=photos.find(x=>String(x.id)===li.dataset.open);if(p)openPhoto(p.id);return}
  const a=e.target.closest('[data-a]')?.dataset.a;
  if(a==='rename')askName(()=>showActs());
  else if(a==='saveName'){const v=$('#nmIn').value.trim().slice(0,12);if(!v){$('#nmIn').focus();return}myName=v;localStorage.setItem('shishi-name',v);const t=askName.then;askName.then=null;if(t)t();else if(!localStorage.getItem('shishi-guide'))showGuide(0);else dlg.close();updBadge()}
  else if(a==='weather'){dlg.close();showBriefing(true)}
  else if(a==='sound'){const on=!soundOn();try{localStorage.setItem('shishi-sound',on?'on':'off')}catch(err){}if(on){unlockAudio();shutter()}showActs(true)}
  else if(a==='trash')showTrash();
  else if(a==='badgeOn'){try{await Notification.requestPermission()}catch(err){}updBadge();showActs(true)}
});
$('#bellBtn').addEventListener('click',()=>{showActs();if(!dlg.open)dlg.showModal();loadActs()});
/* ---------- cheki letters: a print sent to the other one, delivered the same day ----------
   No read receipts, but a letter does notify: it adds a 'letter' activity row, so the bell count and the app badge show it. */
let letters=[],mailT=0;
const opened=()=>{try{return new Set(JSON.parse(localStorage.getItem('shishi-opened')||'[]'))}catch(e){return new Set()}};
const markOpened=id=>{const o=opened();o.add(String(id));try{localStorage.setItem('shishi-opened',JSON.stringify([...o].slice(-5000)))}catch(e){}};
const dayN=s=>Math.round(Date.parse(s+'T00:00:00')/864e5);
const SLOT_H={morning:6,night:20},SLOT_W={morning:'朝',night:'夜'};
const arriveAt=l=>{const d=new Date(l.deliver_on+'T00:00:00');d.setHours(SLOT_H[l.deliver_slot]||0);return +d};
const arrived=l=>Date.now()>=arriveAt(l);
const deliveryLabel=l=>arrived(l)?'お届け済み':'配達中';
const whenW=l=>`${dayN(l.deliver_on)===dayN(today())?'今日':md(l.deliver_on)}${SLOT_W[l.deliver_slot]?'の'+SLOT_W[l.deliver_slot]:''}`;
const forMe=l=>l.to_self?l.sender===myName:l.sender!==myName;
const fromName=l=>l.to_self?'あの日の自分':l.sender;
const md=s=>{const [y,m,d]=String(s).split('-');return `${+m}月${+d}日`};
async function loadLetters(){
  try{const {data,error}=await pages(()=>sb.from('letters').select('*',{count:'exact'}).order('created_at',{ascending:false}));if(error)throw error;letters=data||[];await ensureUrls(letters.flatMap(l=>[l.crop?.fimg,l.crop?.sticky?.img])).catch(()=>{})}catch(e){console.error(e);return}
  updMail();if(dlg.open&&sheet.querySelector('.lbox'))showBox(sheet.querySelector('.lbox').dataset.tab,true);
}
// Only honor legacy crop.seen on the receiving side so old letters stay open.
function waiting(){const o=opened();return letters.filter(l=>forMe(l)&&!l.hide_receiver&&arrived(l)&&!l.crop?.seen&&!o.has(String(l.id))).sort((a,b)=>a.deliver_on.localeCompare(b.deliver_on)||a.created_at.localeCompare(b.created_at))}
function updMail(){const w=myName?waiting():[];roomInbox(w);const bb=$('#boxBtn');bb.classList.toggle('has',w.length>0);$('#postN').hidden=!w.length;$('#postN').textContent=w.length;$('#postL').textContent=w.length?'届いてます':'おてがみ';bb.setAttribute('aria-label',w.length?`おてがみ（チェキが${w.length}枚届いています）`:'おてがみ')}
function startMail(){
  loadLetters();
  sb.channel('letters-live').on('postgres_changes',{event:'*',schema:'public',table:'letters'},()=>{clearTimeout(mailT);mailT=setTimeout(loadLetters,500)}).subscribe();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadLetters()});
  setInterval(()=>{if(document.visibilityState==='visible')updMail()},60e3);
}
const l0=el=>letters.find(x=>String(x.id)===el.dataset.cancel)||{};
/* remove a letter for good: the row, its letter-only photo and the handwritten message */
async function wipeLetter(gone){
  const {error}=await sb.from('letters').delete().eq('id',gone.id);if(error)throw error;
  letters=letters.filter(x=>String(x.id)!==String(gone.id));
  try{
  const refs=await relatedLetters(gone.photo_id);
  for(const path of new Set(inkPaths(gone)))if(path)await releaseInk(path);
  const lp=letterPhotos.find(p=>String(p.id)===String(gone.photo_id));
  if(lp&&!refs.length)await purgePhoto(lp);
  }catch{toast('画像の整理が完了しませんでした',3200)}
}
/* long-press a cheki in the box to take it out. Each side only clears its own list; the letter goes for good once both have, or when it was to yourself or never arrived */
/* in-app confirm that matches the rest of the app (instead of the plain system dialog). Resolves to the chosen key, or null */
function ask(title,body,btns){return new Promise(res=>{const d=document.getElementById('askd'),box=document.getElementById('askin');
  box.innerHTML=`<div class="askt">${esc(title)}</div>${body?`<div class="askb">${esc(body)}</div>`:''}<div class="askbtns">${btns.map(b=>`<button type="button" class="btn ${b.cls||''}" data-k="${b.k}">${esc(b.label)}</button>`).join('')}<button type="button" class="btn askno" data-k="">やめる</button></div>`;
  let done=false;const fin=k=>{if(done)return;done=true;d.close();res(k||null)};
  box.onclick=e=>{const b=e.target.closest('[data-k]');if(b)fin(b.dataset.k)};
  d.onclick=e=>{if(e.target===d)fin(null)};d.oncancel=e=>{e.preventDefault();fin(null)};
  d.showModal()})}
async function dropLetter(l,tab){
  const self=l.to_self,inTab=tab==='in',notYet=!inTab&&!arrived(l);
  let k;
  if(self)k=await ask('このチェキを消しますか？','もとに戻せません。おてがみで使っている写真はポストに残ります。',[{k:'all',label:'消す',cls:'pri danger'}]);
  else if(notYet)k=await ask('このチェキを取り消しますか？','まだ相手に届いていません。取り消したことも知らされません。',[{k:'all',label:'配送をキャンセル',cls:'pri danger'}]);
  else if(inTab)k=await ask('このチェキを消しますか？','送った相手には知らされません。',[{k:'all',label:'ふたりのおてがみから消す',cls:'pri danger'},{k:'me',label:'自分のおてがみからだけ消す'}]);
  else k=await ask('このチェキを消しますか？','相手には知らされません。',[{k:'all',label:'相手のおてがみからも消す',cls:'pri danger'},{k:'me',label:'「送った」からだけ消す'}]);
  if(!k)return;
  try{
    if(k==='all'||self||notYet||(inTab?l.hide_sender:l.hide_receiver))await wipeLetter(l);
    else{const patch=inTab?{hide_receiver:true}:{hide_sender:true};const {error}=await sb.from('letters').update(patch).eq('id',l.id);if(error)throw error;Object.assign(l,patch)}
    updMail();showBox(tab);toast(notYet?'取り消しました':k==='all'&&!self?'ふたりのおてがみから消しました':'消しました',2200);
  }catch(err){console.error(err);toast('消せませんでした。もう一度お試しください',3000)}
}
(()=>{let t=null,sx=0,sy=0,fired=false;
  const target=e=>{const b=e.target.closest('.lbox [data-open-l], .lbox .track li[data-lid]');return b};
  sheet.addEventListener('pointerdown',e=>{const b=target(e);if(!b)return;fired=false;sx=e.clientX;sy=e.clientY;clearTimeout(t);
    t=setTimeout(()=>{fired=true;b.classList.add('lp');navigator.vibrate?.(15);const id=b.dataset.openL||b.dataset.lid,l=letters.find(x=>String(x.id)===id),tab=sheet.querySelector('.lbox')?.dataset.tab||'in';
      setTimeout(()=>{b.classList.remove('lp');if(l)dropLetter(l,tab)},120)},550)});
  const stop=e=>{if(e.type==='pointermove'&&Math.hypot(e.clientX-sx,e.clientY-sy)<10)return;clearTimeout(t)};
  for(const ev of ['pointermove','pointerup','pointercancel'])sheet.addEventListener(ev,stop);
  sheet.addEventListener('click',e=>{if(fired&&target(e)){fired=false;e.stopImmediatePropagation();e.preventDefault()}},true);
  sheet.addEventListener('contextmenu',e=>{if(target(e))e.preventDefault()});
})();
const letterPhoto=l=>photos.find(p=>String(p.id)===String(l.photo_id))||letterPhotos.find(p=>String(p.id)===String(l.photo_id))||trash.find(p=>String(p.id)===String(l.photo_id));
function letterCard(l){let p=letterPhoto(l);if(p&&(l.crop||Array.isArray(l.stickers)))p={...p,...(l.crop?{crop:l.crop}:{}),...(Array.isArray(l.stickers)?{stickers:l.stickers}:{})};if(p&&l.crop&&typeof l.crop.fm==='string')p={...p,memo:l.crop.fm,ink:INK.includes(l.crop.fi)?l.crop.fi:'k',memoImg:l.crop.fimg||null};if(p&&l.crop&&l.crop.sticky)p={...p,sticky:l.crop.sticky};return p}
function letterCheki(l,big){const p=letterCard(l);return p?chekiHtml({...p,nowx:true,src:big?srcOf(p):thumbOf(p)||srcOf(p),bg:big?thumbOf(p):null,eager:true},'div'):chekiHtml({id:'gone',date:l.created_at.slice(0,10),memo:'',tilt:0},'div')}
let sendFiles=null,fImg=null;
/* one writing card for both faces: wSide says which face it writes on; the other face's draft waits in WS */
let wSide='front';const WS={front:{mode:'text',text:'',ink:'k',strokes:[]},back:{mode:'text',text:'',ink:'k',strokes:[]}};
const stash=()=>{WS[wSide]={mode:lMode,text:lText,ink:lInk,strokes:lStrokes}};
const unstash=()=>{const t=WS[wSide];lMode=t.mode;lText=t.text;lInk=t.ink;lStrokes=t.strokes};
const faceOf=k=>k===wSide?{mode:lMode,text:lText,ink:lInk,strokes:lStrokes}:WS[k];
// Request one still per tap. The OS owns the camera and never streams video to the page.
const mailShots=new WeakSet();
const fromCamera=files=>files?.length&&files.every(file=>mailShots.has(file));
async function currentShot(file,openedAt){
  if(!file.size||!/^image\/(jpeg|png|heic|heif|webp)$/i.test(file.type))return false;
  // capture is a hint. Reject stale files when the browser supplies usable timestamps.
  const earliest=openedAt-2000;
  if(file.lastModified&&file.lastModified<earliest)return false;
  try{
    const {parse}=await import('./vendor/photo-exif.js');
    const tags=await parse(file,{gps:false,reviveValues:false,translateValues:false});
    const stamp=tags?.DateTimeOriginal||tags?.CreateDate;
    const m=stamp?.match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d:\d\d)/);
    if(m&&m[1]!=='0000'){
      const time=Date.parse(m[1]+'-'+m[2]+'-'+m[3]+'T'+m[4]);
      if(time<earliest||time>Date.now()+2000)return false;
    }
  }catch{} // Some camera apps return JPEGs without EXIF.
  return true;
}
function openMailCamera(original=null){
  if($('#mailCam'))return;
  const input=document.createElement('input');
  input.type='file';input.accept='image/*';input.setAttribute('capture','environment');input.hidden=true;
  // Mobile Safari can honor the attribute without exposing an input.capture property.
  const mobile=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(!mobile){
    mailNotice('標準カメラが使えるスマートフォンから開いてください');return;
  }
  const cam=document.createElement('dialog');
  cam.id='mailCam';
  cam.setAttribute('aria-label','撮った写真の確認');
  cam.innerHTML=`<header><button data-cancel-camera aria-label="閉じる">×</button>
    <b>${original?'お返事のチェキ':'チェキを確認'}</b><span></span></header>
    <div class="camFrame"><img hidden alt="撮った写真"><p role="status"></p></div>
    <footer class="camReview" hidden><button class="again">撮り直す</button>
    ${original?'':'<button class="more">もう1枚</button>'}<button class="useShot">次へ</button></footer>
    <footer class="camError"><button class="retry">カメラを開く</button></footer>`;
  cam.append(input);document.body.append(cam);
  const el=s=>cam.querySelector(s),still=el('img'),status=el('p'),files=[];
  let preview,openedAt,replace=false;
  function close(){
    if(preview)URL.revokeObjectURL(preview);
    cam.close();cam.remove();
    window.removeEventListener('pagehide',close);
    dlg.removeEventListener('close',close);
  }
  function capture(retake=false){
    replace=retake;
    input.value='';openedAt=Date.now();
    if(!files.length)status.textContent='標準カメラで写真を撮ってね';
    input.click();
  }
  function review(message=''){
    status.textContent=message;
    still.hidden=!files.length;
    el('.camReview').hidden=!files.length;
    el('.camError').hidden=!!files.length;
    el('.useShot').textContent=files.length>1?files.length+'枚で次へ':'次へ';
  }
  input.oncancel=()=>{if(!files.length)close();else review()};
  input.onchange=async()=>{
    const file=input.files[0];
    if(!file){if(!files.length)close();return}
    el('.camReview').hidden=el('.camError').hidden=true;
    status.textContent='写真を準備中…';
    try{
      if(!await currentShot(file,openedAt)){
        review('今撮った写真を使ってね。もう一度撮影してください。');return;
      }
      // Reuse the resized JPEG for preview and upload. Keep location metadata off the letter.
      const images=preparePhoto(file).images;
      const [jpeg]=await images;
      if(!cam.open)return;
      const shot=new File([jpeg],'cheki.jpg',{type:'image/jpeg',lastModified:file.lastModified||Date.now()});
      preparations.set(shot,{images,headers:Promise.resolve([null,null])});
      mailShots.add(shot);
      if(replace)files.pop();
      files.push(shot);
      if(preview)URL.revokeObjectURL(preview);
      preview=URL.createObjectURL(shot);still.src=preview;
      review();
    }catch{review('写真を読み込めませんでした。もう一度撮影してください。')}
    finally{input.value=''}
  };
  el('.again').onclick=()=>capture(true);
  if(!original)el('.more').onclick=()=>capture();
  el('.retry').onclick=()=>capture();
  el('.useShot').onclick=()=>{
    close();clearUp();replyTo=original;upList=files;
    upUrls=files.slice(0,9).map(f=>URL.createObjectURL(f));showSend(files);
  };
  el('[data-cancel-camera]').onclick=close;
  cam.oncancel=e=>{e.preventDefault();close()};
  window.addEventListener('pagehide',close);
  dlg.addEventListener('close',close);
  cam.showModal();capture();
}
function showSend(files){
  if(!fromCamera(files))return;
  sendFiles=files;
  if(!myName){askName(()=>showSend(files));return}
  preparePhoto(files[0]);
  lMode='text';lText='';lInk='k';lStrokes=[];lSide='front';room(0);
  const one=files.length===1;
  fImg=null;wSide='front';
  WS.front={mode:'text',text:'',ink:'k',strokes:[]};WS.back={mode:'text',text:'',ink:'k',strokes:[]};
  unstash();
  const base={id:'new',date:ymd(new Date(files[0].lastModified)),memo:'',tilt:0,src:upUrls[0]};
  posDraft={x:50,y:50,z:1};stDraft=[];stSel=-1;
  const ic=(d)=>`<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const front=one?`<div class="lmedit" id="lmedit"><div class="stwrap">${chekiHtml({...base,nowx:true,crop:posDraft,stickers:[],eager:true},'div')}<div id="stLayer"></div>${replyTo?'<div class="sticky" id="stickyPrev" hidden></div>':''}</div></div>`
    :`<div class="upgrid sm n${Math.min(upUrls.length,3)}">${upUrls.map(u=>`<span><img src="${u}" alt=""></span>`).join('')}</div>`;
  sheet.innerHTML=`<div class="act send${replyTo?' reply':''}">
  <div class="shead"><h3>${replyTo?esc(fromName(replyTo))+' にお返事':'チェキを送る'}</h3><p>${replyTo?'付箋に書いて、チェキに貼って送ります':one?'おもてにひとこと、うらには手紙も書けます':`${sendFiles.length}枚のうらに同じメッセージを添えます`}</p></div>
  <div class="stage">
    ${one?'':`<div class="sides" id="lside"><button type="button" data-ls="front" aria-pressed="true">おもて</button><button type="button" data-ls="back" aria-pressed="false">うら</button></div>`}
    <div class="faces" data-side="front"><div class="ffront">${front}</div><div class="fback"><div class="rearcard" id="lprev"></div></div></div>
    ${one?`<div class="tools" id="ledit"><button type="button" data-le="pos" aria-pressed="false">${ic('<path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/>')}位置</button><button type="button" data-le="stk" aria-pressed="false">${ic('<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h9.5L21 14.5V5a2 2 0 0 0-2-2z"/><path d="M15 21v-4a2 2 0 0 1 2-2h4"/>')}シール</button></div>
    <div class="lpanel" id="lpPos" hidden><p class="sthint">写真を指で動かして、写したい部分を枠に収めます</p><label class="zoom">${ic('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>')}<input type="range" id="zIn" min="1" max="3" step="0.01" value="${posDraft.z}" aria-label="拡大">${ic('<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6M11 8v6"/>')}</label></div>
    <div class="lpanel" id="lpStk" hidden><div class="sttray">${STK.filter(x=>!x.hidden).map(x=>`<button type="button" data-add="${esc(x.id)}" aria-label="${esc(x.name||x.id)}"><img src="stickers/${esc(x.file)}" alt=""></button>`).join('')}</div>
      <div class="stctl" id="stCtl"><button type="button" class="btn" data-sk="small">小さく</button><button type="button" class="btn" data-sk="big">大きく</button><button type="button" class="btn" data-sk="rotL">↺</button><button type="button" class="btn" data-sk="rotR">↻</button><button type="button" class="btn del" data-sk="peel">はがす</button></div></div>`:''}
  </div>
  <section class="scard"><div class="st"><b>${replyTo?'付箋にお返事':one?'ひとこと':'うらのひとこと'}</b><small id="mailCount"></small>${one&&!replyTo?`<div class="wside" id="wside" role="group" aria-label="書く面"><button type="button" data-ws="front" aria-pressed="true">おもて</button><button type="button" data-ws="back" aria-pressed="false">うら</button></div>`:''}</div>
    <div class="wrow"><div class="seg" id="lmode"><button type="button" data-lm="text" aria-pressed="true">文字</button><button type="button" data-lm="pen" aria-pressed="false">手書き</button></div>
    <div class="sw inks" id="lInk" aria-label="ペンの色">${INK.map(i=>`<button type="button" data-li="${i}" style="color:${INK_FG[i]}" aria-label="${INK_NAME[i]}ペン" aria-pressed="${i==='k'}"><span class="pen"></span></button>`).join('')}</div></div>
    <div id="lwrite"></div></section>
  <div class="sfoot"><button class="btn" type="button" data-up="cancel">やめる</button><button class="btn pri" type="button" data-ma="lsend">${ic('<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>')}<span>${replyTo?"返事を送る":one?"チェキを送る":sendFiles.length+"枚を送る"}</span></button></div></div>`;
  if(!one){wSide='back';unstash()}
  lWriteUI();rearPrev();
  if(!dlg.open)dlg.showModal();
  if(one){drawStk();bindPos()}
}
let lSide='front';
function setWSide(v){if(v===wSide||!$('#wside'))return;stash();wSide=v;unstash();for(const b of sheet.querySelectorAll('#wside [data-ws]'))b.setAttribute('aria-pressed',b.dataset.ws===v);lWriteUI()}
function setSide(v){if(replyTo){lSide='front';const f0=sheet.querySelector('.send .faces');if(f0)f0.dataset.side='front';return}lSide=v;const f=sheet.querySelector('.send .faces');if(!f)return;setWSide(v);f.dataset.side=v;for(const b of sheet.querySelectorAll('#lside [data-ls]'))b.setAttribute('aria-pressed',b.dataset.ls===v);
  if(v==='back'){for(const b of sheet.querySelectorAll('#ledit [data-le]'))b.setAttribute('aria-pressed',false);const pp=$('#lpPos'),ps=$('#lpStk');if(pp)pp.hidden=true;if(ps)ps.hidden=true;$('#lmedit')?.classList.remove('pos');stSel=-1;drawStk()}
  const t=sheet.querySelector('#ledit');if(t)t.classList.toggle('off',v==='back')}
function frontPrev(){const g=sheet.querySelector('#lmedit .mg');if(!g)return;const F=faceOf('front'),col=INK_FG[F.ink]||INK_FG.k;
  if(F.mode==='pen'&&F.strokes.length){g.innerHTML='<canvas class="hand"></canvas>';const c=g.firstChild;c.style.width='100%';c.style.aspectRatio='1000/222';const r=c.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1),W=Math.max(1,Math.round(r.width*d)),H=Math.max(1,Math.round(r.height*d));c.width=W;c.height=H;drawInk(c,W,H,col,F.strokes);return}
  const t=document.createElement('div');t.innerHTML=mgHtml({id:'fm'+F.ink+F.text,memo:F.text,ink:F.ink,memoImg:F.text.trim()||F.strokes.length?null:fImg});g.replaceWith(t.firstChild)}
function stickyPrev(){const el=$('#stickyPrev');if(!el)return;const col=INK_FG[lInk]||INK_FG.k;
  if(lMode==='pen'){if(!lStrokes.length){el.hidden=true;el.innerHTML='';return}el.hidden=false;el.innerHTML='<canvas width="500" height="400"></canvas>';drawInk(el.firstChild,500,400,col,lStrokes);return}
  const t=lText.trim();el.hidden=!t;el.innerHTML=t?`<span class="sticky-t" style="font-size:${t.length>12?6.3:7.3}cqw;color:${col}">${esc(t)}</span>`:''}
function rearPrev(){if(replyTo){stickyPrev();return}frontPrev();const el=$('#lprev');if(!el)return;const B=faceOf('back'),lMode=B.mode,lText=B.text,lStrokes=B.strokes,lInk=B.ink;const col=INK_FG[lInk]||INK_FG.k;
  if(lMode==='pen'){if(!lStrokes.length){el.innerHTML='';return}
    el.innerHTML='<canvas class="lhand"></canvas>';const c=el.firstChild,r=c.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1),W=Math.max(1,Math.round(r.width*d)),H=Math.max(1,Math.round(r.height*d));c.width=W;c.height=H;drawInk(c,W,H,col,lStrokes);return}
  el.innerHTML=lText.trim()?msgLines(lText,'prev',col):'';stickyPrev()}
async function insLetter(row){
  const {trace,...payload}=row;
  row=payload;
  if(trace)row.crop={...row.crop,rearTrace:trace};
  let r=await sb.from('letters').insert(row);if(r.error&&!row.crop?.sticky&&!row.crop?.fm&&!row.crop?.fimg&&('crop' in row||'stickers' in row)&&/42703|PGRST204|crop|stickers/.test((r.error.code||'')+(r.error.message||''))){const {crop,stickers,...rest}=row;r=await sb.from('letters').insert(rest)}if(!r.error){queueRoom('send');try{await sb.from('activity').insert({actor:myName||'だれか',kind:'letter',photo_ids:[],memo:''});loadActs()}catch(e){}}return r}
/* the front margin of a sent cheki: kept with the letter (inside crop), never on the album photo */
const lExtra=()=>$('#lmedit')?{crop:{x:posDraft.x,y:posDraft.y,z:posDraft.z},stickers:stDraft.map(({s,x,y,w,r})=>({s,x,y,w,r}))}:{};
async function frontPay(F,fImg){
  if(F.mode==='pen'&&F.strokes.length){const c=document.createElement('canvas');c.width=1000;c.height=222;drawInk(c,1000,222,INK_FG[F.ink]||INK_FG.k,F.strokes);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));const up=await assets.upload(blob);return {fm:'',fi:F.ink,fimg:up.id,trace:packInk(F.strokes)}}
  const t=[...F.text.trim()].slice(0,MAXLEN).join('');return {fm:t,fi:F.ink,...(!t&&fImg&&F.mode==='text'?{fimg:fImg}:{})}}
/* the message on the back: same marker lettering as the album margin, or a finger-drawn image */
let lMode='text',lText='',lInk='k',lStrokes=[];
function wrapMsg(t,max=9){const out=[];for(const para of String(t).split('\n')){let line='',u=0;for(const ch of para){const w=/[ -~]/.test(ch)?.56:1;if(u+w>max&&line){out.push(line);line='';u=0}line+=ch;u+=w}out.push(line)}while(out.length&&!out[out.length-1].trim())out.pop();return out}
function msgLines(t,seed,col){const ls=wrapMsg(t);if(!ls.length)return '';const units=Math.max(...ls.map(l=>[...l].reduce((a,c)=>a+(/[ -~]/.test(c)?.56:1),0)),4);const fs=Math.min(118,800*.92/units);
  return `<div class="lm">${ls.map((l,i)=>l.trim()?marker(l,seed+'_'+i,800,fs*1.45,fs,.038,col):`<i style="height:${(fs*1.45/8).toFixed(1)}%"></i>`).join('')}</div>`}
function lWriteUI(){
  const w=$('#lwrite');if(!w)return;const col=INK_FG[lInk]||INK_FG.k;
  const sd=sheet.querySelector('.send');if(sd)sd.dataset.pen=lMode==='pen'?wSide:'';
  for(const b of sheet.querySelectorAll('#lmode [data-lm]'))b.setAttribute('aria-pressed',b.dataset.lm===lMode);
  for(const b of sheet.querySelectorAll('#lInk [data-li]'))b.setAttribute('aria-pressed',b.dataset.li===lInk);
  if(lMode==='text'){
    const fr=wSide==='front',limit=fr?MAXLEN:60;
    const count=()=>{$('#mailCount').textContent=lText.length+' / '+limit};
    count();w.innerHTML=`<textarea id="lmsg" maxlength="${limit}" aria-label="${replyTo?'返事':fr?'おもてのひとこと':'うらのひとこと'}" rows="2" placeholder="${replyTo?'私も、また行きたいな':fr?'今日の一枚にひとこと':'写真を見て思い出したことは？'}">${esc(lText)}</textarea>`;
    $('#lmsg').addEventListener('input',e=>{lText=e.target.value;count();rearPrev()});$('#lmsg').addEventListener('focus',()=>{if(lSide!==wSide)setSide(wSide)});rearPrev();return}
  $('#mailCount').textContent='';
  w.innerHTML=`<canvas class="pad lpad${wSide==='front'?' front':''}" id="lpad"></canvas><div class="row tight" style="margin-top:8px"><button class="btn" type="button" data-lp="undo">1画戻す</button><button class="btn" type="button" data-lp="wipe">全部消す</button></div>`;
  const pad=$('#lpad');let curS=null;
  const lp=()=>{const r=pad.getBoundingClientRect(),d=Math.min(3,devicePixelRatio||1),W=Math.round(r.width*d),H=Math.round(r.height*d);if(pad.width!==W)pad.width=W;if(pad.height!==H)pad.height=H;drawInk(pad,W,H,INK_FG[lInk]||INK_FG.k,lStrokes)};
  const pt=e=>{const r=pad.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);curS=[pt(e)];lStrokes.push(curS);lp()});
  pad.addEventListener('pointermove',e=>{if(!curS)return;for(const ce of (e.getCoalescedEvents?.()||[e]))curS.push(pt(ce));lp()});
  const end=()=>{if(curS)rearPrev();curS=null};pad.addEventListener('pointerup',end);pad.addEventListener('pointercancel',end);
  pad._paint=()=>{lp();rearPrev()};lp();rearPrev();
}
async function lMsgPayload({mode:lMode,text:lText,ink:lInk,strokes:lStrokes}){
  if(lMode==='pen'){if(!lStrokes.length)return {msg:'',ink:lInk};
    const c=document.createElement('canvas');c.width=1000;c.height=800;drawInk(c,1000,800,INK_FG[lInk]||INK_FG.k,lStrokes);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));const up=await assets.upload(blob);return {msg:'',ink:lInk,msg_img:up.id,trace:packInk(lStrokes)}}
  return {msg:lText.trim().slice(0,60),ink:lInk};
}
function rearMsg(l){const col=INK_FG[l.ink]||INK_FG.k;
  if(l.msg_img)return `<img class="lhand" src="${blobUrl(l.msg_img)}" data-mi="${esc(l.msg_img)}" alt="手書きのひとこと">`;
  return l.msg?msgLines(l.msg,'m'+l.id,col):''}
sheet.addEventListener('click',e=>{
  const ls=e.target.closest('#lside [data-ls]');if(ls){setSide(ls.dataset.ls);return}
  if(e.target.closest('.send .fback')){setSide('front');return}
  const le=e.target.closest('#ledit [data-le]');if(le){if(lSide!=='front')setSide('front');const on=le.getAttribute('aria-pressed')!=='true',k=le.dataset.le;
    for(const b of sheet.querySelectorAll('#ledit [data-le]'))b.setAttribute('aria-pressed',on&&b===le);
    $('#lpPos').hidden=!(on&&k==='pos');$('#lpStk').hidden=!(on&&k==='stk');$('#lmedit').classList.toggle('pos',on&&k==='pos');if(!(on&&k==='stk')){stSel=-1;drawStk()}return}
  const ws=e.target.closest('#wside [data-ws]');if(ws){setSide(ws.dataset.ws);return}
  const m=e.target.closest('#lmode [data-lm]');if(m){if(lMode!==m.dataset.lm){lMode=m.dataset.lm;lWriteUI()}return}
  const k=e.target.closest('#lInk [data-li]');if(k){lInk=k.dataset.li;for(const b of sheet.querySelectorAll('#lInk [data-li]'))b.setAttribute('aria-pressed',b===k);lMode==='pen'?$('#lpad')?._paint():lWriteUI();return}
  const p=e.target.closest('[data-lp]');if(p){if(p.dataset.lp==='undo')lStrokes.pop();else lStrokes=[];$('#lpad')?._paint();return}
});
// Only keep a 3D layer while the print is moving (Safari texture budget).
function flipTo(){
  const card=$('#flip');if(!card)return;
  card.querySelector('.mailSleeve')?.remove();
  const toBack=card.classList.toggle('back');
  const print=card.querySelector('.in');
  if(!motionOK()||!print.animate){card.turn?.cancel();card.turn=null;card.classList.remove('turning');return}
  if(card.turn){card.turn.reverse();return}
  card.classList.add('turning');
  const pose=(angle,lift,depth)=>'perspective(1900px) translateY('+lift+'px) translateZ('+depth+'px) rotateY('+angle+'deg)';
  const turn=card.turn=print.animate([
    {transform:pose(0,0,0)},
    {transform:pose(-90,-5,24)},
    {transform:pose(-180,0,0)}
  ],{duration:570,easing:'cubic-bezier(.38,.04,.24,1)',direction:toBack?'normal':'reverse',fill:'both'});
  turn.onfinish=turn.oncancel=()=>{
    if(card.turn!==turn)return;
    card.turn=null;
    card.classList.remove('turning');
    turn.cancel();
  };
}
// Use a screen-sized copy to limit Safari memory use.
const dispCache=new Map();
function shrinkFor(img){if(!img||!img.src||img.dataset.small)return;const src=img.src;img.dataset.small='1';
  if(dispCache.has(src)){img.src=dispCache.get(src);return}
  const o=new Image();o.crossOrigin='anonymous';o.decoding='async';
  o.onload=()=>{try{const M=1400,k=Math.min(1,M/Math.max(o.naturalWidth,o.naturalHeight));if(k>=1)return;
    const c=document.createElement('canvas');c.width=Math.round(o.naturalWidth*k);c.height=Math.round(o.naturalHeight*k);
    c.getContext('2d').drawImage(o,0,0,c.width,c.height);o.src='';
    c.toBlob(b=>{c.width=c.height=0;if(!b)return;const u=URL.createObjectURL(b);dispCache.set(src,u);if(img.isConnected&&img.src===src)img.src=u},'image/jpeg',.9)}catch(e){}};
  o.src=src}
function showLetter(l){
  const fresh=forMe(l)&&!l.crop?.seen&&!opened().has(String(l.id));
  if(fresh){markOpened(l.id);updMail()}
  const p=letterPhoto(l);rxOpen=false;rxTarget=String(l.photo_id);room(150);
  const mine=l.sender===myName&&!l.to_self,canReply=!mine&&!l.to_self&&p;
  const hasBack=l.msg||l.msg_img;
  sheet.innerHTML=`<header class="mailHead readHead"><button class="mailCircle" data-ma="keep" aria-label="戻る">${mailIcon('M15 5l-7 7 7 7')}</button>
    <div><h3>${mine?(l.crop?.thread?'送った返事':'送ったチェキ'):esc(fromName(l))+' から'}</h3><time>${esc(mailDate(l))}${mine?' ・ '+(deliveryLabel(l)):''}</time></div></header>
  <div class="flip" id="flip"><div class="in"><div class="face">${letterCheki(l,true)}</div><div class="face rear">${rearMsg(l)}</div></div></div>
  <button class="mailTurn" type="button" data-ma="flip">${mailIcon('M3 8l4-4M3 8l4 4M3 8h12a6 6 0 0 1 0 12h-4',17)}<span>${hasBack?'うらのひとことを読む':'うらを見る'}</span><span>おもてに戻す</span></button>
  ${p?`<div class="rxbar" id="rxbar">${rxBarHtml(true)}</div>`:''}
  <div class="mailActions">
  ${conversation(l).length>1?'<button class="btn" data-ma="thread">やりとり</button>':''}
  ${canReply?`<button type="button" class="btn pri" data-ma="reply" data-rl="${esc(String(l.id))}">${mailIcon('M10 15l-6-6 6-6M4 9h10a6 6 0 0 1 6 6v5')}返事を書く</button>`:'<button class="btn" data-ma="keep">閉じる</button>'}</div>`;
  setLite(false);if(!dlg.open)dlg.showModal();
  letterTools(l,fresh);
  shrinkFor(sheet.querySelector('#flip .face:not(.rear) .ph img'));
  const simg=l.crop&&l.crop.sticky&&l.crop.sticky.img;const need=[l.msg_img,simg,l.crop?.fimg].filter(Boolean);
  if(need.length)ensureUrls(need).then(()=>{if($('#flip')?.dataset.id!==String(l.id))return;const front=$('#flip .mg img');if(front&&l.crop?.fimg)front.src=blobUrl(l.crop.fimg);const im=sheet.querySelector('img.lhand');if(im&&l.msg_img)im.src=blobUrl(l.msg_img);const si=sheet.querySelector('.sticky img');if(si&&simg)si.src=blobUrl(simg)}).catch(()=>{});
}
const mailIcon=(d,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const plane=mailIcon('M22 2 11 13M22 2l-7 20-4-9-9-4z');
const mailDate=l=>{
  const d=new Date(l.created_at);
  if(!l.created_at||isNaN(+d))return md(l.deliver_on);
  const date=ymd(d),time=d.toTimeString().slice(0,5);
  return (date===today()?'今日':(date.slice(0,4)===today().slice(0,4)?'':date.slice(0,4)+'年')+md(date))+'  '+time;
};
const postalSeal='<span class="seal" aria-hidden="true"><svg style="width:49%;height:auto" viewBox="0 0 24 24" fill="currentColor"><path d="M2 3h20v3.5H2zm0 6.5h20V13h-8.2v9h-3.6v-9H2z"/></svg></span>';
const postage=`<span class="postage" aria-hidden="true"><img src="stamp.png" alt=""><svg viewBox="0 0 110 60" fill="none" stroke="currentColor" stroke-width="1.4">
  <circle cx="76" cy="30" r="26"/><circle cx="76" cy="30" r="22" stroke-dasharray="2 2"/>
  <path d="M1 25q13 -8 26 0t26 0m-52 7q13 -8 26 0t26 0m-52 7q13 -8 26 0t26 0M67 23h18m-18 6h18m-9 0v10" stroke-width="2"/></svg></span>`;
function mailItem(l,i,inbox,unread){
  const c=l.crop||{},reply=!!c.thread;
  const sender=inbox?(l.to_self?'自分へ':fromName(l)+' から'):(reply?'送った返事':'送ったチェキ');
  const state=unread?'未開封':inbox?(reply?'お返事':''):deliveryLabel(l);
  const message=c.sticky?.t||(c.sticky?.img?'手書きのお返事':l.msg||(l.msg_img?'手書きのメッセージ':c.fm||(c.fimg?'手書きのひとこと':'')));
  const hero=i===0;
  const photo=unread?postalSeal:`<span class="mailPrint">${letterCheki(l)}</span>`;
  return `<button type="button" class="mailItem ${hero?'featured':''} ${unread?'sealed':''}" data-open-l="${esc(String(l.id))}">
    ${hero?postage:''}${photo}
    <span class="mailCopy"><span class="mailFrom"><b>${esc(sender)}</b>${state?`<small class="mailStatus">${state}</small>`:''}</span>
    ${unread?'':`<span class="excerpt">${esc(message||((hero||inbox)?'写真のおてがみ':'チェキ'))}</span>`}
    <time>${esc(mailDate(l))}</time>
    ${hero?`<span class="openMail">${unread?'封を開ける':'チェキを見る'}${mailIcon('M9 5l7 7-7 7',14)}</span>`:''}</span>
    ${hero?'':mailIcon('M9 5l7 7-7 7',16)}</button>`;
}
function showBox(tab='in',keep){
  room(0);
  const y=keep?sheet.querySelector('.boxsc')?.scrollTop:0;
  const unread=new Set(waiting().map(l=>l.id)),inbox=tab==='in';
  const newest=(a,b)=>String(b.created_at||b.deliver_on).localeCompare(String(a.created_at||a.deliver_on));
  const mine=letters.filter(l=>l.sender===myName&&!l.hide_sender&&!l.to_self).sort(newest);
  const got=letters.filter(l=>forMe(l)&&!l.hide_receiver&&arrived(l)).sort((a,b)=>Number(unread.has(b.id))-Number(unread.has(a.id))||newest(a,b));
  const list=inbox?got:mine;
  const body=list.length?list.map((l,i)=>mailItem(l,i,inbox,inbox&&unread.has(l.id))).join(''):
    `<div class="mailEmpty"><img src="stickers/${inbox?'pm-letter':'pm-write'}.webp" alt="">
    <b>${inbox?'おてがみを待っています':'最初の一枚を送ってみよう'}</b>
    <p>${inbox?'チェキが届いたら、しし丸がお知らせします':'何気ない日常も、ふたりだけのチェキに。'}</p></div>`;
  sheet.innerHTML=`<div class="act lbox" data-tab="${tab}">
  <header class="mailHead"><img src="stickers/pm-letter.webp" alt=""><h3>おてがみ</h3>
    <button class="mailCircle" data-a="close" aria-label="閉じる">${mailIcon('M6 6l12 12M18 6L6 18')}</button></header>
  <div class="mailTabs tabs"><button type="button" data-tab="in" aria-pressed="${inbox}">${mailIcon('M3 5h18v14H3zM3 6l9 7 9-7')}もらった<em>${got.length}</em>${unread.size?`<span class="mailNew">未開封 ${unread.size}</span>`:''}</button>
    <button type="button" data-tab="out" aria-pressed="${!inbox}">${plane}送った<em>${mine.length}</em></button></div>
  <div class="boxsc mailList ${list.length===1?'solo':''}">${body}</div>
  ${list.length?'<p class="mailHint">既読はつきません　・　長押しで削除</p>':''}
  <button type="button" class="composeMail" data-ma="camera">${mailIcon('M3 6h4l2-3h6l2 3h4v15H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0')}撮って送る</button>
  <p class="mailPrivacy">その場で撮影します。アルバムには載りません</p></div>`;
  setLite(true);if(!dlg.open)dlg.showModal();
  if(y)sheet.querySelector('.boxsc').scrollTop=y;
}
dlg.addEventListener('close',()=>{dlg.querySelector('.mailNotice')?.remove();sendFiles=null;replyTo=null;clearUp()});
sheet.addEventListener('click',e=>{const u=e.target.closest('[data-up]');if(!u)return;const k=u.dataset.up;
  if(k==='cancel'){sendFiles=null;replyTo=null;clearUp();back()}
  else if(k==='dmode'){const on=u.getAttribute('aria-pressed')!=='true';u.setAttribute('aria-pressed',on);u.textContent=on?'日付を指定する':'写真の日付のまま';$('#upDate').hidden=!on;if(on)$('#upDate').focus()}
  else if(k==='yes'||k==='no'){const y=k==='yes';$('#up1').hidden=y;$('#up2').hidden=!y;$('#upQ').textContent=y?'加工しますか？':'この写真をアルバムに載せますか？'}
  else if(k==='album'||k==='albumnote'||k==='albumedit'){const d=$('#upDate'),date=d&&!d.hidden&&/^\d{4}-\d\d-\d\d$/.test(d.value)?d.value:'';const list=upList.map((file,i)=>newPrint(file,date,upUrls[i]));
    upList=[];upUrls=[];
    if(k==='albumedit'){drafts=list;nextDraft()}
    else{dlg.close();postBatch(list)}}
  });
$('#boxBtn').addEventListener('click',()=>{if(!myName){askName(()=>showBox('in'));return}showBox('in')});
sheet.addEventListener('click',async e=>{
  const tb=e.target.closest('.tabs [data-tab]');if(tb){showBox(tb.dataset.tab);return}
  const ol=e.target.closest('[data-open-l]');if(ol){const l=letters.find(x=>String(x.id)===ol.dataset.openL);if(l)showLetter(l);return}
  const cc=e.target.closest('[data-cancel]');if(cc){if(!await ask('この配送をキャンセルしますか？',l0(cc).to_self?'':'相手には届かず、キャンセルしたことも知らされません。',[{k:'y',label:'配送をキャンセル',cls:'pri danger'}]))return;try{await wipeLetter(l0(cc));showBox('out');toast('配送をキャンセルしました',2500)}catch(err){console.error(err);toast('キャンセルできませんでした。もう一度お試しください',3000)}return}
  if(e.target.closest('#flip')){flipTo();return}
  const a=e.target.closest('[data-ma]')?.dataset.ma;if(!a)return;
  if(a==='camera')openMailCamera();
  else if(a==='reply'){const l=letters.find(x=>String(x.id)===e.target.closest('[data-rl]').dataset.rl);const p=l&&letterPhoto(l);if(!p){toast('写真が見つかりませんでした',2500);return}
    openMailCamera(l)}
  else if(a==='box')showBox('in');
  else if(a==='thread'){
    const letter=letters.find(l=>String(l.id)===$('#flip')?.dataset.id);
    if(letter)showExtras(letter,'history');
  }
  else if(a==='flip')flipTo();
  else if(a==='keep'){back();const n=waiting();if(n.length)setTimeout(()=>toast(`ほかにも${n.length}枚届いています`,2500),300)}
  else if(a==='lsend')await dispatchMail(e.target.closest('[data-ma]'));
});
// A send owns its photos and both sides even if the sheet closes while uploading.
let posting=0;
function mailNotice(text,success=false){
  if(!dlg.open){toast(text,3000);return}
  dlg.querySelector('.mailNotice')?.remove();
  const el=document.createElement('div');
  el.className='mailNotice';el.setAttribute('role','status');el.textContent=text;
  if(success){
    const img=new Image();img.alt='';img.src='stickers/pm-bike.webp';el.prepend(img);
    pulse();
  }
  dlg.append(el);setTimeout(()=>el.remove(),success?2100:3600);
}
async function dispatchMail(button){
  const files=sendFiles,original=replyTo,on=today(),n=files?.length||1;
  if(!fromCamera(files))return;
  if(original&&!(lMode==='pen'?lStrokes.length:lText.trim())){
    mailNotice('付箋にお返事を書いてください');$('#lmsg')?.focus();return;
  }
  const question=original?'返事を送りますか？':n>1?`${n}枚のチェキを送りますか？`:'このチェキを送りますか？';
  if(!await ask(question,'アルバムには載らず、相手のポストに届きます。',[{k:'y',label:'送る',cls:'pri postConfirm'}]))return;
  if(!button.isConnected||!dlg.open||button.disabled)return;
  const form=button.closest('.send'),label=button.querySelector('span'),previous=label.textContent;
  const active=()=>button.isConnected&&dlg.open;
  const sender=myName,extra=lExtra(),multi=n>1;
  const back=faceOf(original?'front':'back');
  form.inert=true;button.disabled=true;posting++;
  let ok=0;
  const failed=[];
  try{
    label.textContent='送信中…';
    const [pl,fx]=await Promise.all([lMsgPayload(back),original||multi?{}:frontPay(faceOf('front'),fImg)]);
    const sticky={t:pl.msg||'',ink:pl.ink||'k',...(pl.msg_img?{img:pl.msg_img,trace:pl.trace}:{})};
    for(const file of files){
      label.textContent=multi?`送信中　${ok+failed.length+1} / ${n}`:'送信中…';
      try{
        const [blob,small]=await preparePhoto(file).images;
        const id=await uploadOne(blob,small,{date:ymd(new Date(file.lastModified)),memo:'',ink:'k',tags:[],tilt:0,at:Date.now(),letterOnly:true});
        const row={sender,photo_id:String(id),deliver_on:on};
        if(!original)Object.assign(row,pl);
        if(!multi){
          row.crop={...extra.crop,...fx,...(original?{thread:threadId(original),sticky}:{})};
          row.stickers=extra.stickers;
        }
        const {error}=await insLetter(row);if(error)throw error;
        ok++;
      }catch(err){console.error(err);failed.push(file)}
    }
    if(!ok)throw Error('mail not delivered');
    if(active()){
      if(failed.length){
        clearUp();upList=failed;upUrls=failed.slice(0,9).map(f=>URL.createObjectURL(f));
        showSend(failed);WS.back=back;wSide='back';unstash();setSide('back');lWriteUI();
      }else{
        sendFiles=null;clearUp();afterSend();
      }
    }
    if(files)shutter();
    mailNotice(failed.length?`${ok}枚送信しました。残り${failed.length}枚は送れませんでした`:original?'お返事を送りました':`チェキを${ok}枚送りました`,!failed.length);
    void loadLetters();
  }catch(err){
    console.error(err);mailNotice('送れませんでした。通信を確認してもう一度お試しください');
  }finally{
    posting--;form.inert=false;button.disabled=false;label.textContent=previous;
  }
}
/* ---------- sticker editor ---------- */
let stDraft=[],stSel=-1;
function showStk(){
  stDraft=(cur.stickers||[]).map(x=>({...x}));stSel=-1;room(318);
  sheet.innerHTML=`<div class="stedit"><div class="stwrap">${chekiHtml({...cur,stickers:[],src:srcOf(cur),bg:thumbOf(cur),eager:true},'div')}<div id="stLayer"></div></div>
  <div class="stctl" id="stCtl"><button type="button" class="btn" data-sk="small">小さく</button><button type="button" class="btn" data-sk="big">大きく</button><button type="button" class="btn" data-sk="rotL">↺</button><button type="button" class="btn" data-sk="rotR">↻</button><button type="button" class="btn del" data-sk="peel">はがす</button></div>
  <div class="sttray">${STK.length?STK.filter(x=>!x.hidden).map(x=>`<button type="button" data-add="${esc(x.id)}" aria-label="${esc(x.name||x.id)}"><img src="stickers/${esc(x.file)}" alt=""></button>`).join(''):'<p class="lempty">シールがまだ登録されていません</p>'}</div>
  <p class="sthint">シールを選ぶと真ん中に貼られます。指で動かせます（1枚に12枚まで）。</p>
  <div class="row tight"><button class="btn pri" type="button" data-sk="save">保存</button><button class="btn" type="button" data-a="view">やめる</button></div></div>`;
  drawStk();
}
function drawStk(){
  const L=$('#stLayer');if(!L)return;
  L.innerHTML=stDraft.map((x,i)=>{const f=stkFile(x.s);return f?`<span class="stk ed${i===stSel?' on':''}" data-i="${i}" style="left:${x.x}%;top:${x.y}%;width:${x.w}%;rotate:${x.r}deg"><img src="${esc(f)}" alt="" draggable="false"></span>`:''}).join('');
  $('#stCtl').classList.toggle('show',stSel>=0);
}
let stDrag=null;
sheet.addEventListener('pointerdown',e=>{const t=e.target.closest('#stLayer .stk');if(!t)return;e.preventDefault();stSel=+t.dataset.i;const r=$('#stLayer').getBoundingClientRect(),x=stDraft[stSel];
  stDrag={id:e.pointerId,r,dx:e.clientX-(r.left+x.x/100*r.width),dy:e.clientY-(r.top+x.y/100*r.height),el:t};t.setPointerCapture(e.pointerId);for(const n of $('#stLayer').children)n.classList.toggle('on',n===t);$('#stCtl').classList.add('show')});
sheet.addEventListener('pointermove',e=>{if(!stDrag||e.pointerId!==stDrag.id)return;const {r}=stDrag,x=stDraft[stSel];
  x.x=Math.round(Math.max(0,Math.min(100,(e.clientX-stDrag.dx-r.left)/r.width*100))*10)/10;x.y=Math.round(Math.max(0,Math.min(100,(e.clientY-stDrag.dy-r.top)/r.height*100))*10)/10;
  stDrag.el.style.left=x.x+'%';stDrag.el.style.top=x.y+'%'});
const stUp=e=>{if(stDrag&&e.pointerId===stDrag.id)stDrag=null};sheet.addEventListener('pointerup',stUp);sheet.addEventListener('pointercancel',stUp);
sheet.addEventListener('click',async e=>{
  const ad=e.target.closest('[data-add]');
  if(ad){if(stDraft.length>=12){toast('1枚に貼れるのは12枚までです',2500);return}pulse();stDraft.push({s:ad.dataset.add,x:50,y:45,w:26,r:Math.round(Math.random()*24-12)});stSel=stDraft.length-1;drawStk();return}
  if(e.target.closest('#stLayer')&&!e.target.closest('.stk')){stSel=-1;drawStk();return}
  const k=e.target.closest('[data-sk]')?.dataset.sk;if(!k)return;const x=stDraft[stSel];
  if(k==='open')showStk();
  else if(k==='small'&&x){x.w=Math.max(8,x.w-4);drawStk()}
  else if(k==='big'&&x){x.w=Math.min(70,x.w+4);drawStk()}
  else if(k==='rotL'&&x){x.r=(x.r||0)-12;drawStk()}
  else if(k==='rotR'&&x){x.r=(x.r||0)+12;drawStk()}
  else if(k==='peel'&&x){stDraft.splice(stSel,1);stSel=-1;drawStk()}
  else if(k==='save'){await save({stickers:stDraft.map(({s,x,y,w,r})=>({s,x,y,w,r}))},stDraft.length?'シールを貼りました':'シールをはがしました')}
});
// Broadcast only an invalidation. Read the selection and ownership from authenticated storage.
let activityChannel;
function notifyRoomChange(){
  activityChannel?.send?.({type:'broadcast',event:'room-changed',payload:{}}).catch(()=>{});
}
function startActs(){
  $('#bellBtn').hidden=false;$('#boxBtn').hidden=false;loadActs();startMail();try{roomStart()}catch(e){}
  activityChannel=sb.channel('activity-live');
  activityChannel.on('broadcast',{event:'room-changed'},()=>life?.refreshRoom())
    .on('postgres_changes',{event:'*',schema:'public',table:'activity'},()=>{clearTimeout(actT);actT=setTimeout(loadActs,400)}).subscribe();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')loadActs()});
  setInterval(()=>{if(document.visibilityState==='visible')loadActs()},60e3);
  if(!myName)afterLaunch(()=>{if(!dlg.open)askName(null)},900);
  else if(!localStorage.getItem('shishi-guide'))afterLaunch(()=>{if(!dlg.open)showGuide(0)},1200);
}

let started=false;
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&started)setTimeout(async()=>{const {data}=await sb.auth.getSession();if(data&&data.session)return;const r=await autoLogin();if(r!==true&&r!=='net')location.reload()},0)});
(async()=>{
  await idbReady;
  for(let i=0;;i++){
    let ses=null,err=null;try{const {data,error}=await sb.auth.getSession();ses=data&&data.session;err=error}catch(e){err=e}
    if(ses){keepStore();return start()}
    const r=await autoLogin();if(r===true)return start();
    if(r!=='net'&&!isNet(err)&&navigator.onLine!==false){fadeLogo();$('#login').hidden=false;$('#status').textContent='';return}
    $('#status').textContent='電波を待っています…';
    await new Promise(res=>{const t=setTimeout(res,Math.min(15e3,3e3*(i+1)));addEventListener('online',()=>{clearTimeout(t);res()},{once:true})});
  }
})();
async function start(){
  if(started)return;started=true;
  showBriefing();
  db=sbDb;assets=sbAssets;downloads=sbDownloads;
  try{const {data}=await sb.auth.getUser();me=data&&data.user?data.user.id:null;profile=data?.user?.user_metadata||{};anniversary()}catch(e){}
  $('#fab').hidden=false;$('#selBtn').hidden=false;$('#calBtn').hidden=false;$('#calBtn').setAttribute('aria-pressed',viewMode==='cal');startActs();afterLaunch(()=>{try{if(!localStorage.getItem('shishi-lnote2')&&!dlg.open){localStorage.setItem('shishi-lnote2','1');showLetterNotice()}}catch(e){}},1200);loadQueue().then(n=>{if(n)setTimeout(flushQueue,2500)});
  const timer=setTimeout(()=>{$('#status').textContent=photos.length?'最新の状態を確認できていません。少し待つと更新されます。':'まだアルバムに接続できていません…'},10000);
  db.collection('photos').onSnapshot(snap=>{
    const allP=snap.docs.map(s=>{const v=s.data()||{};return{letterOnly:v.letterOnly===true,wall:v.wall===true,stickers:Array.isArray(v.stickers)?v.stickers.filter(x=>x&&typeof x.s==='string').slice(0,12):[],id:s.id,asset:v.asset,url:v.url,date:typeof v.date==='string'?v.date:'',memo:typeof v.memo==='string'?v.memo:(v.note&&typeof v.note.t==='string'?v.note.t:''),ink:typeof v.ink==='string'?v.ink:(v.note&&v.note.i)||'k',memoImg:typeof v.memoImg==='string'&&v.memoImg?v.memoImg:null,thumb:typeof v.thumb==='string'&&v.thumb?v.thumb:null,crop:v.crop&&typeof v.crop==='object'?v.crop:null,tags:Array.isArray(v.tags)?v.tags.filter(t=>typeof t==='string'&&t).map(cleanTag).filter(Boolean):[],tilt:v.tilt,ord:Number.isFinite(v.ord)?v.ord:undefined,at:+v.at||0,geo:validGeo(v.geo),deleted:typeof v.deleted==='string'&&v.deleted?v.deleted:null}});
    photos=allP.filter(p=>!p.letterOnly&&!p.deleted);letterPhotos=allP.filter(p=>p.letterOnly);trash=allP.filter(p=>!p.letterOnly&&p.deleted).sort((a,b)=>b.deleted.localeCompare(a.deleted));
    if(!snap.metadata.fromCache){if(!loaded)setTimeout(sweepDrafts,1500);clearTimeout(timer);loaded=true;$('#status').textContent=''}
    settlePending();
    const box=dlg.open&&sheet.querySelector('.lbox');
    if(box&&box.querySelector('.mailPrint .noimg'))showBox(box.dataset.tab,true);
    if(cur&&!isDraft(cur)&&dlg.open&&NAV.cur&&VIEWK.has(NAV.cur.k)){const n=photos.find(p=>p.id===cur.id);if(!n)dlg.close();else cur=n}
    roomWall();
    if(dlg.open&&$('#mapBody'))updateMap();
    render();if(selMode)selUI();if(sheet.querySelector('.trash'))showTrash();if(!snap.metadata.fromCache){autoPurge();backfill();cacheThumbs();importOld();loadWx()}
  },err=>{clearTimeout(timer);loaded=true;$('#status').innerHTML='アルバムを読み込めませんでした。電波の良い所で <button type="button" class="relink" data-reload>読み込み直す</button>';render()});
}

/* ---------- screen history: 閉じる / やめる always go back to the screen (and scroll spot) you came from ---------- */
const NAV={cur:null,stack:[],raw:false};
const VIEWK=new Set(['showView','showNote','showPos','showDate','showStk','showOrder','showAsk','showMenu']);
const NAVT=new Set(['askName']);
const navY=()=>({y:dlg.scrollTop,sy:sheet.scrollTop,iy:(sheet.querySelector('.boxsc')||{}).scrollTop||0});
function navEnter(k,args){
  if(NAV.raw)return;args=args.map(x=>typeof FileList!=='undefined'&&x instanceof FileList?[...x]:x);
  if(!dlg.open||!NAV.cur){NAV.stack=[];NAV.cur={k,args};return}
  if(NAV.cur.k===k){NAV.cur.args=args;return}
  const i=NAV.stack.findIndex(x=>x.k===k);
  if(i>=0){NAV.stack.length=i;NAV.cur={k,args};return}
  if(!NAVT.has(NAV.cur.k))NAV.stack.push({...NAV.cur,...navY(),c:cur});
  NAV.cur={k,args};
}
const NAVO={};
function navWrap(k,f){NAVO[k]=f;return function(...a){navEnter(k,a);return f.apply(this,a)}}
function back(){
  if(sheet.querySelector('.share')&&NAV.cur&&dlg.open){NAV.raw=true;try{NAVO[NAV.cur.k](...NAV.cur.args)}finally{NAV.raw=false}return}
  const p=NAV.stack.pop();
  if(!p){dlg.close();return}
  NAV.cur={k:p.k,args:p.args};cur=p.c;NAV.raw=true;
  try{NAVO[p.k](...p.args)}finally{NAV.raw=false}
  requestAnimationFrame(()=>{dlg.scrollTop=p.y;sheet.scrollTop=p.sy;const b=sheet.querySelector('.boxsc');if(b)b.scrollTop=p.iy});
}
/* after sending: back to the photo it was sent from, otherwise to the 送った side of the post */
function afterSend(){
  replyTo=null;const i=NAV.stack.findIndex(x=>x.k==='showView');
  if(i>=0){NAV.stack.length=i+1;back();return}
  NAV.cur=null;NAV.stack=[];showBox('out');
}
dlg.addEventListener('close',()=>{NAV.cur=null;NAV.stack=[];if(drafts.length){dropAllDrafts();toast('加工をやめました',2200)}});
showTagPick=navWrap('showTagPick',showTagPick);showView=navWrap('showView',showView);showOrder=navWrap('showOrder',showOrder);showMenu=navWrap('showMenu',showMenu);
showTrash=navWrap('showTrash',showTrash);showAsk=navWrap('showAsk',showAsk);showDate=navWrap('showDate',showDate);showTags=navWrap('showTags',showTags);
showPos=navWrap('showPos',showPos);showNote=navWrap('showNote',showNote);showActs=navWrap('showActs',showActs);showGuide=navWrap('showGuide',showGuide);
showSend=navWrap('showSend',showSend);showLetter=navWrap('showLetter',showLetter);showBox=navWrap('showBox',showBox);showStk=navWrap('showStk',showStk);
confirmUpload=navWrap('confirmUpload',confirmUpload);askName=navWrap('askName',askName);
/* after adding to the album: bring the new photo into view */
let focusId=null;
function focusPhoto(id){focusId=String(id);if(month!=='all'){month='all';lastKey=''}render();tryFocus()}
function tryFocus(){if(!focusId)return;const el=$('#main').querySelector(`.cheki[data-id="${CSS.escape(focusId)}"]`);if(!el)return;focusId=null;
  const id=el.dataset.id,go=sm=>{const e=$('#main').querySelector(`.cheki[data-id="${CSS.escape(id)}"]`);if(e)e.scrollIntoView({block:'center',behavior:sm?'smooth':'auto'})};
  requestAnimationFrame(()=>go(true));setTimeout(()=>go(false),900);
  el.classList.add('flash');setTimeout(()=>{const e=$('#main').querySelector(`.cheki[data-id="${CSS.escape(id)}"]`);if(e)e.classList.remove('flash')},1800)}
render=(r=>function(...a){const x=r.apply(this,a);tryFocus();return x})(render);
/* ---------- Shishimaru's room: he lives on the top page, and notices the moment a photo arrives ---------- */
const bedPoses=new Set(['book','pajama','quilt','moon','pillow','sleep']);
const ROOM_POSES={};
for(const pose of ['run','wave','bento','bike','box','carry','eat','idle','letter','pajama','phone','sack','salute','mirror',
  'sleep','sort','stack','stretch','sweep','tea','till','side','write','yawn','water','toast',
  'alarm','brush','stamp','cart','map','ribbon','post','lantern','book','quilt','moon','pillow']){
  ROOM_POSES[pose]='room-poses/'+(bedPoses.has(pose)?'bed-':'')+pose;
}
const holidayHours=h=>h>=8&&h<19&&window.PostOffice?.holiday();
const onDuty=h=>h>=8&&h<19&&!holidayHours(h);
const loungeLines={
  idle:['今日は何しようかな'],wave:['一緒にのんびりしよ'],stretch:['のび〜っ'],toast:['サクサクだよ'],
  tea:['ひとくち飲む？'],brush:['シャカシャカ…'],guitar:['新しい曲、聴いて！'],game:['あと一面だけ！','やった、クリア！'],
  music:['ここが好きなんだ♪'],noodles:['ふぅふぅ…'],read:['続きが気になる…'],photos:['この日、楽しかったね','お気に入りの一枚！'],
  movie:['おうち映画館、開演！'],yawn:['ふわぁ…'],star:['ぎゅーっ'],water:['新しい葉っぱだ！'],
  alarm:['あと５分…'],wash:['さっぱり！'],pancake:['上手に焼けたよ！'],sketch:['似てるかな？'],
  camera:['はい、チーズ！'],cake:['いちごは最後に♪'],yoga:['すぅー、はぁー']
};
const loungePoses={...Object.fromEntries(Object.keys(loungeLines).map(k=>[k,k])),side:'step0'};
function roomSprite(k,h){
  if(bedPoses.has(k))return ROOM_POSES[k];
  if(holidayHours(h)&&['idle','side','tea','read','wave','salute'].includes(k))
    return 'room-poses/newyear/'+(k==='side'?'idle':k==='salute'?'wave':k);
  if(onDuty(h))return ROOM_POSES[k]||ROOM_POSES.idle;
  return 'room-poses/lounge/'+(loungePoses[k]||'idle');
}
const rp=a=>a[Math.floor(Math.random()*a.length)];
let life=null;
let roomSeen=null,roomBusy=false,roomX=44,roomStarted=false;
// Same wardrobe on both phones. An odd stride visits every one of 32 outfits.
const outfitNumber=()=>1+(Math.floor(jstNow().getTime()/DAY)*13+7)%32;
function dressBriefingMascot(wrap){
  const img=wrap.querySelector('img');
  const outfit=String(outfitNumber());
  if(wrap.dataset.outfit===outfit)return;
  wrap.dataset.outfit=outfit;
  img.onerror=()=>{
    img.onerror=null;
    delete wrap.dataset.outfit;
    img.src='stickers/pm-idle.webp';
  };
  img.src='wardrobe/'+outfit+'.webp';
}
function scheduleAlbumDay(){
  let day=memoryDay(),timer;
  const check=()=>{
    clearTimeout(timer);
    if(!document.hidden&&day!==memoryDay()){
      day=memoryDay();
      const mascot=$('.br-mascot');
      if(mascot)dressBriefingMascot(mascot);
      render();
    }
    timer=setTimeout(check,DAY-jstNow().getTime()%DAY+100);
  };
  document.addEventListener('visibilitychange',check);
  window.addEventListener('pageshow',check);
  check();
}
// Weather visitors share poses and movement. Never mirror their faces.
const companionActions={
  alarm:'yawn',brush:'tea',stretch:'wave',mirror:'camera',toast:'tea',water:'tea',
  sort:'letter',stamp:'letter',post:'letter',letter:'letter',write:'album',
  stack:'parcel',ribbon:'parcel',box:'camera',map:'camera',phone:'camera',
  wave:'wave',salute:'wave',bento:'sushi',eat:'sushi',tea:'tea',sleep:'album',
  lantern:'tea',yawn:'yawn',book:'album',pajama:'bed',moon:'bed',quilt:'bed',pillow:'bed'
};
const sunnyActions={
  ...companionActions,
  phone:'call',map:'album',bento:'udon',till:'udon',ribbon:'laugh',stamp:'golf',
  idle:'golf',stretch:'golf',sort:'call',post:'call',salute:'laugh',
  lantern:'telescope',sweep:'guitar',tea:'icecream'
};
const rainActions={
  ...companionActions,
  sort:'nod',stamp:'cheer',post:'thanks',phone:'music',till:'thanks',
  water:'flowers',sweep:'music',ribbon:'happy',idle:'flowers',salute:'nod',
  eat:'salmon',tea:'cake',lantern:'tea'
};
const companionLines={
  cheer:['やったやった♪'],happy:['うれしうれし♪'],nod:['うむ'],thanks:['ありがとうね'],
  salmon:['炙りサーモンマヨ'],walk:['てくてく♪','一緒に行こっ'],
  flowers:['お花、飾ろうね'],music:['この曲、好き♪'],cake:['いちご、半分こ！'],
  tea:['お茶、いれたよ','ひと息つこうね'],camera:['こっち向いて！','雨粒も撮れたよ'],
  letter:['切手、貼るね','お返事くるかな'],parcel:['リボン結べたよ','そっと運ぼうね'],
  wave:['雨宿りしよっ','傘、忘れずにね'],sushi:['一口どうぞ！','おすし、大好き'],
  album:['この日、覚えてる？','また行こうね'],yawn:['ふわぁ…','あと５分だけ…'],bed:['すぅ…','むにゃ…']
};
const sunnyLines={
  call:['ボーズ','ドラゴン行く？'],udon:['丸亀行きたい'],
  laugh:['あはははは！','お腹いたい〜！'],golf:['今日はパットの練習','次はコース回りたいな'],
  walk:['ちょっと歩こうか'],telescope:['星、見つけた！'],guitar:['一曲どう？'],icecream:['ひと口いる？'],
  tea:['コーヒー飲む？','窓辺、あったかい'],camera:['いい光だね！','ふたりで撮ろう'],
  letter:['僕が届けるよ','手紙っていいね'],parcel:['何が入ってる？','開けてみて！'],
  wave:['散歩しようよ','晴れたね！'],sushi:['どっち食べる？','もう一皿いこう'],
  album:['科学館、また行こう','また撮りに行こう'],yawn:['眠くなってきた','ふぁ〜…'],bed:['すやすや…','あと５分…']
};
// Shared gestures and individual projects. Each tap can reveal another thought.
const quietLines={
  doze:['目、つぶってるだけ…','ここ、ぽかぽかだね','ちょっとだけ休憩…'],
  nap:['すぅ…','むにゃ…','あと５分…'],
  pencil:['動かないでね','どの色にしよう','ここがむずかしい…'],
  binoculars:['あ、鳥が来た！','窓の向こう、見える？','あの屋根の上！'],
  game:['今いいところ！','この先、隠し道かも','あと１回だけ…'],
  win:['やったやった♪','今の見てた？','新記録だよ！'],
  reach:['ん〜っ、のびた！','背中がぱきっていった','もうこんな時間？']
};
Object.assign(companionLines,quietLines,{
  paper:['どの色が好き？','今日は赤にしよっ','一枚ずつ、半分こ'],
  fold:['角と角をぴったり…','あれ、こっちが表？','うむ、いい感じ'],
  crane:['羽、ひらいたよ！','一羽できましたっ','お願いごとしよ'],
  plane:['こっちは飛ぶよ！','せーの、ひゅーん','どこまで行くかな'],
  pot:['窓辺に置こうかな','この鉢、ちょうどいい','何を植えよっか'],
  plant:['ちっちゃい葉っぱ！','土のおふとんだよ','そーっと、そーっと'],
  sprinkle:['お水どうぞ〜','おいしく飲んでね','大きくなあれ'],
  bloom:['咲いた咲いた♪','黄色、似合うね','今のうちに撮ろっ'],
  rainbow:['雨のあとに見たいね','７色そろったよ','お部屋にも虹！'],
  duck:['雨の日のおともです','この子も雨宿り','名前、何にする？'],
  crepe:['いちごは最後に♪','ひとくちあげる','クリームついてる？'],
  umbrella:['相合い傘する？','水たまり、よけてね','この音、落ち着くね'],
  yarn:['ふわふわ、触る？','何になるでしょう','ころころ転がる〜'],
  knit:['いち、に、さん…','あれ、何段目だっけ','お耳は長めに…'],
  bunny:['できた！ うさぎ！','この耳、見て見て','ちょっと似てる？'],
  hug:['ぎゅーっ','うれしうれし♪','今夜は一緒に寝よ'],
  bowl:['バターのいい香り','お砂糖はこれくらい','おやつ作るよ〜'],
  mix:['まぜまぜ…','このくらいかなぁ','星の型、どこだっけ'],
  cookies:['お星さま焼けたよ','大きいの、どうぞ','いい色になった！'],
  bite:['まだあったかい！','さくさくだよ♪','次は何の形にする？'],
  cat:['ごろごろいってる','動けなくなっちゃった','肉球、見て…'],
  cocoa:['雲みたいに浮いてる','ふー、ふー…','甘いの、しあわせ'],
  hair:['前髪、どうかな？','ここだけ跳ねちゃう','さらさらになった！']
});
Object.assign(sunnyLines,quietLines,{
  laptop:['まずはメールから','予定、確認しとくね'],
  typing:['資料、もう少しで完成','ここだけ直しておこう'],
  meeting:['打ち合わせ中だよ','お疲れさまです'],
  break:['一区切りついた','コーヒー淹れようか'],
  guidebook:['次の旅行、どこ行く？','温泉もいいな'],
  route:['駅から歩けそう','海沿いを走ろうか'],
  booking:['宿の空き、見てみるね','この店、予約しとく？','ドラゴン行く？'],
  dslr:['次の旅行も撮ろうね','光がいい感じ'],
  clubs:['次のラウンド楽しみ','クラブの手入れしよう'],
  polish:['溝まできれいに','けっこう芝が付いてるな'],
  score:['次はこのホールだな','パットを減らしたいな'],
  lens:['レンズを替えてみよう','ピント、合ってるかな'],
  grind:['今日は深煎りにしよう','豆、挽いておくね'],
  drip:['少し蒸らしてから','いい香りしてきた'],
  brew:['ふたり分、淹れたよ','ミルク入れる？'],
  novel:['この作家、好きだな','あと一章だけ読もう'],
  burger:['ここのバーガー好きだな','ポテトも頼もうか'],
  rice:['炊きたてだよ','具、何がいい？','いいにおいしてきた'],
  shape:['三角ってむずい','ふわっと握るんだ','塩はちょっとだけ'],
  onigiri:['ふたり分できたよ','どっちが鮭でしょう','海苔はパリパリ派？'],
  bite:['うまっ！','もう１個いけそう','やっぱり鮭だね'],
  popcorn:['映画、何見る？','予告で食べ終わりそう','甘いのと塩、交互！'],
  brush:['明日、何時に起きる？','そろそろ寝る準備しよう']
});
const visitors={
  clear:{actions:sunnyActions,travel:'walk',folder:'room-poses/sunny/',lines:sunnyLines},
  rain:{actions:rainActions,travel:'walk',folder:'room-poses/companion/',lines:companionLines}
};
let visitor,companionHide;
function quietCompanion(){
  clearTimeout(companionHide);
  $('#roomCompanion .roomBubble').hidden=true;
}
function companionSay(text){
  const guest=$('#roomCompanion');
  if(guest.hidden||document.hidden||dlg.open)return;
  quietCompanion();
  $('#roomBubble').hidden=true;
  const bubble=guest.querySelector('.roomBubble');
  const lines=visitor.lines[guest.querySelector('img').dataset.pose]||visitor.lines.wave;
  const choices=lines.length>1?lines.filter(line=>line!==bubble.textContent):lines;
  bubble.textContent=text||rp(choices);
  bubble.hidden=false;
  bubble.style.left='50%';
  const center=guest.offsetLeft+guest.offsetWidth/2,margin=5+bubble.offsetWidth/2;
  const pad=Math.max(margin-center,Math.min(0,guest.parentElement.clientWidth-margin-center));
  bubble.style.left='calc(50% + '+pad+'px)';
  bubble.style.setProperty('--tail','calc(50% - '+pad+'px)');
  companionHide=setTimeout(quietCompanion,2100);
}
function companionSprite(pose,h){
  const lounge=!onDuty(h)&&pose!=='bed';
  if(!lounge&&pose.startsWith('step')){
    const frame=(visitor===visitors.rain?3:6)+Number(pose.slice(4));
    return 'bg/home/step'+frame+'.webp';
  }
  return visitor.folder+(lounge?'lounge/':'')+pose+'.webp';
}
function dressCompanion(img,pose,h){
  const src=companionSprite(pose,h);
  img.dataset.pose=pose;
  if(img.getAttribute('src')!==src)img.src=src;
}
function companionPose(k,duration){
  const guest=$('#roomCompanion');
  if(guest.hidden)return;
  const img=guest.querySelector('img'),h=tokyoHour();
  let pose=visitor.actions[k]||'album';
  if(h>=23||h<5)pose='bed';
  else if(h===21&&duration===undefined)pose=k==='lantern'?'album':'yawn';
  else if(['side','run','cart','sack','carry','bike'].includes(k))pose=visitor.travel;
  if(bedPoses.has(k)||pose==='bed'){
    guest.style.transitionDuration='0s';
    guest.style.left='3%';
    guest.classList.remove('walking');
  }else if(duration!==undefined){
    guest.style.transitionDuration=duration+'s';
    guest.style.left=roomX>=60?'27%':'3%';
    guest.classList.toggle('walking',duration>0);
  }
  dressCompanion(img,pose,h);
}
function companionWeather(sky){
  const next=visitors[sky];
  if(visitor===next)return;
  quietCompanion();
  visitor=next;
  const guest=$('#roomCompanion');
  guest.hidden=!visitor;
  guest.classList.remove('walking');
  guest.style.transitionDuration='0s';
  guest.style.left='3%';
  if(!visitor)return;
  // Replace the element so a previous guest cannot linger during image loading.
  const img=new Image();
  img.alt='';
  guest.querySelector('img').replaceWith(img);
  companionPose($('#roomPetImg').dataset.pose);
  const preload=()=>{
    if(visitor!==next)return;
    const h=tokyoHour();
    for(const pose of ['tea','wave','walk','album','step0','step1','step2'])
      new Image().src=companionSprite(pose,h);
  };
  if(window.requestIdleCallback)requestIdleCallback(preload,{timeout:5000});
  else setTimeout(preload,3000);
}
// Keep the previous pose visible until the most recent request is decoded.
let petRequest;
function showPetImage(src){
  const wrap=$('#roomPetImg'),current=wrap.querySelector('img');
  if(current.getAttribute('src')===src){petRequest=null;return}
  if(petRequest?.getAttribute('src')===src)return;
  const next=petRequest=new Image();
  next.alt=current.alt;
  next.src=src;
  next.decode().then(()=>{
    if(petRequest!==next)return;
    current.replaceWith(next);
    petRequest=null;
  }).catch(()=>{if(petRequest===next)petRequest=null});
}
function roomPose(k,duration,independent=false){
  const wrap=$('#roomPetImg');if(!wrap||(!ROOM_POSES[k]&&!loungePoses[k]))return;
  if(!independent){
    const keepFocus=home.current[1]?.focused&&home.key===homeKey(Math.floor(Date.now()/600000));
    home.current[0]=null;
    if(!keepFocus)home.current[1]=null;
    for(const el of keepFocus?[$('#roomPet')]:[$('#roomCompanion'),$('#roomPet')]){
      delete el.dataset.path;delete el.dataset.action;
      el.style.scale='';el.style.bottom='';
      el.classList.remove('walking');
    }
    if(!keepFocus)companionPose(k,duration);
  }
  wrap.dataset.pose=k;
  const pet=$('#roomPet'),inBed=bedPoses.has(k);
  pet.classList.toggle('inBed',inBed);
  $('#room').classList.toggle('sleeping',inBed&&k!=='book');
  if(inBed&&!independent){
    // Anchor the bed on the rug, independently of the last delivery destination.
    clearTimeout(roomGo.t);
    pet.classList.remove('walking');
    pet.style.transitionDuration='0s';
    roomX=44;
    pet.style.left=roomX+'%';
  }
  showPetImage(roomSprite(k,tokyoHour())+'.webp');
  if(!['side','run','cart','sack','carry','bike'].includes(k))$('#roomPet').classList.remove('flip');
}
function roomBubbleFit(){
  const b=$('#roomBubble'),pet=$('#roomPet'),r=$('#room');
  if(!b||!r||b.hidden)return;
  const x=pet.offsetLeft+pet.offsetWidth/2;
  const left=Math.max(5,Math.min(x-b.offsetWidth/2,r.clientWidth-b.offsetWidth-5));
  b.style.left=(left-pet.offsetLeft)+'px';
  b.style.translate='0 0';
  b.style.setProperty('--tail',(x-left)+'px');
}
function roomSay(t,ms){quietCompanion();const b=$('#roomBubble');if(!b)return;b.textContent=t;b.hidden=false;roomBubbleFit();clearTimeout(roomSay.t);roomSay.t=setTimeout(()=>{b.hidden=true},ms||3400)}
function roomGo(x,dur,pose){const p=$('#roomPet');if(!p)return;x=Math.max(44,Math.min(82,x));const d=motionOK()?(dur||3.2):0;p.classList.toggle('flip',x<roomX);roomX=x;roomPose(pose||'side',d);p.style.transitionDuration=d+'s';p.style.left=x+'%';p.classList.add('walking');
  const follow=()=>{if(p.classList.contains('walking')&&!$('#roomBubble').hidden){roomBubbleFit();requestAnimationFrame(follow)}};
  requestAnimationFrame(follow);clearTimeout(roomGo.t);roomGo.t=setTimeout(()=>{p.classList.remove('walking');$('#roomCompanion').classList.remove('walking');roomBubbleFit()},d*1000+60)}
function roomHearts(){const w=$('#roomHearts');if(!w)return;for(let i=0;i<5;i++){const s=document.createElement('i');s.textContent='\u2665';s.style.left=(roomX+2+Math.random()*12)+'%';s.style.animationDelay=(i*0.13)+'s';w.appendChild(s);setTimeout(()=>s.remove(),2600)}}
// Coordinates follow the glass in the three 1280px post-office backgrounds.
function clipGlass(ctx,W,H){
  const glass=new Path2D();
  glass.moveTo(0,98);glass.bezierCurveTo(9,40,72,0,143,0);
  glass.bezierCurveTo(212,0,273,38,W,98);glass.lineTo(W,H);
  // Leave the cactus and the wooden dividers in front of the rain.
  glass.lineTo(43,H);glass.quadraticCurveTo(64,225,34,224);
  glass.quadraticCurveTo(61,187,16,204);glass.quadraticCurveTo(29,169,0,184);glass.closePath();
  ctx.clip(glass);
  const panes=new Path2D();
  for(const [x,w] of [[0,70],[80,63],[153,62],[224,W-224]])
    for(const [y,h] of [[0,83],[93,69],[171,H-171]])panes.rect(x,y,w,h);
  ctx.clip(panes);
}
// One visitor outside the glass, on the same Tokyo clock as the room.
const peekDuration=3*60;
function peekSlot(epoch){
  const local=(epoch+54)%144;
  return local>=36&&local<138&&local%2===0;
}
const peekSheet=new Image();
let peekVisit;
function windowPeek(now){
  const canvas=$('.winPeek'),epoch=Math.floor(now/600000),t=(now%600000)/1000;
  if(!peekSlot(epoch)||t>=peekDuration){
    canvas.hidden=true;
    return;
  }
  if(!peekSheet.src)peekSheet.src='bg/home/peek.webp';
  if(!peekSheet.naturalWidth)return;
  if(peekVisit?.epoch!==epoch||t<1.5){
    const slot=epoch/2,day=Math.floor((epoch+54)/144);
    const row=visitor===visitors.rain?0:visitor===visitors.clear?1:(slot+day)%2;
    peekVisit={epoch,row,x:slot%2?174:211};
  }
  // If the guest comes inside during a weather update, end this visit.
  const {row,x}=peekVisit;
  if(visitor===(row?visitors.rain:visitors.clear))peekVisit.ended=true;
  if(peekVisit.ended){canvas.hidden=true;return}
  const edge=Math.min(1,t/1.6,(peekDuration-t)/1.6);
  const rise=motionOK()?edge*edge*(3-2*edge):1;
  if(!canvas.hidden&&peekVisit.rise===rise)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const w=canvas.width,h=canvas.height,size=176;
  ctx.clearRect(0,0,w,h);
  ctx.save();clipGlass(ctx,w,h);
  // Only the first column looks straight ahead. Keep the mouth behind the sill.
  ctx.globalAlpha=.96;
  ctx.drawImage(peekSheet,0,row*256,256,256,x-size/2,h-92*rise,size,size);
  peekVisit.rise=rise;
  ctx.restore();
  canvas.hidden=false;
}
function createRoomRain(canvas){
  const ctx=canvas.getContext('2d');
  if(!ctx)return ()=>{};
  const W=canvas.width,H=canvas.height,random=Math.random;
  clipGlass(ctx,W,H);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=true,level=0,frame=0,last=0,t=0;
  let drops=[],rain=[];
  function streak(){
    const depth=random();
    return {x:random()*(W+60),y:random()*H,depth,
      speed:(230+depth*430+random()*100)*(.78+level*.11)};
  }
  function bead(y=random()*H){
    return {x:random()*W,y,r:1+random()**2*2.9,v:0,wait:random()*9,trail:0};
  }
  function draw(dt){
    t+=dt;
    ctx.clearRect(0,0,W,H);
    const wind=.1+.06*Math.sin(t*1.4)+.025*Math.sin(t*3.7);
    ctx.lineCap='round';
    for(const s of rain){
      s.y+=dt*s.speed;s.x-=dt*s.speed*wind;
      if(s.y>H+32)Object.assign(s,streak(),{y:-random()*18});
      const length=s.speed*.027;
      ctx.strokeStyle='rgba(218,239,255,'+(.17+.44*s.depth)+')';
      ctx.lineWidth=.72+1.2*s.depth;
      ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+length*wind,s.y-length);ctx.stroke();
    }
    for(const d of drops){
      d.wait-=dt;
      if(d.wait<0){
        d.r+=dt*level*.6;
        if(d.r>3.6||d.v>0){
          if(!d.v)d.r=4.2+random()*1.1;
          d.v=Math.min(85,d.v+dt*115);
          d.y+=dt*d.v;d.x+=Math.sin(d.y*.15)*dt*5;
          d.trail=Math.min(46,d.trail+dt*d.v);
          d.r-=dt*1.95;
          if(d.r<=3.6){d.v=0;d.wait=1+random()*4;d.r=2.3}
          if(d.y>H+6)Object.assign(d,bead());
        }
      }
      d.trail=Math.max(0,d.trail-dt*6);
      const {x,y,r}=d;
      if(d.trail>2){
        ctx.strokeStyle='rgba(207,235,255,.24)';ctx.lineWidth=1.9;
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+2,y-d.trail*.6,x,y-d.trail);ctx.stroke();
      }
      // Dark upper rim, reflected sky at the foot and a tiny indoor glint.
      ctx.fillStyle='rgba(8,26,48,.48)';
      ctx.beginPath();ctx.ellipse(x,y,r,r+d.v*.024,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='rgba(201,236,255,.84)';ctx.lineWidth=r*.47;
      ctx.beginPath();ctx.arc(x,y+d.v*.024,r*.88,.38,2.62);ctx.stroke();
      ctx.fillStyle='#fff5d9';ctx.beginPath();ctx.arc(x+r*.31,y-r*.37,r*.31,0,Math.PI*2);ctx.fill();
    }
  }
  function tick(now){
    if(!last||now-last>=32){draw(last?Math.min(.06,(now-last)/1000):0);last=now}
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=0;
    if(!level||!visible||document.hidden)return;
    draw(0);
    if(!motion.matches)frame=requestAnimationFrame(tick);
  }
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  return code=>{
    level=code===null?0:[51,53,55,56,57,61,80].includes(code)?1:[65,82,95,96,99].includes(code)?3:2;
    if(level){
      rain=Array.from({length:[0,27,54,92][level]},streak);
      drops=Array.from({length:level*23+20},()=>bead());
    }else{rain=[];drops=[]}
    sync();
  };
}
// The cloud layer is painted once per change, behind the wooden window bars.
function drawClouds(canvas,weather,period,cover){
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const W=canvas.width,H=canvas.height;
  ctx.clearRect(0,0,W,H);
  if(weather==='rain'){
    ctx.save();clipGlass(ctx,W,H);
    const night=period==='night',evening=period==='evening';
    const mist=ctx.createLinearGradient(0,0,0,H);
    mist.addColorStop(0,night?'#233653e0':evening?'#49546aca':'#4c677ce0');
    mist.addColorStop(.58,night?'#435c7b99':evening?'#89919dbc':'#91aabccc');
    mist.addColorStop(1,night?'#162c4c55':'#7d99ae80');
    ctx.fillStyle=mist;ctx.fillRect(0,0,W,H);
    ctx.restore();return;
  }
  if(!['cloud','pcloud','snow','fog'].includes(weather))return;
  ctx.save();clipGlass(ctx,W,H);
  const partial=weather==='pcloud',night=period==='night',sunset=period==='evening';
  const density=partial?Math.max(.25,Math.min(.8,(cover??50)/100)):1;
  const sky=ctx.createLinearGradient(0,0,0,H);
  const palette=night?['#20273b','#56637a','#142134']:sunset?['#625e71','#d4b7a5','#826b66']:['#748599','#d7dee4','#738a9d'];
  sky.addColorStop(0,palette[0]);sky.addColorStop(.47,palette[1]);sky.addColorStop(1,palette[2]);
  ctx.globalAlpha=density;
  const fade=ctx.createLinearGradient(0,0,0,H);
  fade.addColorStop(0,'#000');fade.addColorStop(.39,'#000');
  fade.addColorStop(.66,weather==='fog'?'#000d':'#0006');fade.addColorStop(1,'#0003');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  // Soft cloud texture at four scales, kept stable when the app resumes.
  const noise=document.createElement('canvas'),brush=noise.getContext('2d');
  let seed=41;
  for(const scale of [5,10,20,40]){
    noise.width=scale;noise.height=scale;
    for(let i=0;i<scale*scale;i++){
      seed=(seed*16807)%2147483647;
      brush.fillStyle=seed/2147483647>.48?'white':'#1c334a';
      brush.fillRect(i%scale,Math.floor(i/scale),1,1);
    }
    ctx.globalAlpha=density*(night ? .14 : .34)*Math.sqrt(5/scale);
    ctx.drawImage(noise,0,0,W,H);
  }
  ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.fillStyle=fade;ctx.fillRect(0,0,W,H);
  ctx.restore();
}
let roomRain;
const tokyoHour=()=>new Date(Date.now()+9*3600e3).getUTCHours();
function roomSky(){
  const r=$('#room');if(!r)return;
  const visit=rareVisit(Date.now());
  const h=tokyoHour(),sig=JSON.stringify([today(),h,roomWx,visit]);
  if(sig===roomSky.sig)return;
  roomSky.sig=sig;
  const per=h>=19||h<5?'night':h>=16?(roomWx?.isDay===0&&h>=18?'night':'evening'):h<7&&roomWx?.isDay===0?'night':'day';
  r.classList.toggle('night',per==='night');r.classList.toggle('evening',per==='evening');
  const c=roomWx?.code??-1,cover=roomWx?.cover;
  const w=c<0?'':isSnow(c)?'snow':[45,48].includes(c)?'fog':c>=51?'rain':
    c===3||cover>=80?'cloud':c===1||c===2||cover>=25?'pcloud':'clear';
  ['clear','pcloud','cloud','rain','snow','fog'].forEach(x=>r.classList.toggle('wx-'+x,x===w));
  // Reserve the window seat without changing the real sky or its weather log.
  roomSky.visit=visit;
  companionWeather(visit?'':w);
  life?.observeSky(w,roomWx,visit);
  drawClouds(r.querySelector('.winCloud'),w,per,cover);
  if(w==='rain'&&!roomRain)roomRain=createRoomRain(r.querySelector('.winRain'));
  roomRain?.(w==='rain'?c:null);
  const mo=new Date().getMonth();r.classList.toggle('se-spring',mo>=2&&mo<=3);r.classList.toggle('se-autumn',mo>=9&&mo<=10)}
// Each album milestone makes another bulb on the garland shimmer.
const roomMilestones=[10,25,40,55,70,85,100,120,150,200,250];
// Same JST date on both devices, even if the system time zones differ.
function shelfBody(now){
  return ['sun','moon','mars','mercury','jupiter','venus','saturn'][new Date(now+32400000).getUTCDay()];
}
let roomDecorKey='';
let roomSnow=false;
let roomWx=null,weatherPending=false,weatherAt=0;
const isSnow=c=>[71,73,75,77,85,86].includes(c);
const wxKeyRoom='shishi-tokyo-wx',wxInterval=15*60e3;
// Snow visitors require a recent current reading, even after an offline resume.
function recentRoomWeather(w,at,now){
  if(!Number.isFinite(w?.code)||!Number.isFinite(at)||now<at||now-at>=3600e3)return false;
  if(!isSnow(w.code))return true;
  const reading=w.reading??at;
  return Number.isFinite(reading)&&now>=reading&&now-reading<20*60e3;
}
function applyRoomWeather(w,at){
  weatherAt=at;roomWx=w;roomSnow=isSnow(w?.code);
  roomSky();roomDecor();
}
async function roomWeather(){
  if(weatherPending)return;
  if(!weatherAt){
    try{
      const cached=JSON.parse(localStorage.getItem(wxKeyRoom));
      if(cached&&recentRoomWeather(cached.w,cached.t,Date.now()))
        applyRoomWeather(cached.w,cached.t);
    }catch{}
  }
  if(weatherAt&&!recentRoomWeather(roomWx,weatherAt,Date.now()))applyRoomWeather(null,0);
  if(weatherAt&&Date.now()-weatherAt<(roomSnow?5*60e3:wxInterval))return;
  weatherPending=true;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{
    // Tokyo Station. No device coordinates, photos or account data leave the app.
    const res=await fetch('https://api.open-meteo.com/v1/forecast?latitude=35.681&longitude=139.767&current=weather_code,temperature_2m,cloud_cover,is_day,wind_speed_10m&timezone=Asia%2FTokyo&forecast_days=1',{cache:'no-store',signal:controller.signal});
    if(!res.ok)return;
    const {current:c}=await res.json();
    if(!Number.isFinite(c?.weather_code)||!Number.isFinite(c.temperature_2m))return;
    const w={code:c.weather_code,isDay:c.is_day,temp:c.temperature_2m,cover:c.cloud_cover,wind:c.wind_speed_10m};
    if(isSnow(w.code)&&c.time)w.reading=Date.parse(c.time+'+09:00');
    const now=Date.now();
    if(!recentRoomWeather(w,now,now))return;
    applyRoomWeather(w,now);
    try{localStorage.setItem(wxKeyRoom,JSON.stringify({w,t:weatherAt}))}catch{}
  }catch{/* Keep a recent reading during brief network failures. */}
  finally{clearTimeout(timer);weatherPending=false}
}
function roomDecor(){
  const w=$('#roomDecor');if(!w)return;
  const mail=letters.filter(l=>!l.to_self&&arrived(l)).length;
  const n=photos.length+mail;
  const since=profile.shishiSince;
  const special=!!since&&since<today()&&since.slice(5)===today().slice(5);
  const celestial=shelfBody(Date.now());
  const key=[n,mail,today(),special,roomSnow,celestial].join('|');if(key===roomDecorKey)return;roomDecorKey=key;const room=$('#room');if(room)room.classList.toggle('snowing',roomSnow);
  const month=new Date().getMonth()+1;
  const season=month>=3&&month<=5?3:month>=6&&month<=8?4:month>=9&&month<=11?5:month===12?6:8;
  const shelf=$('#roomShelf');
  const prop=(name,tile)=>`<span class="keepsake ${name}" style="background-position:${tile%3*50}% ${Math.floor(tile/3)*50}%"></span>`;
  shelf.classList.toggle('party',special);
  shelf.classList.toggle('carved',n>=25);
  shelf.innerHTML=prop('seasonal',season)+`<img class="celestial" src="bg/decor/${celestial}.webp" alt="">`
    +(special?prop('bells',8)+'<span class="bunting"></span>':'');
  const count=roomMilestones.filter(limit=>n>=limit).length;
  const bulbs=[[32,5],[38.5,7],[44.5,5],[50,2],[56,6],[62,7],[68,4],[28.5,4],[71,3],[87,14],[96,44]];
  w.innerHTML=bulbs.slice(0,count).map(([x,y],i)=>`<i style="left:${x}%;top:${y}%;animation-delay:-${i*1.7}s"></i>`).join('');
  const win=$('.roomWin');
  win.querySelector('.rd.snowfall')?.remove();
  if(roomSnow)win.insertAdjacentHTML('beforeend','<div class="rd snowfall">'+ '<i></i>'.repeat(10)+'</div>');
  try{
    const seen=Number(localStorage.getItem('shishi-room-decor'));
    if(seen&&roomMilestones.some(limit=>seen<limit&&limit<=n)){
      queueRoom('grow');
    }
    if(n>seen)localStorage.setItem('shishi-room-decor',String(n));
  }catch{}
}
let roomWallKey='';
function roomWall(){
  roomDecor();
  const w=$('#roomWall'),t=today();
  const ps=photos.filter(p=>p.date===t&&!p.deleted).slice(0,6);
  const key=ps.map(p=>p.id).join(',');
  if(key===roomWallKey)return;
  roomWallKey=key;
  w.innerHTML=ps.map((p,i)=>`<i style="--delay:${Math.floor(i/2)*6}s"><img src="${esc(thumbOf(p))}" alt=""></i>`).join('');
  w.style.setProperty('--period',Math.ceil(ps.length/2)*6+'s');
  w.dataset.groups=Math.ceil(ps.length/2);
}
const ROOM_LINES={sort:['しわけ中…','おてがみ しわけ','まちがえないように'],write:['きろく つけます','かきかき…','台帳 チェック'],tea:['いっぷく中','おちゃ おいしい','ちょっと 休憩'],sweep:['おそうじ中','きれいに します','しゃかしゃか'],letter:['おてがみ お預かりします','たいせつに 運びます'],idle:['いらっしゃいませ','郵便局 へ ようこそ','きょうも 元気に 営業中'],sleep:['当直中… すやすや','Zzz','おやすみ中'],wave:['いらっしゃいませ！','ようこそ しし丸郵便局へ'],phone:['お電話 ありがとうございます','はい、しし丸郵便局です'],till:['お会計 します','レジ 打ちます'],stack:['小包 積みます','たかく 積めた！'],salute:['敬礼！','本日も 安全に 配達'],yawn:['ふあぁ…','ねむい…'],stretch:['のび〜','朝の 体操中'],eat:['いただきます','おにぎり おいしい','ごはんの 時間'],bento:['お昼ごはん中','お弁当 おいしい','いただきます']};
Object.assign(ROOM_LINES,{
  box:['お荷物 お預かりします'],alarm:['おはよう… もう朝？'],brush:['歯みがき シャカシャカ'],mirror:['帽子 よし！'],toast:['焼きたてだよ'],water:['お水を どうぞ'],
  stamp:['消印 ぽん！'],map:['配達ルートを 確認中'],ribbon:['リボンを きゅっ'],post:['おてがみ 出すね'],lantern:['戸締まり よし！'],
  book:['寝る前に もう１ページ'],pajama:['おやすみなさい'],quilt:['すやすや…'],moon:['いい夢 みてね'],pillow:['Zzz…'],
  carry:['お荷物 お運びします'],cart:['小包が いっぱい！'],sack:['集荷 いってきます'],bike:['配達 いってきます！'],run:['とっきゅう便！']
});
// JST start hour, activities in order, trips between them. No trips while asleep.
const roomShifts=[
  [5, ['alarm','wash','stretch','brush'], ['side']],
  [7, ['toast','pancake','tea','water'], ['side']],
  [8, ['salute','mirror','map','sweep'], ['side','carry']],
  [9, ['sort','stamp','phone','letter','map','stack','wave','till','ribbon','idle'], ['side','cart','sack','run','carry','bike']],
  [12,['bento','eat','tea','sleep'], ['side']],
  [13,['stamp','stack','map','post','write','sort','till','box','phone','ribbon'], ['cart','side','bike','carry','run','sack']],
  [17,['post','write','stack','sweep','lantern'], ['side','carry','cart']],
  [19,['tea','noodles','movie','game','guitar'], ['side']],
  [21,['read','star','yawn','brush'], ['side']],
  [22,['book','pajama','moon','quilt','pillow'], []],
  [23,['quilt','moon','pillow'], []]
];
function roomShift(){
  const h=tokyoHour();
  if(holidayHours(h))return [8,['idle'],[]];
  return roomShifts.find((s,i)=>h>=s[0]&&h<(roomShifts[i+1]?.[0]??24))||roomShifts.at(-1);
}
// Three short delivery rounds per Tokyo day. Shared across devices, even offline.
function deliverySlot(epoch){
  const local=epoch+54,day=Math.floor(local/144),slot=local%144;
  const seed=Math.imul(day,2654435761)>>>0;
  return slot===9*6+seed%18||slot===12*6+3+(seed>>>6)%6||slot===14*6+(seed>>>12)%18;
}
// One three-minute visit per JST period. Seeded so both phones see the
// same visitor, even if opened midway through a visit. Avoid delivery rounds.
function rareVisit(now){
  const minute=Math.floor(now/60000)+540,day=Math.floor(minute/1440),m=minute%1440;
  if(m<360||m>=1380)return false;
  const [start,end]=m<660?[360,660]:m<1020?[660,1020]:[1020,1380];
  let seed=Math.imul(day*1440+start,0x9e3779b1);
  seed=Math.imul(seed^(seed>>>16),0x85ebca6b);
  seed=(seed^(seed>>>13))>>>0;
  const slots=[];
  for(let t=start+10;t<end-10;t+=10){
    if(!deliverySlot(day*144+t/10-54))slots.push(t);
  }
  const first=slots[seed%slots.length]+((seed>>>16)%8);
  return m>=first&&m<first+3;
}
function setDeliveryAway(away){
  const room=$('#room');
  if(room.classList.contains('away')===away)return;
  room.classList.toggle('away',away);
  $('#awaySign').hidden=!away;
  $('#roomBubble').hidden=true;
  if(away)room.classList.remove('sleeping');
}
// A ten-minute slice is reconstructed from Tokyo time, not from the last page load.
// Each resident picks an overdue activity, travels to it and completes its steps.
// Shared appointments are the only points at which their timelines synchronise.
function planHome(epoch,h,sky){
  let seed=(epoch^0x7a72ed0b)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const rain=sky==='rain',pair=rain||sky==='clear',morning=h<9,lunch=h===12,late=h>=17;
  const actor=x=>({x,y:5,t:0,steps:[],last:new Map()});
  const pet=actor(56),friend=actor(24);
  function add(who,k,x,y,seconds,line='',moving=false){
    who.steps.push({k,x,y,from:who.x,depth:who.y,start:who.t,end:who.t+seconds,line,moving});
    who.t+=seconds;who.x=x;who.y=y;
  }
  function travel(who,x,y,mode='side',seconds){
    const distance=Math.hypot(who.x-x,(who.y-y)*.5);
    if(distance<2&&!seconds)return;
    const d=seconds||Math.max(.9,Math.min(3.6,distance/(mode==='run'?19:11)));
    add(who,distance<2?(who===pet?'idle':'wave'):who===pet?mode:'walk',x,y,d,'',distance>=2);
  }
  const peeking=peekSlot(epoch);
  const windowSeat=pair||sky==='snow'?54:20;
  // Each recipe is a destination, a short sequence and optionally a second destination.
  const work=[
    [76,'sort stamp',68,'post'],[55,'box ribbon',75,'stack','carry'],
    [77,'phone write',54,'map','run'],[58,'letter write',71,'stamp post','sack'],
    [76,'sort till',53,'salute','cart'],[56,'map',80,'wave','bike']
  ];
  const chores=[[windowSeat,'sweep stretch'],[72,'sweep',windowSeat,'stretch']];
  const kitchen=[[windowSeat,'tea'],[windowSeat,morning?'toast tea':lunch?'bento eat':'eat tea']];
  const atHome=!onDuty(h);
  const breakfast=[[windowSeat,'stretch yoga'],[74,'wash brush'],[58,'pancake toast'],[windowSeat,'stretch tea'],[71,'camera photos']];
  if(h<7)breakfast.push([56,'alarm yawn']);
  const evening=[[windowSeat,'music guitar'],[57,'game'],[72,'sketch photos'],[54,'movie'],[windowSeat,'tea read']];
  if(h===19)evening.push([74,'noodles tea'],[58,'cake']);
  if(h===20)evening.push([56,'cake movie'],[74,'camera photos']);
  if(h===21)evening.splice(0,2,[56,'yoga stretch'],[74,'wash brush'],[57,'star yawn']);
  const activities=holidayHours(h)?[[windowSeat,'tea read'],[70,'wave tea'],[49,'read'],[58,'idle wave'],[71,'tea']]:atHome?(morning?breakfast:evening)
    :morning?[[71,'mirror salute'],...chores,[74,'map'],...work]
    :lunch?[...kitchen,[57,'eat'],[76,'bento tea'],[56,'sleep']]
    :late?[[69,'write post'],[55,'sweep'],[74,'lantern'],[58,'letter tea'],...kitchen]
    :[...work,...chores,[windowSeat,'tea']];
  const leisure=[
    [17,'tea'],[33,'camera album'],[16,'album'],[34,rain?'flowers happy':'golf laugh'],
    [22,rain?'music nod':'guitar'],[34,rain?'cheer wave':'call wave'],
    [33,'letter parcel'],[18,rain?'cake tea':'icecream'],[30,rain?'thanks':atHome?'novel':'booking']
  ];
  if(lunch||h===19)leisure.push([18,'sushi'],[31,rain?'salmon':'udon']);
  if(h>=17&&!rain)leisure.push([16,'telescope']);
  if(morning||h>=21)leisure.push([20,'yawn tea']);
  if(h===21)leisure.splice(0,leisure.length,[16,'tea yawn'],[33,'album'],[21,rain?'music':'telescope']);
  // Each visit to a hobby has a beginning, a long middle and a payoff.
  // Durations are seconds on the room clock, including time spent away.
  function projects(){
    const worktime=()=>65+Math.floor(rand()*56);
    const menu=atHome?[
      rain?['yarn knit bunny hug',[12,worktime(),15,24],'お耳までふわふわ！']
          :['grind drip brew',[17,worktime(),25],'いい香りだね'],
      rain?['bowl mix cookies bite',[16,worktime(),20,15],'ひとつもらっていい？']
          :['rice shape onigiri bite',[16,worktime(),20,15],'おなかすいた〜'],
      rain?['game win',[worktime(),12],'次は僕も混ぜて！']
          :['novel tea',[worktime(),25],'どんな本を読んでたの？'],
      rain?['cocoa cat',[23,worktime()],'仲良しだね']
          :['popcorn album',[23,worktime()],'旅の写真、見せて！'],
      [rain?'reach hair tea':'reach brush tea',[12,48,32],morning?'おはよう！':'のんびりしよう']
    ]:[
      rain?['paper fold crane plane',[12,worktime(),19,14],'お手紙も飛ばせる？']
          :['laptop typing meeting break',[12,worktime(),19,14],'お仕事おつかれさま！'],
      rain?['pot plant sprinkle bloom',[14,worktime(),19,26],'窓辺に飾ろう！']
          :['guidebook route booking dslr',[14,54,worktime(),14],'旅先から手紙ちょうだいね'],
      rain?['pencil rainbow',[worktime(),24],'虹の下で撮りたいな']
          :['lens dslr album',[20,worktime(),24],'今日の一枚、見せて！'],
      rain?['umbrella binoculars duck',[14,60,26],'雨宿りしていってね']
          :['clubs polish score',[24,worktime(),25],'次のゴルフはいつ？'],
      [rain?'crepe tea':'burger tea',[48,32],'僕もおやつにしよっ']
    ];
    const day=Math.floor((epoch+54)/144),slot=(epoch+54)%144;
    // Rotate through the projects, with a different starting point each day.
    const first=(day+slot*2)%menu.length;
    const pairOfProjects=[menu[first],menu[(first+1)%menu.length]];
    // Early mornings start with getting ready. Save the movie snacks for evening.
    if(h===5||h===6){
      const snacks=pairOfProjects.indexOf(menu[3]);
      if(!rain&&snacks>=0)pairOfProjects[snacks]=menu[1];
      if(slot%3===0)pairOfProjects[0]=menu[4];
    }
    if(h>=6&&(slot+day)%17===0){
      pairOfProjects[slot%2]=['doze nap yawn',[15,150+Math.floor(rand()*61),12],'おかえり、夢の国から'];
    }
    return pairOfProjects;
  }
  function spendTime([poses,durations,response]){
    const keys=poses.split(' '),sleeping=keys.includes('nap');
    const x=sleeping?33:peeking&&friend.t<peekDuration?31:pick([26,29,31]);
    travel(friend,x,4);
    keys.forEach((k,i)=>{
      add(friend,k,x,4,durations[i],k==='nap'?'':i===0||i===keys.length-1?'auto':'');
      friend.steps.at(-1).focused=true;
    });
    if(!atHome)return;
    // The postman keeps his own schedule, leaving space and quiet on the rug.
    const calm=holidayHours(h)?['read','tea','idle']:atHome?['read','sketch','photos','tea','music']:['write','map','letter','tea','sort'];
    let last;
    while(pet.t<friend.t){
      const pose=pick(calm.filter(k=>k!==last));
      last=pose;
      const dest=pick([61,68,76]);
      if(friend.t-pet.t<12){hold(pet,friend.t);break}
      travel(pet,dest,5);
      const duration=Math.min(friend.t-pet.t,(sleeping?42:20)+rand()*28);
      add(pet,pose,dest,5,duration,!sleeping&&rand()<.22?'auto':'');
    }
    travel(pet,59,4,'side',2);
    add(pet,'wave',59,4,6,response);
    // Occasionally answer the postman, still holding the finished piece.
    const replies={
      hug:'抱っこしてみる？',brew:'しし丸の分もあるよ',bite:rain?'星をひとつどうぞ':'大きい方どうぞ',
      win:'じゃあ次、交代ね',cat:'ひざから降りないの',album:'この写真、気に入ってるんだ',
      plane:'切手も貼ってね',break:'少し休もうか',bloom:'お水、当番ね',dslr:'絵はがきにしようか',
      rainbow:'次はふたりも描くね',score:'週末、晴れるといいな',
      duck:'この子も一緒ね',binoculars:'まだ探してる…',yawn:'今、何時…？'
    };
    const lastPose=keys.at(-1),reply=replies[lastPose];
    add(friend,lastPose,x,4,8,reply&&rand()<.55?'>'+reply:'');
  }
  function choose(who,menu){
    // Time since last visit builds priority. A small bias keeps each day different.
    let best,score=-Infinity;
    for(const job of menu){
      const age=who.t-(who.last.get(job)??-rand()*55);
      const weight=age+rand()*23-(Math.abs(who.x-job[0])<5?26:0);
      if(weight>score){score=weight;best=job}
    }
    who.last.set(best,who.t);
    return best;
  }
  function task(who,menu){
    const [x,first,to,second,mode]=choose(who,menu);
    function perform(at,poses,how){
      // Leave the sightline to the window clear for the first visit.
      if(peeking&&who.t<peekDuration)at=Math.max(at,who===pet?50:29);
      const back=at>=70||at<20;
      travel(who,at,back?12:4,how);
      for(const k of poses.split(' ')){
        const secs=k==='sleep'?17:['game','read','movie','sketch','guitar'].includes(k)?10+rand()*6:3.6+rand()*(who===pet?2.4:4.6);
        add(who,k,at,who.y,secs,rand()<.34?'auto':'');
      }
    }
    perform(x,first);
    if(to)perform(to,second,mode);
  }
  function hold(who,until){
    if(who.t>=until)return;
    const k=who.steps.at(-1)?.k;
    add(who,who===pet?(k==='sleep'?'sleep':'idle'):'album',who.x,who.y,until-who.t);
  }
  const meet=[
    ['wave','camera','ここで撮って！','はい、チーズ！','salute','album','いい顔してる！'],
    ['tea','tea','お茶にしようか','ひと息つこう','tea',rain?'cake':'icecream','半分こしよう！'],
    ['letter','parcel','お届けものです！','待ってたよ！','wave',rain?'happy':'laugh',rain?'うれしうれし♪':'あはははは！'],
    ['stretch',rain?'music':'guitar','この曲、知ってる？','一緒に歌おう♪','wave',rain?'cheer':'laugh','もう一回！']
  ];
  if(atHome){
    meet.splice(0,meet.length,
      ['wave','camera','ここで撮って！','はい、チーズ！','photos','album','この写真、好き！'],
      ['tea','tea','ひと息つこうか','うん、のんびりしよ','tea','tea','ほっとするね'],
      morning?['pancake',rain?'happy':'laugh','焼けたよ！','いいにおい！','toast','tea','いただきます！']
        :['guitar',rain?'music':'guitar','一緒に歌おう！','いいよ♪','music',rain?'cheer':'laugh','もう一曲！']);
    if(!morning)meet.push(['movie','album','映画、観ようよ','何にする？','star',rain?'cake':'icecream','おやつもあるよ！']);
  }
  if(holidayHours(h)){
    meet.splice(0,meet.length,
      ['tea','tea','お茶、もう一杯どう？','いただきます！','tea','tea','あったまるね'],
      ['read','album','何を見てるの？','去年の写真だよ','wave','album','この日、楽しかったね'],
      ['wave','camera','晴れ着、似合う？','こっち向いて！','idle','album','いい顔だね']);
  }
  if(lunch&&!atHome)meet.push(['bento',rain?'salmon':'udon','おなかすいたね',rain?'炙りサーモンマヨ':'丸亀行きたい','eat','sushi','いただきます！']);
  if(!atHome){
    add(pet,'away',103,6,600);
    if(pair){
      const hobbies=projects();
      while(friend.t<600){
        if(hobbies.length&&friend.t<350)spendTime(hobbies.shift());
        else task(friend,leisure);
      }
    }
  }else if(h>=22||h<5){
    while(pet.t<600){
      const reading=h===22&&epoch%6<2;
      const duration=40+rand()*38;
      add(pet,reading?'book':pick(['pillow','moon','quilt','pajama']),58,5,duration);
      if(pair)add(friend,reading?'album':'bed',29,5,duration);
    }
  }else{
    const hobbies=pair?projects():[];
    const starts=pair?[rand()<.5?0:35,245+rand()*50]:[];
    let previous;
    while(pet.t<600){
      if(hobbies.length&&pet.t>=starts[0]&&pet.t<365){
        spendTime(hobbies.shift());
        starts.shift();
        continue;
      }
      const until=pet.t+34+rand()*24;
      while(pet.t<until)task(pet,activities);
      if(!pair)continue;
      while(friend.t<pet.t-9)task(friend,leisure);
      const at=Math.max(pet.t,friend.t);
      hold(pet,at);hold(friend,at);
      // Respond to the last activity instead of asking both actors to mirror one another.
      const recent=pet.steps.slice(-4).map(s=>s.k);
      const invite=recent.includes('stack')?meet[2]:recent.includes('sweep')?meet[1]:null;
      const scene=invite&&invite!==previous?invite:pick(meet.filter(m=>m!==previous));previous=scene;
      const [p,g,question,reply,p2,g2,end]=scene;
      travel(pet,55,4,'side',2.2);travel(friend,32,4,'side',2.2);
      add(pet,p,55,4,5.8,question);add(friend,g,32,4,5.8,'>'+reply);
      add(pet,p2,55,4,4.6);add(friend,g2,32,4,4.6,end);
    }
  }
  return [pet.steps,friend.steps];
}
const home={key:'',tracks:[],current:[],visible:true,walking:false};
function homeClock(now){
  const m=Math.floor(now/60000)+540;
  if(home.minute===m)return;
  home.minute=m;
  const c=$('.homeClock');
  c.style.setProperty('--hour',(m%720)*.5+'deg');
  c.style.setProperty('--minute',(m%60)*6+'deg');
}
function homeEffect(step,age,guest){
  if(!motionOK()||age>1)return;
  const {x,k}=step,r=$('#room');
  function fly(el,frames,duration,delay=0){
    el.className='homeFly';el.setAttribute('aria-hidden','true');
    r.append(el);
    el.animate(frames,{duration,delay,fill:'both',easing:'ease-in-out'}).onfinish=()=>el.remove();
  }
  if(k==='post'){
    const e=document.createElement('i');
    fly(e,[{left:x+'%',top:'60%',rotate:'-14deg',opacity:0},{left:'86%',top:'37%',rotate:'12deg',opacity:1},{left:'93%',top:'34%',scale:.15,opacity:0}],1400,950);
  }
  if(k==='camera'||k==='photos'){
    const shots=photos.filter(p=>!p.deleted&&!p.busy&&thumbOf(p)!==blank);
    if(!shots.length)return;
    // Keep the whole flight below the faces, on the open side of the photographer.
    const duration=Math.min(5200,(step.end-step.start-age)*1000-450);
    if(duration<900||r.querySelector('img.homeFly'))return;
    const print=document.createElement('img');
    print.src=thumbOf(shots[Math.floor(Date.now()/60000)%shots.length]);
    const other=$(guest?'#roomPet':'#roomCompanion');
    const bounds=r.getBoundingClientRect(),actor=other.getBoundingClientRect();
    const otherX=actor.width?(actor.left+actor.width/2-bounds.left)*100/bounds.width:null;
    const side=x<22?1:x>78?-1:otherX!==null?(otherX<x?1:-1):x<50?-1:1;
    const rest={left:(x+side*15-5)+'%',top:'60%',rotate:side*7+'deg'};
    fly(print,[{left:(x-5)+'%',top:'57%',scale:.28,opacity:0},
      {...rest,scale:1,opacity:1,offset:.22},
      {...rest,scale:1,opacity:1,offset:.87},
      {...rest,scale:.92,opacity:0}],duration,400);
  }
}
function homeRender(step,id,t){
  const guest=id===1,el=$(guest?'#roomCompanion':'#roomPet'),img=el.querySelector('img');
  const {k,start,end,x,y,moving,from,depth}=step;
  const age=t-start,progress=age/(end-start),walk=moving&&motionOK();
  const changed=home.current[id]!==step;
  if(changed){
    home.current[id]=step;
    delete el.dataset.path;
    if(guest){
      dressCompanion(img,k,tokyoHour());
      quietCompanion();
    }else{
      clearTimeout(roomGo.t);
      roomPose(k==='post'?'letter':k,undefined,true);
      el.classList.toggle('flip',moving&&x<from);
      roomX=x;
    }
    if(step.cameo!==undefined&&life)img.src=life.rare(step.cameo);
    el.dataset.action=k;
    el.classList.toggle('walking',walk);
    el.style.transitionDuration='0s';
    homeEffect(step,age,guest);
  }
  // Follow the ground plane, including on resume halfway through a walk.
  const f=walk?progress:1;
  const set=(xx,yy)=>{
    if(guest&&$('#room').classList.contains('away'))xx=Math.min(xx,26);
    el.style.left=(xx-(guest?13.5:0))+'%';
    el.style.bottom=yy+'%';
    el.style.scale=1-(yy-4)*.017;
  };
  if(walk){
    if(el.dataset.path!==String(start)){
      el.dataset.path=start;
      set(from+(x-from)*f,depth+(y-depth)*f);
      void el.offsetWidth;
      el.style.transitionDuration=(end-t)+'s';
      set(x,y);
    }
    if(k==='side'||k==='walk'){
      const phase=Math.floor(age*6)%4;
      const frame=guest?(phase%2?1:x<from?0:2):[0,1,2,1][phase];
      const h=tokyoHour();
      const src=guest?companionSprite('step'+frame,h)
        :holidayHours(h)?roomSprite('side',h)+'.webp':(onDuty(h)?'bg/home/':'room-poses/lounge/')+'step'+frame+'.webp';
      if(!guest)showPetImage(src);
      else if(img.getAttribute('src')!==src)img.src=src;
    }
    if(!guest)roomBubbleFit();
  }else if(changed){
    set(x,y);
  }
  const reply=step.line.startsWith('>');
  const delay=reply?2.95:.4;
  if(step.line&&age>=delay&&age<delay+.65&&home.spoken[id]!==step){
    home.spoken[id]=step;
    if(!$('#roomBubble').hidden||!$('#roomCompanion .roomBubble').hidden)return;
    if(guest)companionSay(step.line==='auto'?null:step.line.replace(/^>/,''));
    else roomSay(step.line==='auto'?rp(!onDuty(tokyoHour())&&loungeLines[k]||ROOM_LINES[k]):step.line,2200);
  }
}
function homeSky(){return roomSnow||roomSky.visit?'snow':visitor===visitors.rain?'rain':visitor?'clear':'solo'}
function homeKey(epoch){return epoch+homeSky()}
function roomAct(){
  $("#room").classList.toggle("busy",roomBusy);
  if(document.hidden||dlg.open||$('#briefing')||$('#splash'))return;
  windowPeek(Date.now());
  setDeliveryAway(onDuty(tokyoHour()));
  if(roomBusy){
    life?.endCare();
    // A tap or photo notification can span a shift boundary.
    if(visitor){
      const img=$('#roomCompanion img');
      dressCompanion(img,img.dataset.pose,tokyoHour());
    }
    const wrap=$('#roomPetImg'),src=roomSprite(wrap.dataset.pose,tokyoHour())+'.webp';
    showPetImage(src);
    return;
  }

  const now=Date.now(),epoch=Math.floor(now/600000),t=now/1000-epoch*600;
  const key=homeKey(epoch);
  homeClock(now);
  if(home.key!==key){
    quietCompanion();$('#roomBubble').hidden=true;
    home.key=key;
    const hour=tokyoHour();
    home.tracks=planHome(epoch,hour,homeSky());
    life?.enrich(home.tracks,epoch,hour,homeSky());
    // Only warm up the projects that will actually appear in this time slot.
    for(const pose of new Set(home.tracks[1].map(step=>step.k)))
      new Image().src=companionSprite(pose,hour);
    home.current=[];home.spoken=[];
  }
  const [lion,guest]=home.tracks.map(track=>track.find(s=>s.end>t));
  const away=onDuty(tokyoHour());
  if(!away){
    if(roomJobs.size&&!roomJobTimer)playRoom();
    if(roomBusy)return;
    homeRender(lion,0,t);
  }
  if(guest)homeRender(guest,1,t);
  if(life){life.remember(home.tracks[1],t,now,homeSky());life.tick();life.care(now,away)}
  home.walking=lion.moving||guest?.moving;
}
// Keep only the latest of each scene while an editor covers the room.
const roomJobs=new Map();
let roomJobTimer,roomLastDelivery='';
function queueRoom(kind,id){
  roomJobs.set(kind,id);
  if(!roomJobTimer)roomJobTimer=setTimeout(playRoom,350);
}
function roomInbox(unread){
  if(!roomStarted)return;
  roomDecor();
  if(!unread.length){roomJobs.delete('receive');return}
  const id=String(unread[unread.length-1].id);
  if(roomLastDelivery===id)return;
  roomLastDelivery=id;
  try{if(localStorage.getItem('shishi-delivered')===id)return}catch{}
  queueRoom('receive',id);
}
function roomActs(){
  if(!roomStarted)return;
  // Catch up on the partner's recent actions once, including after a cold start.
  const key='shishi-room-activity-'+myName;
  let last=0;
  try{last=Number(localStorage.getItem(key))||0}catch{}
  const cutoff=Math.max(last,Date.now()-DAY);
  const fresh=acts.filter(a=>{
    const time=Date.parse(a.created_at);
    return roomSeen?!roomSeen.has(String(a.id))&&time>=cutoff:!!last&&time>cutoff;
  });
  const newest=Date.parse(acts[0]?.created_at);
  if(newest>last)try{localStorage.setItem(key,String(newest))}catch{}
  roomSeen=new Set(acts.map(a=>String(a.id)));
  for(const a of fresh.reverse()){
    if(a.actor===myName)continue;
    if(['add','memo','reaction'].includes(a.kind))queueRoom(a.kind,a.photo_ids?.[0]);
    if(a.kind==='letter'){clearTimeout(mailT);mailT=setTimeout(loadLetters,500)}
  }
}
function playRoom(){
  roomJobTimer=null;
  if(onDuty(tokyoHour())||!roomJobs.size||$('#room').classList.contains('away'))return;
  const rect=$('#room').getBoundingClientRect();
  if(document.hidden||rect.bottom<rect.height*.8||rect.top>innerHeight-rect.height*.8)return;
  if(roomBusy||dlg.open||$('#room').matches('.showtime')||life?.dialog.open||$('#askd').open||$('#splash')||$('#briefing')){
    roomJobTimer=setTimeout(playRoom,600);return;
  }
  const [kind,id]=roomJobs.entries().next().value;
  roomJobs.delete(kind);
  const pet=$('#roomPet'),gift=$('#roomGift'),post=$('.redPost');
  const photo=photos.find(p=>String(p.id)===String(id));
  const pause=(ms,fn)=>setTimeout(fn,motionOK()?ms:0);
  roomBusy=true;
  if(!onDuty(tokyoHour())){
    if(kind==='receive'){
      try{localStorage.setItem('shishi-delivered',id)}catch{}
      post.classList.add('posting');
    }
    if(tokyoHour()>=5&&tokyoHour()<22){
      const [pose,line]=({
        add:['photos','この一枚、好き！'],memo:['sketch','ひとこと、いいね！'],
        send:['wave','お返事、楽しみだね'],receive:['wave','おてがみが届いたよ！'],
        anniversary:['cake','ふたりの記念日、おめでとう！']
      })[kind]||['star','うれしいな！'];
      roomPose(pose);roomSay(line,2600);roomHearts();
    }
  }else if(kind==='add'){
    roomGo(44,.85,'box');
    roomSay('新しい写真、見せて！',1600);
    if(photo){gift.innerHTML=`<img src="${esc(thumbOf(photo))}" alt="">`;gift.hidden=false}
    setTimeout(()=>{roomPose('letter');roomHearts();roomSay('ふたりのアルバムにしまうね',1800)},1550);
  }else if(kind==='memo'){
    roomGo(51,.8);roomSay('ひとこと、書きとめておくね',3000);
    pause(850,()=>roomPose('write'));
  }else if(kind==='send'){
    roomGo(54,.7,'letter');roomSay('かばんに入れて…',1250);
    setTimeout(()=>{if(!onDuty(tokyoHour()))return;roomGo(44,1.6,'sack');roomSay('配達にいってきます！',1900)},1300);
  }else if(kind==='receive'){
    try{localStorage.setItem('shishi-delivered',id)}catch{}
    roomGo(80,1.35,'letter');roomSay('おてがみが届いたよ！',3100);
    pause(1400,()=>{
      roomPose('salute');
      post.classList.add('posting');
    });
  }else if(kind==='reaction'){
    roomPose('wave');roomHearts();roomSay('気持ち、届いたよ！',2600);
    if(motionOK())pet.animate([{translate:'0 0'},{translate:'0 -9px'},{translate:'0 0'}],{duration:480,iterations:2,easing:'ease-in-out'});
  }else{
    roomPose('wave');roomHearts();
    roomSay(kind==='anniversary'?'ふたりの記念日、おめでとう！':'お部屋に明かりが増えたよ！',3100);
  }
  roomJobTimer=setTimeout(()=>{
    gift.hidden=true;gift.replaceChildren();post.classList.remove('posting');
    roomRest();roomBusy=false;roomWall();playRoom();
  },3500);
}
function roomRest(){
  const [,tasks,trips]=roomShift();
  roomPose(trips.length?'idle':tasks[0]);
}
function roomVisit(x,pose,line){
  if(roomBusy||dlg.open)return;
  roomBusy=true;
  roomGo(x,1.15);
  setTimeout(()=>{
    roomPose(pose);roomSay(line,2900);
    setTimeout(()=>{roomBusy=false;roomRest()},3100);
  },motionOK()?1200:0);
}
function roomStart(){
  const r=$('#room');
  if(!r)return;
  if(roomStarted)return;roomStarted=true;r.hidden=false;
  roomPose(roomShift()[1][0]);scheduleAlbumDay();
  life=window.createRoomLife?.({
    esc,motion:motionOK,canTend:()=>home.visible&&!roomBusy&&!dlg.open&&!$('#splash')&&!$('#briefing'),away:deliverySlot,coinBucket:sb.storage.from(BUCKET),
    profile:()=>profile,sync:syncProfile,name:()=>myName,notifyRoomChange,
    partner:()=>acts.find(a=>a.actor&&a.actor!=='だれか'&&a.actor!==myName)?.actor||letters.find(l=>l.sender&&l.sender!==myName)?.sender,
    photos:()=>photos.filter(p=>!p.deleted&&!p.letterOnly&&!p.busy&&!isDraft(p)&&!p.queued),
    guest:()=>home.current[1],weather:()=>roomWx,
    shelfBody
  });
  setDeliveryAway(onDuty(tokyoHour()));
  try{roomSky();roomWall();roomWeather()}catch(e){}
  setInterval(()=>{if(!document.hidden)roomWeather()},60000);
  window.addEventListener('online',roomWeather);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden){roomSky();roomWeather()}
  });
  const resume=()=>{
    if(roomJobs.size&&!roomJobTimer)roomJobTimer=setTimeout(playRoom,100);
  };
  document.addEventListener('visibilitychange',resume);
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{
      home.visible=entry.isIntersecting;
      if(home.visible){home.current=[];resume();roomAct()}
    },{threshold:[0,.8,1]}).observe(r);
  }else window.addEventListener('scroll',resume,{passive:true});
  window.addEventListener('resize',roomBubbleFit);
  const prePoses=()=>{
    if(!peekSheet.src)peekSheet.src='bg/home/peek.webp';
    [...Object.values(ROOM_POSES),...Array.from({length:9},(_,i)=>'bg/home/step'+i)].forEach(id=>{const i=new Image();i.src=id+'.webp'});
  };
  if(window.requestIdleCallback)requestIdleCallback(prePoses,{timeout:5000});else setTimeout(prePoses,3000);
  let timer;
  const loop=()=>{
    clearTimeout(timer);
    if(document.hidden){home.current=[];return}
    const peekMotion=!r.querySelector('.winPeek').hidden&&peekVisit?.rise<1&&motionOK();
    timer=setTimeout(loop,!home.visible||dlg.open?1000:peekMotion?50:home.walking?80:300);
    if(life?.dialog.open)life.tick();
    if(home.visible){
      if(!home.lastWall||Math.abs(Date.now()-home.lastWall)>5000){
        home.lastWall=Date.now();roomSky();roomWall();
      }
      roomAct();
    }
  };
  afterLaunch(()=>{
    document.addEventListener('visibilitychange',loop);
    window.addEventListener('pageshow',loop);
    loop();
  },100);
  r.addEventListener('click',e=>{
    if(e.target.closest('#roomCompanion'))return companionSay();
    if(e.target.closest('.redPost'))return $('#boxBtn').click();
    if(r.matches('.away'))return;
    if(tokyoHour()>=22||tokyoHour()<5)return;
    if(e.target.closest('.viewOutside')){
      const sky=r.classList.contains('wx-cloud')?'くもり':r.classList.contains('wx-pcloud')?'晴れ時々くもり':roomWx?WXN[wxName(roomWx.code)]:'';
      const line=roomWx?'東京は'+sky+'、'+Math.round(roomWx.temp)+'℃だよ':r.classList.contains('night')?'お月さまも夜ふかし中だね':r.classList.contains('evening')?'空がぼくのたてがみ色だ！':'丘の向こうまで見えるよ！';
      return roomVisit(44,'wave',line);
    }
    if(holidayHours(tokyoHour()))return roomVisit(55,'wave',jstNow().getUTCMonth()===0?'今年もよろしくね！':'今年もあと少しだね');
    if(!onDuty(tokyoHour())){
      const [pose,line]=rp(tokyoHour()<8?[['pancake','一緒に朝ごはん！'],['wave','おはよう！']]:[['game','一緒に遊ぼ！'],['photos','この日、覚えてる？'],['star','おかえり！']]);
      return roomVisit(55,pose,line);
    }
    if(e.target.closest('.sortMail'))return roomVisit(76,'sort','おてがみ、ひとつずつ仕分け中');
    if(roomBusy||dlg.open)return;roomBusy=true;roomPose(rp(['wave','wave','salute']));roomHearts();roomSay(rp(['いらっしゃいませ！','ありがとうございます！','おつかれさまです']),2400);setTimeout(()=>{roomBusy=false;roomRest()},1900)})
}

// Stable pages, including when the project limits the number of rows per response.
async function pages(query){
  const data=[];
  for(;;){
    const batch=await query().order('id').range(data.length,data.length+499);
    chk(batch);
    if(!batch.data.length)return {data};
    data.push(...batch.data);
    if(batch.count!=null&&data.length>=batch.count)return {data};
  }
  return {data};
}
const relatedLetters=async id=>(await pages(()=>sb.from('letters').select('id').eq('photo_id',id))).data;
const inkPaths=l=>[l.msg_img,l.crop?.fimg,l.crop?.sticky?.img];
async function discard(path){
  for(let attempt=0;attempt<3;attempt++){
    try{await assets.delete(path);return}catch{await new Promise(r=>setTimeout(r,500*(attempt+1)))}
  }
  toast('画像の整理が完了しませんでした',3200);
}
async function releaseInk(path){
  if(path.startsWith('blob:')){URL.revokeObjectURL(path);return}
  try{
    const rows=await pages(()=>sb.from('letters').select('id,msg_img,crop'));
    if(rows.data.some(l=>inkPaths(l).includes(path)))return;
    const refs=await sb.from('photos').select('id').eq('memo_img',path).limit(1);
    if(!refs.error&&refs.data?.length===0)await discard(path);
  }catch{/* A failed reference check must keep the file. */}
}

const motionOK=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
function pulse(){if(motionOK())navigator.vibrate?.(9)}
function liftCard(id){
  const from=document.querySelector('#main .cheki[data-id="'+CSS.escape(String(id))+'"]');
  const to=sheet.querySelector('.cheki');
  if(!from||!to||!motionOK())return;
  const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
  if(!b.width||a.bottom<0||a.top>innerHeight)return;
  const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2;
  to.animate([{translate:x+'px '+y+'px',scale:String(a.width/b.width),opacity:.45},{translate:'0 0',scale:'1',opacity:1}],{duration:310,easing:'cubic-bezier(.2,.8,.25,1)'});
}

// Compose the front locally, without sending any photos to a rendering service.
async function printCard(p){
  await ensureUrls([p.asset,p.memoImg,p.sticky?.img]);
  async function image(src){
    if(!src||src===blank)throw Error('missing image');
    const im=new Image();im.crossOrigin='anonymous';im.src=src;await im.decode();return im;
  }
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=1318;canvas.height=2138;
  const scale=canvas.width/1000;
  ctx.scale(scale,scale);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,1000,1623);
  const photo=await image(srcOf(p)),c=cropOf(p),w=861,h=1201;
  const z=Math.max(w/photo.width,h/photo.height)*c.z,sw=w/z,sh=h/z;
  ctx.drawImage(photo,(photo.width-sw)*c.x/100,(photo.height-sh)*c.y/100,sw,sh,69.5,134,w,h);
  ctx.drawImage(await image('frame.webp'),0,0,1000,2138/scale);
  async function write(text,color,size,x,y,width){
    const font=size+'px zatsuA,zatsuB,Yomogi,sans-serif';
    await document.fonts.load(font,text);
    ctx.font=font;ctx.fillStyle=ctx.strokeStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.lineWidth=size*.033;ctx.strokeText(text,x,y,width);ctx.fillText(text,x,y,width);
  }
  await write(penDate(p.date),'#0a0a0b',62,500,74,770);
  if(p.memoImg)ctx.drawImage(await image(blobUrl(p.memoImg)),50,1401,900,200);
  else if(p.memo)await write(p.memo,INK_FG[p.ink]||INK_FG.k,Math.min(104,830/[...p.memo].length),500,1501,830);
  for(const s of p.stickers||[]){
    const file=stkFile(s.s);if(!file)continue;
    const im=await image(file),width=Math.max(8,Math.min(70,+s.w||26))*10,height=width*im.height/im.width;
    ctx.save();ctx.translate((+s.x||50)*10,(+s.y||50)*16.22);ctx.rotate((+s.r||0)*Math.PI/180);
    ctx.drawImage(im,-width/2,-height/2,width,height);ctx.restore();
  }
  if(p.sticky){
    const s=p.sticky;ctx.save();ctx.translate(660,1140);ctx.rotate(-.09);
    ctx.fillStyle='#fff1af';ctx.fillRect(-280,-180,560,360);
    if(s.img)ctx.drawImage(await image(blobUrl(s.img)),-215,-172,430,344);
    else{
      const lines=wrapMsg(s.t||'');
      for(const [i,line] of lines.entries())await write(line,INK_FG[s.ink]||INK_FG.k,Math.min(48,300/lines.length),0,(i-(lines.length-1)/2)*Math.min(60,305/lines.length),510);
    }
    ctx.restore();
  }
  const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
  if(!blob)throw Error('export');
  return new File([blob],'ししログ_'+p.date+'.png',{type:'image/png'});
}

const threadId=l=>String(l.crop?.thread||l.id);
const conversation=l=>letters.filter(x=>threadId(x)===threadId(l)&&(forMe(x)?arrived(x)&&!x.hide_receiver:!x.hide_sender)).reverse();
function packInk(lines){
  const count=lines.reduce((n,s)=>n+s.length,0),step=Math.max(1,Math.ceil(count/1100));
  if(lines.length>400)return null;
  return lines.map(s=>s.filter((_,i)=>i%step===0||i===s.length-1).map(pt=>pt.map(n=>Math.round(n*1000)/1000)));
}
function replayInk(l){
  const c=l.crop||{},s=c.sticky;
  const parts=[[c.trace,c.fi,222],[c.rearTrace,l.ink,800],[s?.trace,s?.ink,800]].filter(([a])=>a?.length);
  const pad=$('#replayPad');let i=0;
  function begin(){
    const [lines,ink,h]=parts[i++];pad.width=1000;pad.height=h;
    const start=performance.now(),n=lines.reduce((a,b)=>a+b.length,0);
    function frame(now){
      if(!pad.isConnected)return;
      const end=Math.ceil(n*Math.min(1,(now-start)/Math.min(5200,900+n*6)));
      let left=end;
      const partial=[];
      for(const line of lines){if(left<=0)break;partial.push(line.slice(0,left));left-=line.length}
      drawInk(pad,1000,h,INK_FG[ink]||INK_FG.k,partial);
      if(end<n)requestAnimationFrame(frame);
      else if(i<parts.length)setTimeout(()=>{if(pad.isConnected)begin()},850);
    }
    requestAnimationFrame(frame);
  }
  begin();
}
function letterTools(l,fresh){
  const flip=$('#flip');flip.dataset.id=l.id;
  if(fresh&&motionOK()){
    pulse();
    const sleeve=document.createElement('span');
    sleeve.className='mailSleeve';sleeve.setAttribute('aria-hidden','true');
    sleeve.innerHTML=postalSeal;flip.append(sleeve);
    sleeve.animate([{transform:'translateY(0)'},{transform:'translateY(125%)',opacity:0}],{delay:110,duration:480,easing:'ease-in',fill:'forwards'}).onfinish=()=>sleeve.remove();
  }
  const tools=document.createElement('button');tools.className='btn';tools.textContent='その他';
  sheet.querySelector('.readHead').append(tools);
  if(!letterPhoto(l)&&conversation(l).length<2&&!l.crop?.rearTrace&&!l.crop?.trace&&!l.crop?.sticky?.trace)tools.remove();
  tools.onclick=async()=>{
    const c=l.crop||{},list=conversation(l),options=[];
    if(letterPhoto(l))options.push({k:'save',label:'おもてを画像で保存'});
    if(list.length>1)options.push({k:'history',label:'返事の履歴'});
    if([c.trace,c.rearTrace,c.sticky?.trace].some(t=>t?.length))options.push({k:'pen',label:'手書きを再生'});
    const k=await ask('おてがみ','',options);
    if(k==='save')savePhotos([letterCard(l)],true);
    if(k==='history'||k==='pen')showExtras(l,k);
  };
}
let showExtras=navWrap('showExtras',(l,k)=>{
  const rows=conversation(l),unread=new Set(waiting().map(x=>x.id));
  room(0);
  sheet.innerHTML='<section class="duo mailHistory"><h3>'+(k==='pen'?'手書きを再生':'ふたりのやりとり')+'</h3>'+
    (k==='pen'?'<canvas id="replayPad"></canvas><button class="btn" id="again">もう一度</button>':
    rows.map(x=>'<button class="historyRow" data-mine="'+(x.sender===myName)+'" data-open-l="'+esc(x.id)+'"><b>'+esc(x.sender)+'</b><small>'+esc(mailDate(x))+'</small><span>'+esc(unread.has(x.id)?'未開封':x.crop?.sticky?.t||(x.crop?.sticky?.img?'手書きの返事':x.msg||(x.msg_img?'手書きのひとこと':x.crop?.fm||'チェキ')))+'</span></button>').join(''))+
    '<button class="btn" data-a="back">戻る</button></section>';
  if(k==='pen'){replayInk(l);$('#again').onclick=()=>showExtras(l,k)}
});

// Only a date and each person's latest choice live in the shared account.
let profile={};
function anniversary(){
  const since=profile.shishiSince;
  if(!since||since>=today()||since.slice(5)!==today().slice(5))return;
  queueRoom('anniversary');
}
async function syncProfile(patch){
  const r=patch?await sb.auth.updateUser({data:patch}):await sb.auth.getUser();
  chk(r);profile=r.data.user.user_metadata||{};roomDecor();
}
const yearNow=()=>today().slice(0,4);
const bestKey=()=> 'shishiPick_'+encodeURIComponent(myName);
const duoThumb=p=>'<img loading="lazy" alt="'+esc(p.date)+'" src="'+esc(thumbOf(p))+'">';
const duoButton=(key,label)=>'<button class="btn" data-duo="'+key+'">'+label+'</button>';
let showDuo=navWrap('showDuo',(page='home')=>{
  const year=yearNow(),pool=photos.filter(p=>p.date?.startsWith(year+'-')).sort(byOrder);
  const since=profile.shishiSince;
  const days=since?Math.floor((Date.parse(today())-Date.parse(since))/DAY)+1:0;
  room(0);
  let body='';
  if(page==='home'){
    const picks=Object.entries(profile).filter(([k,v])=>k.startsWith('shishiPick_')&&v?.year===year);
    body='<div class="duoHero"><img src="mascot.webp" alt=""><div><small>ふたりの記録</small><h3>'+(days?'一緒に '+days.toLocaleString()+' 日目':'はじまりの日')+'</h3>'+
      duoButton('date',days?esc(since.replaceAll('-','.'))+' から ›':'交際開始日を設定 ›')+'</div></div>'+
      duoButton('map','思い出マップ　›')+
      duoButton('year',year+' 年のししログ　'+pool.length+' 枚 ›')+
      '<h4>ふたりのベストチェキ</h4><div class="picks">'+
      picks.map(([,v])=>{
        const p=pool.find(p=>p.id===v.photo);
        return p?'<button data-op="'+esc(p.id)+'">'+duoThumb(p)+esc(v.name)+'</button>':'';
      }).join('')+'</div>'+duoButton('pick',profile[bestKey()]?.year===year?'選び直す':'今年の1枚を選ぶ');
  }else if(page==='date'){
    body='<h3>交際開始日</h3><p>この日を1日目としてふたりに表示します。</p><input type="date" id="sinceDate" max="'+today()+'" value="'+esc(since||'')+'">'+duoButton('set','保存');
  }else if(page==='pick'){
    body='<h3>今年の1枚を選ぶ</h3><div class="duoGrid">'+pool.map(p=>'<button data-choice="'+esc(p.id)+'">'+duoThumb(p)+'</button>').join('')+'</div>';
    if(!pool.length)body+='<p>今年の写真がまだありません</p>';
  }else if(page==='map'){
    body=`<h3>思い出マップ</h3><div id="mapBody"></div><small>地形・境界 Natural Earth ／ 地名 気象庁「予報区等の一覧」を加工</small>`;
  }else{
    const dates=new Set(pool.map(p=>p.date)),months=new Set(pool.map(p=>+p.date.slice(5,7)));
    body='<h3>'+year+' 年のししログ</h3><p>写真を撮った日 '+dates.size+' 日　合計 '+pool.length+' 枚</p>'+
      Array.from(months,m=>{
        const list=pool.filter(p=>+p.date.slice(5,7)===m);
        return '<div class="yearLine"><span>'+m+'月</span><div>'+list.slice(0,3).map(p=>'<button data-op="'+esc(p.id)+'">'+duoThumb(p)+'</button>').join('')+'</div><b>'+list.length+'枚</b></div>';
      }).join('');
  }
  sheet.innerHTML='<section class="act duo">'+body+(page==='home'?'<button class="btn" data-a="back">閉じる</button>':duoButton('home','戻る'))+'</section>';
  sheet.scrollTop=0;
  if(page==='map')updateMap();
});
sheet.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-duo],[data-choice]');if(!btn)return;
  const {duo,choice:pick}=btn.dataset;
  btn.disabled=true;
  try{
    if(duo==='set'||pick){
      const d=$('#sinceDate')?.value;
      if(!pick&&(!d||d>today()))return toast('今日までの日付を選んでください',2500);
      if(pick&&!await ask('今年の1枚にしますか？','ふたりの記録に表示されます。',[{k:'ok',label:'決定',cls:'pri'}]))return;
      await syncProfile(pick?{[bestKey()]:{year:yearNow(),photo:pick,name:myName}}:{shishiSince:d});
      if(btn.isConnected)showDuo();
    }else{
      if(duo==='pick'&&!myName)return toast('先に名前を設定してください',2500);
      if(duo==='home')try{await syncProfile()}catch{toast('端末にある記録を表示します',2400)}
      if(btn.isConnected)showDuo(duo);
    }
  }catch{toast('保存できませんでした。通信を確認してください',3200)}
  finally{btn.disabled=false}
});
async function updateMap(){
  const body=$('#mapBody');
  const entries=photos.map(p=>({id:p.id,asset:p.asset,date:p.date,geo:p.geo,tags:p.tags,memo:p.memo,thumb:thumbOf(p),url:srcOf(p)}));
  const signature=JSON.stringify(entries);
  if(body.mapKey===signature)return;
  body.mapKey=signature;
  const root=document.createElement('div');
  root.className='mapContents';
  root.innerHTML='<canvas id="atlas" width="900" height="700" hidden aria-label="思い出マップ"></canvas><small class="mapNote">地図を読み込み中…</small><small class="mapProgress"></small><div class="duoGrid" id="near"></div>';
  body.replaceChildren(root);
  try{
    const {renderMap}=await import('./memory-map.js');
    await renderMap(root,entries,readPhotoInfo);
  }catch{body.mapKey=null;root.textContent='地図を読み込めませんでした。もう一度開いてください。'}
}
}
