// Keep recovered metadata on this device. A new path must be checked again.
// Cache a negative result only after a successful read, never on network failure.
const cacheKey='shishi-map-v1';
let checked=new Map();
try{checked=new Map(JSON.parse(localStorage.getItem(cacheKey)||'[]'))}catch{}
function saveChecks(){
  try{localStorage.setItem(cacheKey,JSON.stringify([...checked]))}catch{}
}

// Most resized JPEGs have no metadata. Stop at the start of compressed pixels
// instead of downloading the rest of every image in the album.
function jpegHeaderComplete(bytes){
  if(bytes[0]!==255||bytes[1]!==216)return false;
  let i=2;
  while(i+3<bytes.length&&bytes[i]===255){
    const marker=bytes[i+1];
    if(marker===218||marker===217)return true;
    const length=bytes[i+2]*256+bytes[i+3];
    if(length<2)return false;
    i+=2+length;
  }
  return false;
}
async function recover(photo,readPhotoInfo){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
  try{
    const signal=abort.signal;
    let res=await fetch(photo.url,{signal,headers:{Range:'bytes=0-16383'}});
    if(!res.ok)throw Error();
    let file=await res.blob();
    if(!file.size)throw Error();
    if(res.status===206&&!jpegHeaderComplete(new Uint8Array(await file.arrayBuffer()))){
      res=await fetch(photo.url,{signal});
      if(res.status!==200)throw Error();
      file=await res.blob();
    }
    const [,geo]=await readPhotoInfo(file);
    checked.set(photo.asset,geo);
  }finally{clearTimeout(timer)}
}

