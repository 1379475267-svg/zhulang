'use strict';
const $=id=>document.getElementById(id),all=(s,node=document)=>Array.from(node.querySelectorAll(s));
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const ico=(name,size=18)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+(GLYPHS[name]||'')+'</svg>';
function icons(scene=document){all('[data-icon]',scene).forEach(el=>{el.innerHTML=ico(el.dataset.icon,el.dataset.size||18)})}
function download(file,blob){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=file;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),20000)
}
function csvsave(name,rows){
 let body=rows.map(arr=>arr.map(val=>{let v=String(val??'');if(typeof val==='string'&&/^\s*[=+@-]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'}).join(',')).join('\r\n');
 download(name,new Blob(['\ufeff'+body+'\r\n'],{type:'text/csv;charset=utf-8'}))
}
const storeRead=(key,zero)=>{try{return JSON.parse(localStorage.getItem(key))??zero}catch{return zero}};
function storeWrite(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}
let hintTimer;
function hint(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(hintTimer);hintTimer=setTimeout(()=>$('toast').hidden=true,3200)}
function references(){
 const src=esc(DATA.sources).replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" rel="noopener noreferrer" target="_blank">$1 ↗</a>');
 return '<details class="refs"><summary>数据、素材与署名</summary><div class="readme">'+src+'</div></details><details class="refs"><summary>开源组件许可</summary><div class="readme">'+esc(DATA.license)+'</div></details>'
}
function dialog(title,content,classname=''){
 $('dialogTitle').textContent=title;$('sheet').className=classname;$('dialogBody').innerHTML=content;
 if(!$('sheet').open)$('sheet').showModal();$('dialogBody').scrollTop=0
}
function closeDialog(){$('sheet').close()}
$('closeDialog').onclick=closeDialog;
$('sheet').addEventListener('click',ev=>{const rect=$('sheet').getBoundingClientRect();if(ev.target===$('sheet')&&(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom))closeDialog()});
icons();
const species={
 elephant:{name:'南象海豹',latin:'Mirounga leonina',where:'南印度洋 · 凯尔盖朗群岛附近出发',desc:'从岛屿附近出发，数月后回到起点附近。跳到最远点，再看返程与去程是否重叠。'},
 harp:{name:'竖琴海豹',latin:'Pagophilus groenlandicus',where:'西北大西洋 · 拉布拉多海一带',desc:'这是一只幼年竖琴海豹的春秋行程。把地图缩小，看看它怎样从加拿大东岸附近向北移动。'},
 penguin:{name:'小蓝企鹅',latin:'Eudyptula minor',where:'澳大利亚东南岸 · 蒙塔古岛附近',desc:'短短十几个小时，离岸和返回的过程都能在图上看到。切换到捕食时间轴，查看由加速度推断的捕食时段。'},
 user:{name:'我的轨迹',latin:'Local track',where:'本地文件 · 当前页面',desc:'仅在本机显示导入的位置。首个有效点作为距离起点，时间统一换算到 UTC。'}
}
const places={
 'ct160-302-20':'从南印度洋的岛群出发，一路向东南。跳到最远处，再播放返程，观察去程与回程有没有走同一条路。',
 'ct160-307-20':'这份记录跨越八个月。留意曲线里的空白，那里相邻两个回放点相隔超过一天。',
 'ct160-314-20':'轨迹从岛群附近向南展开。缩小地图，看看南端离南极大陆还有多远。',
 'ct160-341-20':'旅程跨过了新年。打开原始定位点图层，看看同一片海域的卫星定位有多分散。',
 'G123f02':'这趟旅程持续不到十小时。试试捕食时间轴，观察推断的捕食记录是集中在一起，还是分散在整趟旅程里。',
 'G124m10':'部分捕食推断时间在定位结束之后。这里只回放两份记录重合的时段，点击详情可以查看剔除条数。',
 'G126m05':'首个定位点已经在岛外。曲线显示到这个点的距离，不能用来判断它离巢多远。',
 'L013m01':'这份记录超过十四小时。橙色柱子统计每五分钟的捕食推断记录，点柱子查看当时的定位。'
}
const EARTH=6371.0088,rad=Math.PI/180,deg=1/rad
const land=topojson.feature(DATA.world,DATA.world.objects.land)
const label=t=>species[t.art].name
const num=n=>Number(n).toLocaleString('zh-CN')
const km=n=>n<1?Math.round(n*1000)+' m':(n<100?n.toFixed(2):num(Math.round(n)))+' km'
const coordinate=(n,ew,places=3)=>Math.abs(n).toFixed(places)+'°'+(ew?(n<0?'W':'E'):(n<0?'S':'N'))
const latlon=(p,n=3)=>coordinate(p[2],false,n)+'  '+coordinate(p[1],true,n)
const iso=t=>new Date(Math.floor(t*1000)).toISOString()
const date=(t,sec=false)=>iso(t).slice(0,sec?19:16).replace('T',' ')
const span=seconds=>{
 const m=Math.floor(seconds/60)%60,h=Math.floor(seconds/3600)%24,d=Math.floor(seconds/86400)
 return d?`${d} 天 ${h} 小时`:h?`${h} 小时 ${m} 分`:m?`${m} 分 ${Math.floor(seconds%60)} 秒`:Math.floor(seconds)+' 秒'
}
function prepare(t){
 const pts=t.picks.map(i=>t.raw[i]),lo=pts[0][0],hi=pts.at(-1)[0]
 const dist=pts.map(p=>d3.geoDistance([pts[0][1],pts[0][2]],[p[1],p[2]])*EARTH)
 let top=0,gaps=[]
 for(let i=1;i<pts.length;i++){
  if(dist[i]>dist[top])top=i
  if(pts[i][0]-pts[i-1][0]>t.gap)gaps.push(i)
 }
 const bins=t.events.length?Array.from({length:Math.floor((hi-lo)/300)+1},()=>0):[]
 for(const ev of t.events)bins[Math.floor((ev[0]-lo)/300)]++
 return Object.assign(t,{pts,lo,hi,dist,top,gaps,bins,dur:hi-lo})
}
const trips=DATA.tracks.map(prepare),manual=t=>t.art==='user',argos=t=>t.art==='elephant'||t.art==='harp'
const tracksByArt=art=>trips.filter(t=>t.art===art)
const getTrack=id=>trips.find(x=>x.id===id)
const avatar=t=>manual(t)?'linear-gradient(140deg,#5eafa3,#073e50 80%)':`url("${DATA.images[t.art]}")`
function indexAt(t,epoch){
 let lo=0,hi=t.pts.length-1
 while(lo<hi){
  const mid=(lo+hi+1)>>1
  if(t.pts[mid][0]<=epoch)lo=mid
  else hi=mid-1
 }
 return lo
}
const closeN=(n,list)=>list.find(x=>x>n)??list[0]
let cur=trips[0],point=0,stamp=0,progress=0,playing=false,frame=0,lastFrame=0
let mapW=0,mapH=0,zoom=1,fitScale=0,scale=0,cx=0,cy=0,initialCX=0,initialCY=0
let xy=[],activeDrag=null,hoverIndex=-1
const gapAt=(t,k)=>!!k&&t.pts[k][0]-t.pts[k-1][0]>t.gap
const gapNow=()=>point<cur.pts.length-1&&gapAt(cur,point+1)&&stamp>cur.pts[point][0]+.1
function setFacts(){
 const t=cur,s=species[t.art]
 $('cover').style.backgroundImage=$('mPhoto').style.backgroundImage=avatar(t)
 $('animal').textContent=s.name;$('latin').textContent=s.latin
 $('area').textContent=s.where;$('story').textContent=places[t.id]||s.desc
 $('badge').textContent=manual(t)?t.title:t.id
 $('badge').title=$('badge').textContent
 $('mName').innerHTML=esc(s.name)+'<small>'+esc(manual(t)?t.title:t.id)+'</small>'
 $('duration').textContent=span(t.dur);$('far').textContent=km(t.dist[t.top])
 $('counts').textContent=num(t.pts.length)+' / '+num(t.raw.length)
 $('first').textContent=t.dur>86400?date(t.lo).slice(0,10):date(t.lo).slice(5)
 $('last').textContent=t.dur>86400?date(t.hi).slice(0,10):date(t.hi).slice(5)
 $('chartType').innerHTML='<option value="range">距起点</option>'+(t.events.length?'<option value="hits">捕食推断</option>':'')+(argos(t)?'<option value="err">定位误差</option>':'')
 if(t.events.length)$('chartType').value='hits'
 $('toNext').innerHTML=t.events.length?ico('Fish',17)+'下个捕食时段'+ico('ArrowRight',16):t.gaps.length?ico('ScanLine',17)+'下个定位间断'+ico('ArrowRight',16):ico('LocateFixed',17)+'回到起点'+ico('ArrowRight',16)
 const options=[...new Set(trips.map(a=>a.art))].filter(a=>a!==t.art&&a!=='user').slice(-2)
 $('suggestions').innerHTML=options.map(a=>`<button class="portrait suggest" data-switch="${a}">${species[a].name}</button>`).join('')
 for(const b of all('[data-switch]')){
  const tr=tracksByArt(b.dataset.switch).at(-1)
  b.style.backgroundImage=avatar(tr);b.onclick=()=>choose(tr)
 }
 $('browseAll').textContent='全部 '+trips.length+' 条'
 $('showError').parentElement.hidden=!argos(t)
 $('showRaw').parentElement.hidden=manual(t)
 $('showRaw').checked=false
 $('layerHint').textContent=argos(t)?'白点含未选进回放的原始定位。金色椭圆表示定位的不确定性，放大地图更容易看见。':'海底地形来自 ETOPO1，小岛和岸线可能未被解析。'
 $('side').scrollTop=0
}
function choose(t){
 if(!t)return
 stop();closeDialog();toggleLayers(false);clearHover();cur=t
 point=0;stamp=t.lo;globeTile=null;$('keyRaw').hidden=true;setFacts();fitMap();drawChart()
 setTime(manual(t)?t.lo:t.lo+t.dur*.56,false)
 if(innerWidth<=860&&scrollY>65)window.scrollTo(0,0)
}
function browse(){
 stop()
 dialog('选择一段旅程',`<p>9 条历史轨迹 · 3 个物种。每张小图独立缩放。白圈为起点，金点为离起点最远的位置。</p>
 <div class="fileCard">${trips.map((t,i)=>`<button class="trip" data-trip="${i}" aria-pressed="${t===cur}"><canvas class="portrait" aria-label="地图缩略图"></canvas><div class="profile"><span class="headshot"></span><div class="grow"><strong class="ellipsis">${esc(label(t))}</strong><small class="ellipsis">${esc(t.title||t.id)}</small></div></div><div class="row"><small>${date(t.lo).slice(0,10)}</small><small>${span(t.dur).split(' ').slice(0,2).join(' ')}</small></div></button>`).join('')}</div>`,'wide')
 for(const btn of all('[data-trip]')){
  const trip=trips[+btn.dataset.trip]
  preview(btn.querySelector('canvas'),trip);btn.querySelector('.headshot').style.backgroundImage=avatar(trip)
  btn.onclick=()=>choose(trip)
 }
}
for(const key of ['browse','browseAll','mobileSwitch'])$(key).onclick=browse
$('prev').onclick=()=>choose(trips[(trips.indexOf(cur)+trips.length-1)%trips.length])
$('next').onclick=()=>choose(trips[(trips.indexOf(cur)+1)%trips.length])
// Latitudes are in degrees at the API. The projection's centre uses radians and northing.
const wrap=r=>r-2*Math.PI*Math.floor((r+Math.PI)/(2*Math.PI))
const north=lat=>Math.asinh(Math.tan(clamp(lat,-85.05113,85.05113)*rad))
const latitude=y=>Math.atan(Math.sinh(y))*deg
const screen=(lon,lat)=>[mapW*.5+wrap(lon*rad-cx)*scale,mapH*.5-(north(lat)-cy)*scale]
const inverse=(x,y)=>[wrap(cx+(x-mapW*.5)/scale)*deg,latitude(cy-(y-mapH*.5)/scale)]
const projectFix=p=>screen(p[1],p[2])
const canvasRatio=()=>clamp(devicePixelRatio||1,1,2)
function context(el,w=el.clientWidth,h=el.clientHeight,r=canvasRatio()){
 const cw=Math.max(1,Math.round(w*r)),ch=Math.max(1,Math.round(h*r))
 if(el.width!==cw)el.width=cw;if(el.height!==ch)el.height=ch
 const ctx=el.getContext('2d');ctx.setTransform(cw/w,0,0,ch/h,0,0);ctx.clearRect(0,0,w,h)
 return ctx
}
const palette=[[-12000,6,16,43],[-6000,8,21,49],[-5100,12,34,65],[-4000,15,50,82],[-3100,21,70,101],[-2000,27,91,121],[-800,33,121,145],[-320,50,145,159],[-125,76,162,174],[-62,94,180,183],[-18,134,202,193],[-1,159,216,197],[0,217,215,173],[180,179,195,153],[700,139,167,137],[1500,147,168,148],[2600,199,206,181],[4200,225,230,220],[9000,248,248,240]]
const ramp=new Uint8ClampedArray(21001*3)
for(let a=0;a<palette.length-1;a++){
 const l=palette[a],r=palette[a+1]
 for(let z=l[0];z<=r[0];z++)for(let c=0;c<3;c++)ramp[(z+12000)*3+c]=l[c+1]+(r[c+1]-l[c+1])*(z-l[0])/(r[0]-l[0])
}
const grids=DATA.grids
async function unpack(g){
 if(g.values)return
 const bin=atob(g.packed),bytes=new Uint8Array(bin.length)
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i)
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const ab=await new Response(stream).arrayBuffer()
 const values=new Int16Array(ab),w=g.width,h=g.height
 if(values.length!==w*h)throw Error('地形网格长度不符')
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1){
  const dv=new DataView(ab)
  for(let i=0;i<values.length;i++)values[i]=dv.getInt16(i*2,true)
 }
 for(let i=0;i<values.length;i+=w)for(let j=i+1;j<i+w;j++)values[j]+=values[j-1]
 const pixels=new Uint8ClampedArray(values.length*3)
 const slope=g.minutes===1?220:g.minutes===2?470:1020
 for(let y=0;y<h;y++){
  for(let x=0;x<w;x++){
   const i=y*w+x,z=values[i],p=i*3,at=(z+12000)*3
   const dx=values[x===w-1?i:i+1]-values[x===0?i:i-1],dy=values[y===h-1?i:i+w]-values[y===0?i:i-w]
   const shade=1+clamp((dx-dy*.78)/slope,-.34,.32)
   const polar=(z>=0&&((g.south+y*g.minutes/60)<-60||((g.south+y*g.minutes/60)>61&&g.west+x*g.minutes/60>-54&&g.west+x*g.minutes/60<-24)))
   pixels[p]=(polar?201:ramp[at])*shade
   pixels[p+1]=(polar?221:ramp[at+1])*shade
   pixels[p+2]=(polar?225:ramp[at+2])*shade
  }
 }
 Object.assign(g,{values,pixels,step:60/g.minutes});delete g.packed
}
function sample(lon,lat){
 for(let i=grids.length-1;i>=0;i--){
  const g=grids[i]
  if(!g.values)continue
  const x=(lon-g.west)*g.step,y=(lat-g.south)*g.step
  if(x>=0&&x<=g.width-1&&y>=0&&y<=g.height-1)
   return [g.values[Math.round(x)+Math.round(y)*g.width],g.minutes]
 }
}
function paintBase(ctx,view={w:mapW,h:mapH,cx,cy,scale}){
 const w=ctx.canvas.width,h=ctx.canvas.height
 if(!grids[0].pixels)return
 const target=ctx.createImageData(w,h),v=target.data
 const xs=Float64Array.from({length:w},(_,i)=>wrap(view.cx+((i+.5)/w-.5)*view.w/view.scale)*deg)
 const ys=Float64Array.from({length:h},(_,j)=>latitude(view.cy+(.5-(j+.5)/h)*view.h/view.scale))
 for(const g of grids){
  if(!g.pixels)continue
  const rw=g.width,rh=g.height,src=g.pixels,base=g.name==='planet'
  if(!base&&(ys[0]<g.south||ys[h-1]>g.south+(rh-1)/g.step))continue
  const columns=new Int32Array(w),fractions=new Float32Array(w),blend=new Float32Array(w)
  let first=w,last=-1
  for(let x=0;x<w;x++){
   const u=(xs[x]-g.west)*g.step
   if(u<-.000001||u>rw-1+.000001){columns[x]=-1;continue}
   first=Math.min(first,x);last=x
   const x0=Math.max(0,Math.min(Math.floor(u),rw-2))
   columns[x]=x0*3;fractions[x]=u-x0;blend[x]=base?1:clamp(Math.min(u,rw-u-1)/(rw*.035),0,1)
  }
  if(last<first)continue
  for(let y=0;y<h;y++){
   const u=(ys[y]-g.south)*g.step
   if(u<0||u>rh-1)continue
   const i=Math.min(rh-2,Math.floor(u)),dy=u-i,line=i*rw*3
   const edge=base?1:clamp(Math.min(u,rh-u-1)/(rh*.036),0,1)
   for(let x=first;x<=last;x++){
    if(columns[x]===-1)continue
    const a=line+columns[x],b=a+rw*3,dx=fractions[x],off=4*(y*w+x),alpha=Math.min(blend[x],edge)
    for(let k=0;k<3;k++){
     const c=src[a+k]+dx*(src[a+3+k]-src[a+k]),d=src[b+k]+dx*(src[b+3+k]-src[b+k])
     v[off+k]=v[off+k]*(1-alpha)+(c+(d-c)*dy)*alpha
    }
    v[off+3]=255
   }
  }
 }
 ctx.putImageData(target,0,0)
}
function bounds(t){
 const ref=t.pts[0][1]*rad
 const lon=t.pts.map(p=>wrap(p[1]*rad-ref)),lat=t.pts.map(p=>north(p[2]))
 const x0=Math.min(...lon),x1=Math.max(...lon),y0=Math.min(...lat),y1=Math.max(...lat)
 return {x0,x1,y0,y1,ref}
}
function preview(el,t){
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 const c=context(el,w,h,1.65)
 const {x0,x1,y0,y1,ref}=bounds(t)
 const zoom=Math.min((w-28)/Math.max(.00038,x1-x0),(h-18)/Math.max(.00032,y1-y0))
 const view={w,h,cx:wrap(ref+(x0+x1)/2),cy:(y0+y1)/2,scale:zoom}
 c.fillStyle='#123a4d';c.fillRect(0,0,w,h);paintBase(c,view)
 c.fillStyle='rgba(4,35,55,.18)';c.fillRect(0,0,w,h)
 const line=t.pts.map(p=>[w*.5+wrap(p[1]*rad-view.cx)*zoom,h*.5-(north(p[2])-view.cy)*zoom])
 c.beginPath()
 for(let i=0;i<line.length;i++){
  if(!i||gapAt(t,i))c.moveTo(...line[i]);else c.lineTo(...line[i])
 }
 c.lineJoin='round';c.lineCap='round';c.strokeStyle='#342d27c9';c.lineWidth=3;c.stroke()
 c.strokeStyle='#ffcf65';c.lineWidth=1.65;c.stroke()
 dot(c,...line[0],2.75,'#13464d','white',1.15)
 dot(c,...line[t.top],2.65,'#f2ae38','white',1.15)
}

function fitMap(){
 mapW=$('atlas').clientWidth;mapH=$('atlas').clientHeight
 const {x0,x1,y0,y1,ref}=bounds(cur)
 const compact=mapW<620
 initialCX=wrap(ref+(x0+x1)/2)
 initialCY=(y0+y1)/2
 const sx=(mapW*(compact?.70:.73))/Math.max(.00038,x1-x0),sy=(mapH*(compact?.59:.74))/Math.max(.00032,y1-y0)
 fitScale=Math.max(Math.max(mapW,mapH)/6.28,Math.min(sx,sy))
 cx=initialCX;cy=initialCY+(compact?.067:0)*mapH/fitScale
 zoom=1;scale=fitScale;fixBounds();redraw()
}
function fixBounds(){
 scale=fitScale*zoom
 cx=wrap(cx)
 const ymax=Math.max(0,Math.PI-mapH*.5/scale)
 cy=clamp(cy,-ymax,ymax)
 $('zoomOut').disabled=zoom<=minZoom()+.0001;$('zoomIn').disabled=zoom>=maxZoom()-.0001
}
function minZoom(){return Math.min(1,Math.max(.025,Math.max(mapW,mapH)/(2*Math.PI*fitScale)))}
function maxZoom(){return Math.max(1,Math.min(64,3000000/fitScale))}
function magnify(factor,x=mapW/2,y=mapH/2){
 let z=clamp(zoom*factor,minZoom(),maxZoom()),ratio=(1/zoom-1/z)/fitScale
 cx+=(x-mapW/2)*ratio;cy-=(y-mapH/2)*ratio;zoom=z;fixBounds();planDraw()
}
function centerPoint(){
 const p=cur.pts[point];cx=p[1]*rad;cy=north(p[2]);fixBounds();redraw()
}
const names=[
 [69.3,-49.1,'凯尔盖朗群岛',0],[73.53,-53.1,'赫德岛',0],[51.6,-46.4,'克罗泽群岛',0],[96,-43,'南 印 度 洋',1],[112,-62,'南 大 洋',1],[81,-70.1,'南 极 洲',2],[122,-27,'澳 大 利 亚',2],
 [-60,53.6,'拉布拉多半岛',2],[-52.3,57.4,'拉 布 拉 多 海',1],[-43,64,'格陵兰岛',2],[-58.2,48.6,'纽芬兰岛',2],[-65.5,47.4,'圣劳伦斯湾',0],[-39.6,47.2,'北 大 西 洋',1],
 [150.227,-36.253,'蒙塔古岛附近',0],[150.29,-36.36,'塔 斯 曼 海',1],[150.085,-36.23,'澳大利亚',2]
]
function caption(ctx,text,x,y,style='#e5f6fa',size=11,align='center'){
 ctx.save();ctx.font=`500 ${size}px "Segoe UI","Microsoft YaHei",sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle'
 ctx.lineWidth=3;ctx.strokeStyle='#041d3099';ctx.lineJoin='round';ctx.strokeText(text,x,y);ctx.fillStyle=style;ctx.fillText(text,x,y);ctx.restore()
}
function niceGap(x){
 const magnitude=10**Math.floor(Math.log10(x))
 return [1,2,2.5,5,10].find(n=>n*magnitude>=x)*magnitude
}
function gridAndNames(c){
 const gap=niceGap(140/scale*deg),latGap=niceGap(114/scale*deg*Math.cos(latitude(cy)*rad))
 const lo=latitude(cy-mapH/2/scale),hi=latitude(cy+mapH/2/scale)
 const precision=step=>Math.max(0,Math.ceil(-Math.log10(step)))+((step*10**Math.max(0,Math.ceil(-Math.log10(step))))%1>.05?1:0)
 c.save();c.lineWidth=1;c.strokeStyle='#dafcff23';c.setLineDash([3,6])
 for(let i=Math.ceil((cx-mapW*.5/scale)*deg/gap);i*gap<(cx+mapW*.5/scale)*deg;i++){
  const longitude=wrap(i*gap*rad)*deg,x=screen(longitude,0)[0]
  c.beginPath();c.moveTo(x,0);c.lineTo(x,mapH);c.stroke()
  if(x>52&&x<mapW-70)caption(c,coordinate(longitude,true,precision(gap)),x,13,'#d6ecebb0',10)
 }
 for(let i=Math.ceil(lo/latGap);i*latGap<hi;i++){
  const y=screen(0,i*latGap)[1];c.beginPath();c.moveTo(0,y);c.lineTo(mapW,y);c.stroke()
  if(mapW>640&&y>118&&y<mapH-80)caption(c,coordinate(i*latGap,false,precision(latGap)),10,y-9,'#d6ecebb0',10,'left')
 }
 c.setLineDash([])
 const used=[]
 for(const [lon,lat,name,type] of names){
  const [x,y]=screen(lon,lat)
  if(x<40||x>mapW-46||y<32||y>mapH-37||type===0&&scale<480||scale<160||type===1&&scale>18000&&cur.art!=='penguin')continue
  const tx=type===0?x+7:x,ty=type===0?y-9:y
  if(used.some(([xx,yy])=>Math.abs(tx-xx)<104&&Math.abs(ty-yy)<27))continue
  if(type===0){c.fillStyle='#e6f6ee';c.beginPath();c.arc(x,y,2.2,0,Math.PI*2);c.fill()}
  caption(c,name,tx,ty,type===1?'#d4f8ffba':'#edf6ed',type===1&&mapW>600?16:type?13:11,type===0?'left':'center')
  used.push([tx,ty])
 }
 c.restore()
}
function drawScale(c){
 const mid=inverse(mapW*.5,mapH*.5)[1],kmPerPX=EARTH*Math.cos(mid*rad)/scale
 const len=niceGap(kmPerPX*(mapW<550?38:58)),w=len/kmPerPX
 const x=mapW<550?15:25,y=mapH-(mapW<550?36:48)
 c.save();c.lineWidth=1.6;c.strokeStyle='#edf8ff';c.shadowColor='#072438';c.shadowBlur=2
 c.beginPath();c.moveTo(x,y-5);c.lineTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y-5);c.stroke()
 caption(c,'约 '+(len<1?Math.round(len*1000)+' m':Number(len.toPrecision(4))+' km'),x,y-14,'#edf8ff',10,'left')
 c.restore()
}
const TAU=Math.PI*2
function pathTrack(c,end,coords=xy){
 c.beginPath()
 for(let j=0;j<=end;j++){
  const p=coords[j]
  if(!j||gapAt(cur,j)||Math.abs(coords[j-1][0]-p[0])>Math.PI*scale)c.moveTo(...p)
  else c.lineTo(...p)
 }
}
function dot(c,x,y,r,fill,border='',width=1){
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()
 if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
}
function drawFuture(c){
 c.save();c.lineJoin='round';c.lineCap='round'
 if($('showRaw').checked&&!manual(cur)){
  c.fillStyle='#e2fcff81'
  for(const raw of cur.raw){
   const [x,y]=projectFix(raw)
   if(x>=0&&x<=mapW&&y>=0&&y<=mapH)c.fillRect(x-.9,y-.9,1.8,1.8)
  }
 }
 if($('showFuture').checked){
  pathTrack(c,xy.length-1)
  c.lineWidth=4.4;c.strokeStyle='#031f3b6c';c.stroke()
  c.lineWidth=1.9;c.strokeStyle='#dcf3f3b3';c.stroke()
  const [endX,endY]=xy.at(-1)
  dot(c,endX,endY,4,'#d4eeee','#084357',1.2)
  if(Math.hypot(xy[0][0]-endX,xy[0][1]-endY)>55)caption(c,'末点',endX,endY-17)
 }
 c.restore()
}
function drawLive(c){
 if(!xy.length)return
 c.save()
 const p=cur.pts[point], [x,y]=xy[point], [x0,y0]=xy[0],gold='#ffcf69'
 c.lineCap='round';c.lineJoin='round'
 pathTrack(c,point)
 c.lineWidth=5;c.strokeStyle='#1a2c3c94';c.stroke()
 c.lineWidth=2.6;c.strokeStyle=gold;c.stroke()
 // 给稀疏定位留下可见的断点。
 for(const i of cur.gaps){
  if(i<=point||$('showFuture').checked){
   for(const j of [i-1,i])dot(c,...xy[j],2.4,'#173142',j<=point?gold:'#e0efed',1.3)
  }
 }
 if(argos(cur)&&$('showError').checked){
  const resolution=scale/(EARTH*1000*Math.cos(p[2]*rad))
  if(p[4]*resolution>1){
   c.beginPath();c.ellipse(x,y,p[4]*resolution,p[5]*resolution,(p[6]-90)*rad,0,TAU)
   c.fillStyle='#ffcf695c';c.fill();c.lineWidth=1.4;c.strokeStyle=gold;c.stroke()
  }
 }
 dot(c,x0,y0,5.5,'#0c4352','#f4f8ed',2)
 if(Math.hypot(x0-x,y0-y)>45)caption(c,'起点',x0,y0+19,'#fff',12)
 if(hoverIndex>=0&&hoverIndex!==point&&xy[hoverIndex])dot(c,...xy[hoverIndex],5,'#172838','#fff',2)
 if(x>=-30&&x<=mapW+30&&y>=-30&&y<=mapH+30){
  dot(c,x,y,15,'#ffc44540','#fff4c57a',1.1)
  dot(c,x,y,7,gold,'white',2.6);dot(c,x,y,2.6,'#81431e')
 }else{
  const angle=Math.atan2(y-mapH/2,x-mapW/2),f=Math.min((mapW/2-20)/Math.abs(x-mapW/2),(mapH/2-26)/Math.abs(y-mapH/2))
  c.translate(mapW/2+(x-mapW/2)*f,mapH/2+(y-mapH/2)*f);c.rotate(angle);c.beginPath()
  c.moveTo(8,0);c.lineTo(-6,-6);c.lineTo(-6,6);c.closePath();c.fillStyle=gold;c.fill();c.strokeStyle='#ffffff';c.lineWidth=1.3;c.stroke()
 }
 c.restore()
}
const sphere={type:'Sphere'},graticule=d3.geoGraticule().step([30,30])()
let globeTile=null,globeProj=null
function paintGlobe(){
 const el=$('globe'),r=el.clientWidth/2
 if(r<=1)return
 if(!globeTile){
  globeTile=document.createElement('canvas')
  const c=context(globeTile,2*r,2*r,2)
  globeProj=d3.geoOrthographic().scale(r-2).translate([r,r]).rotate([-initialCX*deg,-latitude(initialCY),0]).precision(.5)
  const geo=d3.geoPath(globeProj,c)
  c.beginPath();geo(sphere);c.fillStyle='#072c45ed';c.fill();c.lineWidth=1.2;c.strokeStyle='#daeffc8a';c.stroke()
  c.beginPath();geo(graticule);c.strokeStyle='#98d3e258';c.lineWidth=.5;c.stroke()
  c.beginPath();geo(land);c.fillStyle='#99bcb4';c.fill()
  if($('showFuture').checked){let from=0;c.beginPath();for(const k of [...cur.gaps,cur.pts.length]){if(k>from+1)geo({type:'LineString',coordinates:cur.pts.slice(from,k).map(p=>[p[1],p[2]])});from=k}c.lineWidth=1.25;c.strokeStyle='#ffd779';c.stroke()}
 }
 const c=context(el,r*2,r*2,2)
 c.drawImage(globeTile,0,0,r*2,r*2)
 const p=cur.pts[point],pos=[p[1],p[2]]
 if(d3.geoDistance(pos,[initialCX*deg,latitude(initialCY)])<Math.PI*.5)dot(c,...globeProj(pos),r>40?3.6:2.8,'#ffbb51','#fff',1.25)
}
function refreshLive(){drawLive(context($('live')));paintGlobe()}
let drawID=0,HQTimer=0
function redraw(fast=false){
 if(!mapW||!mapH)return
 xy=cur.pts.map(projectFix)
 const ratio=fast?.7:Math.min(canvasRatio(),Math.sqrt(2350000/(mapW*mapH)))
 const c=context($('terrain'),mapW,mapH,ratio)
 paintBase(c)
 if($('showGrid').checked)gridAndNames(c)
 drawScale(c)
 const r=context($('route'));drawFuture(r);refreshLive()
}
function planDraw(){
 if(!drawID)drawID=requestAnimationFrame(()=>{drawID=0;redraw(true)})
 clearTimeout(HQTimer);HQTimer=setTimeout(()=>redraw(),155)
}
function toggleLayers(v){
 $('layerBox').hidden=!v;$('layers').setAttribute('aria-expanded',String(v))
}
$('layers').onclick=()=>toggleLayers($('layerBox').hidden)
$('fit').onclick=fitMap;$('locate').onclick=centerPoint
$('zoomIn').onclick=()=>magnify(1.65);$('zoomOut').onclick=()=>magnify(1/1.65)
for(const key of ['showRaw','showError','showGrid','showFuture'])$(key).onchange=()=>{
 globeTile=null;$('keyRaw').hidden=!$('showRaw').checked||manual(cur);$('keyFuture').hidden=!$('showFuture').checked
 redraw()
}
const live=$('live'),touches=new Map()
function localXY(e){
 const b=live.getBoundingClientRect()
 return [e.clientX-b.left,e.clientY-b.top]
}
function nearest(x,y){
 let near=-1,d2=19**2
 const until=$('showFuture').checked?xy.length-1:point
 for(let i=0;i<=until;i++){
  const v=(xy[i][0]-x)**2+(xy[i][1]-y)**2
  if(v<d2){d2=v;near=i}
 }
 return near
}
function hover(e){
 const [x,y]=localXY(e),k=nearest(x,y),tip=$('tooltip')
 if(k!==hoverIndex){hoverIndex=k;refreshLive()}
 live.style.cursor=k>=0?'pointer':'grab'
 if(k<0){
  const [lon,lat]=inverse(x,y),depth=sample(lon,lat)
  tip.textContent=coordinate(lat,false)+' · '+coordinate(lon,true)+(depth?`\n地形高程约 ${num(depth[0])} m · ${depth[1]}′ 网格`:'')
 }else tip.textContent=date(cur.pts[k][0],cur.dur<86400)+' UTC\n距起点 '+km(cur.dist[k])+' · 点击跳转'
 tip.hidden=false
 tip.style.left=clamp(x+14,5,Math.max(5,mapW-tip.offsetWidth-8))+'px'
 tip.style.top=clamp(y-tip.offsetHeight-12,5,mapH-tip.offsetHeight-6)+'px'
}
function clearHover(){
 $('tooltip').hidden=true;live.style.cursor=''
 if(hoverIndex!==-1){hoverIndex=-1;refreshLive()}
}
function touchDist(){const [a,b]=Array.from(touches.values());return Math.max(8,Math.hypot(b[0]-a[0],b[1]-a[1]))}
// Keep a fast touch drag in this canvas from starting a page fling and swallowing the next tap.
live.addEventListener('touchmove',ev=>{if(ev.cancelable)ev.preventDefault()},{passive:false})
live.onpointerdown=e=>{
 if(e.button!==0)return
 clearHover();toggleLayers(false);live.setPointerCapture(e.pointerId)
 const [x,y]=localXY(e)
 touches.set(e.pointerId,[x,y])
 if(touches.size>1){activeDrag={multi:true,dist:touchDist()};return}
 activeDrag={x,y,cx,cy,moved:false}
}
live.onpointermove=e=>{
 const d=activeDrag
 if(!d||!touches.has(e.pointerId)){if(e.pointerType!=='touch')hover(e);return}
 const [x,y]=localXY(e)
 touches.set(e.pointerId,[x,y])
 if(d.multi){
  if(touches.size===2){
   const z=touchDist(),[a,b]=Array.from(touches.values());magnify(z/d.dist,(a[0]+b[0])/2,(a[1]+b[1])/2);d.dist=z
  }
  return
 }
 if(Math.hypot(x-d.x,y-d.y)>3)d.moved=true
 if(!d.moved)return
 live.style.cursor='grabbing';cx=d.cx-(x-d.x)/scale;cy=d.cy+(y-d.y)/scale
 fixBounds();planDraw()
}
live.onpointerleave=clearHover
live.onpointerup=e=>{
 const d=activeDrag;touches.delete(e.pointerId)
 if(!d||touches.size)return
 activeDrag=null;clearHover()
 if(!d.moved&&!d.multi){
  const k=nearest(...localXY(e))
  if(k>=0)jump(k);else if(e.pointerType==='touch'){hover(e);setTimeout(clearHover,2400)}
 }
}
live.onpointercancel=()=>{activeDrag=null;touches.clear();clearHover()}
live.onwheel=e=>{e.preventDefault();clearHover();magnify(Math.exp(-clamp(e.deltaY,-200,200)*.0024),...localXY(e))}
// Each horizontal position on this plot represents elapsed time, not a row number.
function trace(c,t,ys,high,x0,y0,w,h,stroke,fill=false){
 const y=k=>y0+h-h*Math.max(0,ys[k])/Math.max(high,1e-9),x=k=>x0+w*(t.pts[k][0]-t.lo)/t.dur
 c.lineJoin='round';c.lineWidth=2;c.strokeStyle=stroke;c.lineCap='round'
 const gradient=c.createLinearGradient(0,y0,0,y0+h);gradient.addColorStop(0,stroke+'51');gradient.addColorStop(1,stroke+'0b')
 let start=0
 for(let i=1;i<=t.pts.length;i++){
  if(i<t.pts.length&&!gapAt(t,i))continue
  c.beginPath();c.moveTo(x(start),y(start))
  for(let k=start+1;k<i;k++)c.lineTo(x(k),y(k))
  c.stroke()
  if(i-start===1)dot(c,x(start),y(start),1.4,stroke)
  if(fill){
   c.lineTo(x(i-1),y0+h);c.lineTo(x(start),y0+h);c.closePath();c.fillStyle=gradient;c.fill()
  }
  start=i
 }
}
function drawChart(){
 const el=$('plot'),c=context(el),w=el.clientWidth,h=el.clientHeight,t=cur,type=$('chartType').value
 c.strokeStyle='#d9e5e1';c.lineWidth=1;c.beginPath();c.moveTo(0,h-.5);c.lineTo(w,h-.5);c.stroke()
 for(const k of t.gaps){
  const a=t.pts[k-1][0],b=t.pts[k][0]
  c.fillStyle='#d58d421c';c.fillRect(w*(a-t.lo)/t.dur,0,w*(b-a)/t.dur,h)
 }
 if(type==='hits'){
  let hi=Math.max(...t.bins),width=300*w/t.dur
  c.fillStyle='#cd7732'
  t.bins.forEach((n,i)=>{
   if(n){const size=Math.max(2,n/Math.max(1,hi)*(h-5));c.fillRect(i*width,h-size-1,Math.max(1,width*.8),size)}
  })
 }else{
  const vals=type==='err'?t.pts.map(v=>v[4]):t.dist
  trace(c,t,vals,Math.max(...vals),0,3,w,h-5,type==='err'?'#a16638':'#13847a',true)
 }
 describe()
}
function detail(t,when,index,type){
 if(type==='hits'){
  const i=Math.floor((when-t.lo)/300)
  return date(t.lo+i*300).slice(11)+' 起 5 分钟内推断 '+(t.bins[i]||0)+' 条'
 }
 if(type==='err')return '误差半长轴 '+num(t.pts[index][4])+' m'
 return '距起点 '+km(t.dist[index])
}
function describe(){
 const mode=$('chartType').value
 $('detail').textContent=gapNow()?'缺测 · 显示前一位置':mode==='range'?(innerWidth<621?`${point+1} / ${cur.pts.length}`:`第 ${num(point+1)} / ${num(cur.pts.length)} 个回放点`):detail(cur,stamp,point,mode)
}
function setTime(v,follow=false){
 const t=cur,prev=point
 stamp=clamp(v,t.lo,t.hi);point=indexAt(t,stamp)
 progress=(stamp-t.lo)/t.dur
 const fix=t.pts[point],pos=xy[point]
 $('scrub').value=Math.round(progress*100000);$('scrub').setAttribute('aria-valuetext',date(stamp,true)+' UTC')
 $('cursor').style.left=100*progress+'%'
 $('moment').textContent=date(stamp,t.dur<86400)+(innerWidth<=620?' UTC':'')
 $('keyGap').hidden=!gapNow();$('fixTitle').textContent=gapNow()?'上次距起点':'距起点'
 $('offset').innerHTML=km(t.dist[point]).replace(' ','<em>')+'</em>'
 $('coords').textContent=latlon(fix,t.art==='penguin'?4:3)
 $('back').disabled=point===0&&stamp===t.lo;$('forward').disabled=point===t.pts.length-1
 describe()
 if(follow&&pos&&(pos[0]<25||pos[1]<25||pos[0]>mapW-25||pos[1]>mapH-30))centerPoint()
 else if(prev!==point||!playing)refreshLive()
}
function jump(k){
 stop();setTime(cur.pts[clamp(k,0,cur.pts.length-1)][0],true)
}
function move(n){
 const idx=n<0&&stamp>cur.pts[point][0]+.1?point:point+n
 jump(idx)
}
function playState(b){
 playing=b;$('play').innerHTML=ico(b?'Pause':'Play',20)
 $('play').setAttribute('aria-label',b?'暂停':'播放')
}
function stop(){
 cancelAnimationFrame(frame);playState(false)
}
function advance(now){
 if(!playing)return
 const dt=clamp(now-lastFrame,0,200)
 lastFrame=now
 setTime(stamp+dt/45000*Number($('speed').value)*cur.dur)
 if(stamp>=cur.hi){stop();return}
 frame=requestAnimationFrame(advance)
}
function toggle(){
 if(playing){stop();return}
 clearHover()
 if(stamp>=cur.hi-.01)setTime(cur.lo,true)
 playState(true);lastFrame=performance.now();frame=requestAnimationFrame(advance)
}
$('back').onclick=()=>move(-1);$('forward').onclick=()=>move(1);$('play').onclick=toggle
$('startOver').onclick=()=>jump(0)
$('toFar').onclick=()=>jump(cur.top)
$('toNext').onclick=()=>{
 stop()
 if(cur.events.length){
  const index=closeN(Math.floor((stamp-cur.lo)/300),cur.bins.map((v,i)=>v?i:-1).filter(i=>i>=0))
  const ev=cur.events.find(e=>e[0]>=cur.lo+index*300)
  $('chartType').value='hits';drawChart();setTime(ev[0],true)
  hint(`${date(ev[0],true)} UTC · 捕食推断 · 潜水编号 ${ev[1]}。地图停在此前最近定位。`)
 }else if(cur.gaps.length){
  const i=closeN(gapNow()?point+1:point,cur.gaps)
  const a=cur.pts[i-1][0],b=cur.pts[i][0]
  setTime((a+b)/2,true);hint(`两个回放点间隔 ${span(b-a)}，这段时间没有绘制连线。`)
 }else jump(0)
}
$('chartType').onchange=drawChart
$('scrub').oninput=e=>{stop();setTime(cur.lo+cur.dur*Number(e.target.value)/100000)}
$('scrub').onpointerdown=stop
$('scrub').onpointermove=e=>{
 const r=$('scrub').getBoundingClientRect(),x=clamp(e.clientX-r.left,0,r.width),t=cur.lo+x/r.width*cur.dur,k=indexAt(cur,t)
 const tip=$('chartHint');tip.hidden=false
 tip.textContent=date(t,cur.dur<86400)+' UTC\n'+detail(cur,t,k,$('chartType').value)
 tip.style.left=clamp(x-tip.offsetWidth/2,0,r.width-tip.offsetWidth)+'px'
}
$('scrub').onpointerleave=()=>$('chartHint').hidden=true
$('scrub').onpointerup=()=>$('chartHint').hidden=true
$('scrub').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
document.addEventListener('keydown',e=>{
 if($('sheet').open||e.metaKey||e.altKey||e.ctrlKey||e.defaultPrevented)return
 if(e.key==='Escape'){toggleLayers(false);clearHover();return}
 if(e.target.matches('input:not([type=range]),textarea,select'))return
 if(e.key===' '){e.preventDefault();toggle()}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
 if(e.key==='Home'){e.preventDefault();jump(0)}
 if(e.key==='End'){e.preventDefault();jump(cur.pts.length-1)}
 if(e.key==='+'||e.key==='=')magnify(1.6)
 if(e.key==='-')magnify(1/1.6)
})
const table=rows=>'<div class="table">'+rows.map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')+'</div>'
function stats(t){
 const a=argos(t)
 let r=[['追踪编号',t.title||t.id],['首个回放点',date(t.lo,true)+' UTC'],['末个回放点',date(t.hi,true)+' UTC'],['原始记录',num(t.raw.length)]]
 if(a)r.push(['排除 Z 类或半长轴不合条件',num(t.excluded)],['再去除合格点中的同秒重复',num(t.duplicates)])
 if(!manual(t))r.push(['时间窗内未选中的点',num(t.raw.length-t.excluded-t.duplicates-t.pts.length)])
 r.push(['回放点数',num(t.pts.length)],['长间断（超过 '+span(t.gap)+'）',num(t.gaps.length)+' 处'],['离起点最远的回放点',km(t.dist[t.top])+' · '+date(t.pts[t.top][0])])
 if(t.events.length)r.push(['捕食推断记录（时间范围内）',num(t.events.length)],['定位时段之外，未纳入',num(t.outside)])
 return table(r)
}
const caution='显示的是相邻观测点的示意连线。位置可能有误，经过陆地的线条也可能源于采样间隔或地形分辨率。'
function method(t){
 if(manual(t))return '<p>按时间排序，保留每个导入点。间断阈值取相邻时间间隔中位数的 5 倍与 5 分钟中的较大值。没有评估定位质量。</p>'
 const select=argos(t)?'Argos 卫星记录先排除 Z 类，以及误差椭圆半长轴不在 (0, 10] 公里的点。同秒保留合格点中半长轴较小者。再按 UTC 每 6 小时分组。':'GPS 定位按 UTC 每分钟分组。'
 return `<p>${select}每组取最靠近组内经纬度中位数的原始定位，首尾两组取首末合格点。分组与阈值是本工具的展示选择，仍可能有离群点。</p>`+
 (t.events.length?'<p>橙柱每 5 分钟一组，从首个回放点开始计时，末组可能不足 5 分钟。同秒多条推断照原表保留。这些记录来自加速度计推断，不能直接换算成猎物数量或确定的捕食地点。</p>':'')
}
function facts(){
 stop();const t=cur
 dialog(label(t)+' · 旅行档案',`<h3>从原始记录到回放点</h3>${stats(t)}${method(t)}
 <p>${caution}两点距离按平均半径 6,371.0088 公里的球面计算，只表示相对于首个回放点的位移。最远点从所选定位中找出。</p>
 <button class="btn primary" id="detailCSV">${ico('Download',15)}导出回放点 CSV</button>
 <p></p>`+references())
 $('detailCSV').onclick=()=>saveCSV(false)
}
for(const k of ['facts','mFacts'])$(k).onclick=facts
$('readout').onclick=()=>{
 stop()
 const k=point,t=cur,v=t.pts[k],ground=sample(v[1],v[2])
 const rows=[['回放时间',date(stamp,true)+' UTC'],['实际定位时间',date(v[0],true)+' UTC'],['回放点序号',`${k+1} / ${t.pts.length}`],['坐标',latlon(v,5)],['距起点',km(t.dist[k])],['后一定位间隔',k<t.pts.length-1?span(t.pts[k+1][0]-v[0]):'已是末点']]
 if(argos(t))rows.push(['Argos 定位等级',v[3]],['误差半长轴 / 半短轴',`${num(v[4])} m / ${num(v[5])} m`],['长轴方向',`从北起 ${v[6]}°`])
 if(ground)rows.push(['最近地形网格',`${num(ground[0])} m（间隔 ${ground[1]}′）`])
 dialog('回放位置',`<h3>${esc(label(t))} · ${esc(t.title||t.id)}</h3>${table(rows)}
 <p class="notice">${gapNow()?'当前处于缺测间断。':''}标记停在回放时间之前或恰好此刻的最近一个回放点。地形高程来自 ETOPO1，低于海平面为负值，无法推断动物潜水深度。</p>
 ${t.bins.length?`<p>${detail(t,stamp,k,'hits')}。这里只做时间对齐，无法确定捕食的精确位置。</p>`:''}
 <button class="btn" id="howFiltered">${ico('Info',15)}查看筛选过程</button>`)
 $('howFiltered').onclick=facts
}

$('help').onclick=()=>{
 stop()
 dialog('怎样读这张地图',`<h3>从中途看，或从起点重播</h3>
 <p>打开一条动物轨迹后，黄线标出当前时间以前的路径，浅线表示后续路径。回放从中途开始。把时间轴拖到最左端，或按 Home 从头看。点击地图上的路径或拖动曲线跳转，方向键逐点查看，空格播放或暂停。1× 大约 45 秒走完本次记录。时间按 UTC 显示。</p>
 <h3>留意数据的空白</h3><p>小圆环标明长间断，图上不连线，曲线上浅棕色背景提示相应时段。标记仅在观测点之间切换。点左上角的距离卡可以查看实际定位时间、误差或地形高程。点击动物名旁的 ⓘ 可查看完整筛选过程。</p>
 <h3>探索地形与动物行为</h3><p>滚轮或双指缩放，拖动平移，点全景按钮复位。地形底图的颜色从浅海的青绿过渡到深海的深蓝，亮暗也受模拟光照影响。鼠标悬停在地图空白处可查看最近网格高程。沿海小岛可能无法解析。${caution}</p>
 <p>在图层中打开原始定位点，观察实际散布。海豹定位误差椭圆在屏幕上大于一像素时可见。企鹅橙色柱表示捕食推断的时间分布。切换到「距起点」可看位移随时间的变化。</p>
 <h3>仅在本机运行</h3><p>内置 9 条历史记录，照片为物种示意。导入的路径只保留到关闭页面。不会上传数据，主动点击文献外链时需要网络。地图仅供观察和学习，不能用于导航或现场寻找动物。</p>`+references())
}
function compare(){
 stop()
 const opts=trips.map((t,i)=>`<option value="${i}">${esc(label(t))} · ${esc(t.title||t.id)}</option>`).join('')
 dialog('对比两段旅程',`<div class="compareRow">${['#096960','#b45d20'].map((color,i)=>`<section style="--tone:${color}"><select id="cmp${i}" aria-label="选择轨迹 ${i+1}">${opts}</select><div id="info${i}" class="stack"></div></section>`).join('')}</div>
 <div class="row mode"><b id="cmpLabel">距离曲线</b><select id="cmpMode" aria-label="对比方式"><option value="norm">各自最远点为 100%</option><option value="km">统一公里刻度</option></select></div>
 <canvas id="together" aria-label="两条距离曲线，按各自的旅程进度对齐"></canvas>
 <div class="row"><span id="relPct" class="num"></span><input id="relTime" type="range" class="grow" value="50" min="0" max="100" aria-label="两趟旅程的相对时间百分比"></div>
 <p class="notice">横轴是各自记录的时间进度。50% 指各自记录跨度的一半。两条线的实际日期、采样频率可能不同。纵轴取首个回放点到当时位置的球面距离，缺测处断开。</p>
 <button class="btn primary" id="openOther">${ico('Map')}在地图打开第二条</button>`,'wide')
 const other=trips.find(t=>t.art===cur.art&&t!==cur)||trips.find(t=>t!==cur)
 $('cmp0').value=trips.indexOf(cur);$('cmp1').value=trips.indexOf(other)
 function get(i){return trips[+$('cmp'+i).value]}
 function update(){
  const x=+$('relTime').value/100,rel=$('cmpMode').value==='norm',tracks=[get(0),get(1)]
  const high=niceGap(Math.max(.1,...tracks.map(t=>t.dist[t.top]))/3)*3
  $('relPct').textContent=Math.round(100*x)+'%'
  const el=$('together'),c=context(el),w=el.clientWidth,h=el.clientHeight,w0=55,w1=w-w0-14,hh=h-37
  c.font='11px "Segoe UI",sans-serif';c.textAlign='right';c.fillStyle='#546a63'
  for(let n=0;n<5;n++){
   const y=10+hh*n/4
   c.beginPath();c.moveTo(w0,y);c.lineTo(w-14,y);c.strokeStyle='#dde8e1';c.lineWidth=1;c.stroke()
   c.fillText(rel?(100-n*25)+'%':String(+(high*(4-n)/4).toFixed(2)),w0-7,y+4)
   c.textAlign='center';c.fillText(n*25+'%',w0+w1*n/4,h-6);c.textAlign='right'
  }
  $('cmpLabel').textContent=rel?'距起点 / 各自最大值':'距起点（公里）'
  c.beginPath();c.moveTo(w0+w1*x,7);c.lineTo(w0+w1*x,10+hh);c.strokeStyle='#667c77';c.stroke()
  tracks.forEach((t,i)=>{
   const s=t.lo+x*t.dur,k=indexAt(t,s),max=t.dist[t.top],col=i?'#b45d20':'#096960'
   const gap=k+1<t.pts.length&&gapAt(t,k+1)&&s>t.pts[k][0]
   $('info'+i).innerHTML=`<strong>${gap?'定位间断':km(t.dist[k])}</strong><span>${date(s)} UTC<br>最远 ${km(max)}<br>跨度 ${span(t.dur)}</span>`
   trace(c,t,t.dist,rel?max:high,w0,10,w1,hh,col)
   if(!gap)dot(c,w0+w1*x,10+hh*(1-t.dist[k]/Math.max(1e-9,rel?max:high)),4.2,col,'#fff',1.6)
  })
 }
 $('together').onpointerdown=e=>{
  const b=$('together').getBoundingClientRect()
  $('relTime').value=Math.round(clamp((e.clientX-b.left-55)/(b.width-69),0,1)*100);update()
 }
 for(const i of [0,1])$('cmp'+i).onchange=()=>{
  if(get(0)===get(1))$('cmp'+(1-i)).value=(trips.indexOf(get(i))+1)%trips.length
  update()
 }
 $('relTime').oninput=update;$('cmpMode').onchange=update
 $('openOther').onclick=()=>choose(get(1))
 const observer=new ResizeObserver(()=>{if($('together'))update()})
 observer.observe($('together'))
 $('sheet').addEventListener('close',()=>observer.disconnect(),{once:true})
 update()
}
$('compare').onclick=compare
// Readers accept one time-ordered or sortable path per file. Parsing never sends data off-device.
function tabular(s){
 s=s.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trimEnd()
 const separator=s.split('\n',1)[0].includes('\t')?'\t':','
 const rows=[]
 let row=[],cell='',quoted=false,ended=false
 for(let i=0;i<=s.length;i++){
  const c=s[i]??'\n'
  if(quoted){
   if(c==='"'&&s[i+1]==='"'){cell+='"';i++}
   else if(c==='"'){quoted=false;ended=true}
   else cell+=c
  }else if(c===separator||c==='\n'){
   row.push(cell.trim());cell='';ended=false
   if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
  }else if(ended)throw Error('引号后需要分隔符，请检查 CSV 格式。')
  else if(c==='"'&&!cell)quoted=true
  else cell+=c
  if(rows.length>12001)throw Error('单条轨迹最多支持 12,000 个点。')
 }
 if(quoted)throw Error('CSV 引号没有配对。')
 return rows
}
function timestamp(v){
 const m=/^(\d{4})-(\d{2})-(\d{2})[T ](\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?(Z|[+-]\d\d:\d\d)?$/i.exec(v)
 if(!m||+m[1]<1900||+m[1]>2199||+m[2]<1||+m[2]>12||+m[3]<1||+m[3]>new Date(Date.UTC(+m[1],+m[2],0)).getUTCDate()||+m[4]>23||+m[5]>59||+(m[6]||0)>59)return NaN
 const zone=m[8]||'Z'
 if(zone.length>1&&(+zone.slice(1,3)>14||+zone.slice(4)>59||+zone.slice(1,3)===14&&+zone.slice(4)))return NaN
 return Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]||'00'}.${(m[7]||'').padEnd(3,'0')}${zone.toUpperCase()}`)/1000
}
function readPath(text,name){
 if(text.length>2500000)throw Error('输入文本过长，请缩小到 2 MB 内。')
 let rows
 if(/\.gpx$/i.test(name)||text.trimStart().startsWith('<')){
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('不接受带文档类型或实体声明的 GPX。')
  const xml=new DOMParser().parseFromString(text,'application/xml')
  if(xml.querySelector('parsererror')||xml.documentElement.localName!=='gpx')throw Error('GPX 文档格式有误。')
  const seg=xml.getElementsByTagNameNS('*','trkseg')
  if(seg.length!==1)throw Error('请使用只有一个 trkseg 的 GPX。多段请拆分，以免跨段连线。')
  rows=Array.from(seg[0].getElementsByTagNameNS('*','trkpt'),p=>[p.getElementsByTagNameNS('*','time')[0]?.textContent.trim(),p.getAttribute('lon'),p.getAttribute('lat')])
 }else{
  const data=tabular(text),head=(data.shift()||[]).map(t=>t.toLowerCase())
  function field(list,optional=false){
   const count=head.filter(a=>list.includes(a)).length
   if(count===0&&optional)return -1
   if(count!==1)throw Error('表头请保留一列 '+list[0]+'。')
   return head.findIndex(k=>list.includes(k))
  }
  const time=field(['date','time','timestamp','utc','时间','时间utc']),lon=field(['lon','longitude','lng','经度']),lat=field(['lat','latitude','纬度']),tag=field(['id','编号'],true)
  if(tag!==-1&&new Set(data.map(r=>r[tag])).size>1)throw Error('检测到多个编号，请按个体分别导入。')
  rows=data.map(r=>[r[time],r[lon],r[lat]])
 }
 if(rows.length<2||rows.length>12000)throw Error('一条轨迹需要 2–12,000 个定位点。')
 const numeric=s=>typeof s==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?$/.test(s.trim())?Number(s):NaN
 const raw=rows.map(([date,x,y],i)=>{
  const stamp=timestamp(date),lon=numeric(x),lat=numeric(y)
  if(!Number.isFinite(stamp))throw Error(`第 ${i+1} 个点的时间不合法。示例 2024-07-21T09:40:00Z。`)
  if(!(Math.abs(lon)<=180&&Math.abs(lat)<=85))throw Error(`第 ${i+1} 个点缺少坐标或超出范围。经度 ±180°，纬度 ±85°。`)
  return [stamp,lon,lat,'']
 }).sort((a,b)=>a[0]-b[0])
 const diffs=raw.slice(1).map((p,i)=>p[0]-raw[i][0]).sort((a,b)=>a-b)
 if(!diffs[0])throw Error('存在相同时间的定位，请先核对。')
 const lons=raw.map(p=>wrap((p[1]-raw[0][1])*rad))
 if(Math.max(...lons)-Math.min(...lons)>Math.PI)throw Error('当前仅支持经向跨度不超过 180° 的单段轨迹。')
 const median=(diffs[Math.floor(diffs.length/2)]+diffs[Math.floor((diffs.length-1)/2)])/2
 const title=(name||'本地行程').slice(0,90)
 return prepare({id:'local-'+trips.length,title,art:'user',raw,picks:raw.map((_,i)=>i),window:0,gap:Math.max(300,median*5),events:[],outside:0,excluded:0,duplicates:0})
}
function importing(){
 stop()
 const example='time,lon,lat\n2025-04-02T02:00:00Z,150.21,-36.254\n2025-04-02T02:03:00Z,150.202,-36.262\n2025-04-02T02:08:00Z,150.199,-36.268'
 dialog('导入自己的轨迹',`<div class="stack"><div>选择一个带时间的单段 GPX，或 CSV、TSV 文件。也可以直接粘贴表格。</div>
 <input id="pathFile" hidden type="file" accept=".csv,.tsv,.gpx,.txt"><button id="pickFile" class="btn">${ico('FolderOpen')}选择本地文件</button>
 <textarea rows="5" id="pasted" placeholder="${example}" aria-label="粘贴轨迹表格"></textarea>
 <small>示例为虚构格式。必需列 time、lon、lat，也接受时间、经度、纬度。时间可带 Z 或时区偏移，省略时按 UTC。经纬度为十进制度，纬度限制 ±85°。仅支持单个编号，按时间排序，重复时刻需先处理。</small>
 <button class="btn primary" id="loadText">打开粘贴的轨迹</button>
 <div id="inputErr" class="err" role="alert"></div>
 <small>上限 2 MB，2–12,000 点。文件只在本地读取，关闭或刷新后清除。请留意个人位置隐私。</small></div>`)
 function confirm(text,name){
  try{
   const track=readPath(text,name)
   trips.push(track);choose(track);hint('已按时间排序，共 '+num(track.raw.length)+' 个位置。只在本页保留。')
  }catch(e){$('inputErr').textContent=e.message}
 }
 $('pickFile').onclick=()=>$('pathFile').click()
 $('pathFile').onchange=async e=>{
  const input=e.target,f=input.files[0];if(!f)return
  input.value=''
  if(f.size>2*1024*1024){$('inputErr').textContent='文件大于 2 MB';return}
  try{const text=await f.text();if(input.isConnected&&$('sheet').open)confirm(text,f.name)}catch{if(input.isConnected)$('inputErr').textContent='文件读取失败，请保存为 UTF-8 编码。'}
 }
 $('loadText').onclick=()=>confirm($('pasted').value,'粘贴的轨迹 '+(trips.length-8))
}
$('import').onclick=importing
function saveCSV(raw=false){
 const t=cur,src=manual(t)?'本地轨迹':'https://doi.org/10.5061/dryad.qz612jmjw'
 const head=['id','time','lon','lat','lc','smaj_m','smin_m','eor_deg','replay','km_from_first_replay','gap_before','source']
 const ranks=new Map(t.picks.map((k,j)=>[k,j]))
 const records=raw?t.raw.map((_,k)=>k):t.picks
 csvsave('逐浪-'+t.id+'-'+(raw?'原始定位':'回放点')+'.csv',[head,...records.map(k=>{
  const a=t.raw[k],j=ranks.get(k)
  return [t.id,iso(a[0]),a[1],a[2],a[3],a[4]??'',a[5]??'',a[6]??'',j!==undefined?1:0,j!==undefined?+t.dist[j].toFixed(5):'',j===undefined?'':gapAt(t,j)?1:0,src]
 })])
}
function saveCard(){
 clearHover();redraw()
 const t=cur,p=t.pts[point],w=Math.max(810,mapW),h=Math.round(w*mapH/mapW),header=103,footer=98
 const el=document.createElement('canvas'),ctx=context(el,w,header+h+footer,Math.min(2,3500/Math.max(w,header+h+footer)))
 ctx.fillStyle='#f4f7f1';ctx.fillRect(0,0,w,h+header+footer)
 ctx.fillStyle='#0a574e';ctx.font='bold 30px "Microsoft YaHei",sans-serif';ctx.fillText('逐浪   /   '+label(t),32,47)
 ctx.font='16px "Segoe UI","Microsoft YaHei"';ctx.fillStyle='#456864'
 ctx.fillText((manual(t)?'本地轨迹':t.id)+'   ·   '+date(t.lo).slice(0,10)+'  —  '+date(t.hi).slice(0,10)+'   ·   '+num(t.pts.length)+' 个回放点',32,80)
 ctx.textAlign='right';ctx.fillStyle='#173e3a';ctx.font='bold 23px "Microsoft YaHei",sans-serif';ctx.fillText('距起点 '+km(t.dist[point]),w-32,46)
 ctx.font='16px "Segoe UI",sans-serif';ctx.fillText(date(p[0],true)+' UTC',w-32,80)
 ctx.fillStyle='#113750';ctx.fillRect(0,header,w,h)
 for(const id of ['terrain','route','live'])ctx.drawImage($(id),0,header,w,h)
 const base=header+h+36
 ctx.textAlign='left';ctx.fillStyle='#234641';ctx.font='16px "Microsoft YaHei",sans-serif'
 ctx.fillText('定位 '+latlon(p,4)+'   ·   金色为已回放'+($('showFuture').checked?'，浅色为后续':'')+(gapNow()?'   ·   当前处于定位间断':'')+($('showRaw').checked?'   ·   含原始点':''),32,base,w-64)
 ctx.fillStyle='#52736f';ctx.font='14px "Segoe UI","Microsoft YaHei"'
 ctx.fillText((manual(t)?'Local data': 'Jonsen et al. 2022 · doi.org/10.5061/dryad.qz612jmjw')+'    /    NOAA ETOPO1    /    观测点示意连线，仅供参考',32,base+32,w-64)
 el.toBlob(blob=>{if(blob)download('逐浪-'+t.id+'-'+date(p[0]).slice(0,10)+'.png',blob);else hint('图像保存失败，请尝试缩小页面尺寸。')},'image/png')
}
$('export').onclick=()=>{
 stop()
 dialog('导出旅程',`<div class="stack"><h3>${esc(label(cur))} · ${esc(cur.title||cur.id)}</h3>
 <button class="btn primary" id="png">${ico('ImageDown')}当前地图 PNG</button>
 <button class="btn" id="allCSV">${ico('Route')}全程回放点 CSV · ${num(cur.pts.length)} 条</button>
 ${manual(cur)?'':`<button class="btn" id="rawCSV">${ico('FileDown')}全部原始定位 CSV · ${num(cur.raw.length)} 条</button>`}
 ${cur.events.length?`<button class="btn" id="eventCSV">${ico('Fish')}范围内捕食推断 CSV · ${num(cur.events.length)} 条</button>`:''}
 <small>图片保留当前地图范围及图层，右上角的时间是标记点的定位时间。CSV 统一按时间排序，replay 为 1 表示已选作回放点。轨迹含坐标，请留意位置隐私。</small></div>`)
 $('png').onclick=()=>{closeDialog();saveCard()}
 $('allCSV').onclick=()=>saveCSV()
 if($('rawCSV'))$('rawCSV').onclick=()=>saveCSV(true)
 if($('eventCSV'))$('eventCSV').onclick=()=>csvsave('逐浪-'+cur.id+'-捕食推断.csv',[['id','dive_id','time','type','source'],...cur.events.map(([t,d])=>[cur.id,d,iso(t),'inferred','https://doi.org/10.5061/dryad.qz612jmjw'])])
}
let resizeTimer
const resize=new ResizeObserver(()=>{
 clearTimeout(resizeTimer)
 resizeTimer=setTimeout(()=>{
  if(!mapW)return
  const old=[cx,cy,zoom];globeTile=null;fitMap()
  if(old[2]!==1){[cx,cy,zoom]=old;zoom=clamp(zoom,minZoom(),maxZoom());fixBounds();redraw()}
  drawChart();setTime(stamp)
 },145)
})
async function start(){
 const openFromLink=()=>choose(getTrack(location.hash.slice(1))||trips[0])
 openFromLink();window.addEventListener('hashchange',openFromLink)
 resize.observe($('atlas'))
 try{
  for(const g of grids){
   await unpack(g)
   if(g.name==='planet'){redraw();$('load').hidden=true}
  }
  redraw();document.body.dataset.ready='true'
 }catch(e){$('load').textContent='地形未能解压，请使用新版 Chrome 或 Edge。仍可回放轨迹。';$('load').hidden=false;console.warn(String(e))}
}
start()