// Exact, unambiguous Japanese place names only. Never invent a pin at a centroid.
// A city or prefecture mentioned in text can indicate a region, not a GPS fix.
function placeIndex(regions){
  const names=new Map();
  function add(key,region){
    if(names.has(key)&&names.get(key)!==region)names.set(key,null);
    else names.set(key,region);
  }
  for(const r of regions){
    add(r.name,r);
    add(r.name.replace(/[都府県]$/,''),r);
    for(const city of r.cities){
      add(city,r);
      const stem=city.replace(/[市町村区]$/,'');
      if(stem.length>=3&&/^[一-龯々ヶ]+$/.test(stem))add(stem,r);
    }
  }
  return names;
}
function inferRegion(p,names){
  const matches=new Set();
  for(const value of [...p.tags,p.memo]){
    const text=String(value).normalize('NFKC').trim().replace(/^[#📍]\s*/u,'').replace(/(?:旅行|観光|の旅|へ行った|に行った|にて)[!。]*$/,'');
    const r=names.get(text);
    if(r)matches.add(r);
  }
  return matches.size===1?[...matches][0]:null;
}

async function json(file){
  const response=await fetch(file);
  if(!response.ok)throw Error();
  return response.json();
}
export async function renderMap(root,photos,readPhotoInfo){
  const canvas=root.querySelector('canvas'),near=root.querySelector('.duoGrid'),note=root.querySelector('.mapNote'),progress=root.querySelector('.mapProgress');
  const active=()=>root.isConnected&&root.closest('dialog')?.open;
  const [land,regions]=await Promise.all([json('land.json').catch(()=>[]),json('prefectures.json').catch(()=>[])]);
  if(!active())return;
  const names=placeIndex(regions);
  const assets=new Set(photos.map(p=>p.asset));
  for(const key of checked.keys())if(!assets.has(key))checked.delete(key);
  const missing=photos.filter(p=>!p.geo&&p.asset&&!checked.has(p.asset));
  let errors=0,index=0,done=0;
  function draw(){
    const placed=[],hints=new Set();
    for(const p of photos){
      const geo=p.geo||checked.get(p.asset);
      const area=geo?null:inferRegion(p,names);
      if(area)hints.add(area);
      if(geo||area)placed.push({p,geo,area});
    }
    const count=placed.filter(x=>x.geo).length,unknown=photos.length-placed.length;
    canvas.hidden=!placed.length;
    note.replaceChildren();
    if(placed.length){
      const badge=(kind,label)=>{
        const item=document.createElement('span');item.className=kind;item.textContent=label;note.append(item);
      };
      if(count)badge('gpsCount','GPS '+count+'枚');
      if(hints.size)badge('placeCount','地名から推定 '+(placed.length-count)+'枚');
      if(unknown)badge('unknownCount','場所不明 '+unknown+'枚');
    }else note.textContent='撮影場所を特定できる写真がありません。';
    if(placed.length)plot(canvas,near,placed,land,regions,hints);
    else near.replaceChildren();
  }
  function status(){
    progress.textContent=done<missing.length?'撮影情報を確認中　'+done+' / '+missing.length:
      errors?'確認できなかった写真は次回もう一度調べます。':
      !land.length||!regions.length?'地図データを一部読み込めませんでした。':
      canvas.hidden?'GPSが残っている写真は自動で表示されます。':
      '点'+(note.querySelector('.placeCount')?'や黄色の地域':'')+'をタップすると写真を絞れます。';
  }
  draw();status();
  let added=0;
  async function worker(){
    while(index<missing.length&&active()&&navigator.onLine){
      const p=missing[index++];
      try{
        if(!p.url?.startsWith('http'))throw Error();
        await recover(p,readPhotoInfo);
        if(checked.get(p.asset))added++;
      }catch{errors++}
      done++;
      if(active())status();
    }
  }
  await Promise.all([worker(),worker()]);
  saveChecks();
  if(!active())return;
  if(added)draw();
  if(done<missing.length){errors++;done=missing.length}
  status();
}

function plot(canvas,near,placed,land,regions,hints){
  const ctx=canvas.getContext('2d');
  const xs=[],ys=[];
  for(const {geo} of placed)if(geo){xs.push(geo.lon);ys.push(geo.lat)}
  for(const {bounds:[w,s,e,n]} of hints){xs.push(w,e);ys.push(s,n)}
  const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
  const ratio=Math.max(.28,Math.cos(y*Math.PI/180));
  const scale=Math.min(340,790/((Math.max(...xs)-Math.min(...xs))*ratio),580/(Math.max(...ys)-Math.min(...ys)));
  const X=v=>450+(v-x)*scale*ratio,Y=v=>350-(v-y)*scale;
  function list(items){
    near.replaceChildren(...items.map(({p,area})=>{
      const btn=document.createElement('button'),img=document.createElement('img');
      btn.type='button';btn.dataset.op=p.id;img.alt=p.date;img.src=p.thumb;img.loading='lazy';btn.append(img);
      if(area){const label=document.createElement('small');label.textContent=area.name+'・推定';btn.append(label)}
      return btn;
    }));
  }
  list(placed);
  ctx.fillStyle='#26393e';ctx.fillRect(0,0,900,700);
  function trace(path,points){
    path.moveTo(X(points[0][0]),Y(points[0][1]));
    for(const [lon,lat] of points)path.lineTo(X(lon),Y(lat));
    path.closePath();
  }
  const ground=new Path2D();
  for(const [w,s,e,n,points] of land){
    if(X(e)<0||X(w)>900||Y(n)>700||Y(s)<0)continue;
    trace(ground,points);
  }
  ctx.fillStyle='#7e9783';ctx.fill(ground,'evenodd');
  const paths=new Map();
  for(const r of regions){
    const path=new Path2D();
    for(const ring of r.rings)trace(path,ring);
    if(hints.has(r)){ctx.fillStyle='#dfb264';ctx.fill(path)}
    else if(!land.length){ctx.fillStyle='#7e9783';ctx.fill(path)}
    ctx.strokeStyle='#efffeb66';ctx.lineWidth=1.7;ctx.stroke(path);
    paths.set(r,path);
  }
  const pins=placed.filter(o=>o.geo).map(o=>({...o,x:X(o.geo.lon),y:Y(o.geo.lat)}));
  ctx.font='bold 32px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const labels=[];
  for(const [r,path] of paths){
    if(!hints.has(r)&&!pins.some(p=>ctx.isPointInPath(path,p.x,p.y)))continue;
    const [w,s,e,n]=r.bounds;
    const a=Math.max(85,Math.min(815,X((w+e)/2))),b=Y((s+n)/2);
    for(const t of [b,b-54,b+54,b-105,b+105]){
      if(t<25||t>675||pins.some(p=>Math.abs(p.x-a)<91&&Math.abs(p.y-t)<42)||labels.some(([u,v])=>Math.abs(a-u)<155&&Math.abs(t-v)<48))continue;
      if(!ctx.isPointInPath(path,a,t))continue;
      ctx.lineWidth=7;ctx.strokeStyle='#314539b0';ctx.strokeText(r.name,a,t);
      ctx.fillStyle='white';ctx.fillText(r.name,a,t);labels.push([a,t]);break;
    }
  }
  for(const p of pins){
    ctx.beginPath();ctx.arc(p.x,p.y,13,0,7);ctx.fillStyle='#ef8c0c';ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();
  }
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    const a=(e.clientX-rect.left)*900/rect.width,b=(e.clientY-rect.top)*700/rect.height;
    const close=pins.filter(p=>Math.hypot(p.x-a,p.y-b)<52);
    const matches=close.length?close:placed.filter(p=>p.area&&ctx.isPointInPath(paths.get(p.area),a,b));
    list(matches.length?matches:placed);
  };
}
