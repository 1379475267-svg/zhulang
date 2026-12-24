const {chromium}=require('playwright-core'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const work=__dirname
let b,errors=[],requests=[],p
const open=async(name,w=1440,h=900,other={})=>{
 const f=process.env.HTML_PATH||path.resolve(__dirname,'..',name+'.html')
 b=b||await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true,args:['--mute-audio']})
 const page=await b.newPage({viewport:{width:w,height:h},acceptDownloads:true,locale:'zh-CN',...other})
 page.on('pageerror',e=>{console.log('error',e.message.slice(0,175),String(e.stack).slice(0,305));errors.push(e.message.slice(0,180))})
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,170))})
 page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url().slice(0,95))})
 await page.context().setOffline(true);page.setDefaultTimeout(9500)
 await page.goto(pathToFileURL(f).href)
 return page
}
async function snap(fname,fullPage=true){await p.screenshot({path:path.resolve(work,fname+'.png'),fullPage,animations:'disabled'})}
const wait=async f=>await p.waitForFunction(f,null,{timeout:7500})
const size=async()=>await p.evaluate(()=>[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight])
const download=async selector=>{const [file]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);console.log('download',file.suggestedFilename().slice(0,76));return fs.readFileSync(await file.path())}
const test=fn=>fn().then(()=>{assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);console.log('PASS, no JS exceptions or online requests')}).catch(e=>{console.error(String(e.stack).slice(0,1600));process.exitCode=1}).finally(async()=>{await b?.close()})
const go=async i=>{await p.click('#browse');await p.click(`[data-trip="${i}"]`)}
const content=async name=>await p.textContent('#'+name)
const ok=async (fn,msg)=>assert.ok(await p.evaluate(fn),msg)
const parse=buf=>buf.toString('utf8').replace(/^\ufeff/,'').trimEnd().split(/\r?\n/).map(s=>s.slice(1,-1).split('","'))
test(async()=>{
 p=await open('逐浪')
 await wait(()=>document.body.dataset.ready==='true')
 await ok(()=>grids.every(g=>g.values.length===g.width*g.height&&g.values.every(e=>e>=g.minimum&&e<=g.maximum)))
 const terrain=await p.evaluate(()=>[...new Set($('terrain').getContext('2d').getImageData(0,0,104,100).data)].length)
 assert.ok(terrain>=74)
 const rawCounts=[3930,4874,4800,3558,5073,2293,2332,2763,3310],kept=[442,638,492,362,721,531,520,614,832],eventCounts=[0,0,0,0,0,49,1139,825,3773]
 let rawTotal=0,replay=0,events=0
 for(let i=0;i<9;i++){
  await go(i)
  const track=await p.evaluate(()=>{
   const t=cur
   return [t.id,t.raw.length,t.picks.length,t.events.length,t.outside,t.gaps.length,Math.max(...t.dist),t.dist[t.top],t.bins.reduce((a,b)=>a+b,0)]
  })
  console.log(track[0],track[1],track[2],track[3],track[5],track[6].toFixed(3)+' km')
  assert.equal(track[1],rawCounts[i]);assert.equal(track[2],kept[i]);assert.equal(track[3],eventCounts[i]);assert.equal(track[4],i===6?11:0)
  assert.equal(track[6],track[7]);assert.equal(track[3],track[8]);rawTotal+=track[1];replay+=track[2];events+=track[3]
  await ok(()=>cur.pts.every((p,j)=>p===cur.raw[cur.picks[j]]&&(!j||p[0]>cur.pts[j-1][0])&&(!argos(cur)||(p[4]>=p[5]&&p[4]<=1e4&&p[3]!=='Z'))))
  await ok(()=>xy.every(([x,y])=>x>=0&&x<=mapW&&y>=0&&y<=mapH))
  await ok(()=>cur.pts.every((p,i)=>{let a=inverse(...xy[i]);return Math.abs(a[0]-p[1])<1e-7&&Math.abs(a[1]-p[2])<1e-7}))
  await p.click('#toFar');await ok(()=>point===cur.top&&cur.pts[point][0]===stamp)
  await p.click('#readout');assert.ok((await content('dialogBody')).includes('实际定位时间'))
  await p.click('#howFiltered');assert.ok((await content('dialogBody')).includes('回放点数'));await p.click('#closeDialog')
  await p.click('#startOver');await ok(()=>point===0&&stamp===cur.lo)
  await p.click('#forward');await ok(()=>point===1)
  await p.click('#back');await ok(()=>point===0)
  await p.click('#play');await wait(()=>playing&&stamp>cur.lo+.001*cur.dur)
  await p.click('#play');await ok(()=>!playing)
  await p.click('#toNext')
  if(i<5){await ok(()=>gapNow()&&stamp>cur.pts[point][0]&&!$('keyGap').hidden);await p.selectOption('#chartType','err')}
  else await ok(()=>cur.events.some(a=>a[0]===stamp)&&cur.pts[point][0]<=stamp)
  await p.selectOption('#chartType','range')
 }
 assert.equal(rawTotal,32933);assert.equal(events,5786)
 console.log('raw',rawTotal,'replay',replay,'events',events)
 await go(0)
 await p.click('#layers');await p.check('#showRaw');await p.uncheck('#showFuture');await p.uncheck('#showGrid');await p.uncheck('#showError')
 await ok(()=>!$('keyRaw').hidden&&$('keyFuture').hidden)
 for(let k of ['showRaw','showFuture','showGrid','showError'])await p.click('#'+k)
 await p.click('#layers');await p.click('#zoomIn');await ok(()=>zoom>1)
 await p.click('#locate');await ok(()=>Math.abs(xy[point][0]-mapW*.5)<1)
 const m=await p.locator('#live').boundingBox()
 await p.mouse.move(m.x+200,m.y+200);await p.mouse.down();await p.mouse.move(m.x+310,m.y+289,{steps:5});await p.mouse.up()
 await wait(()=>Math.abs(xy[point][0]-mapW*.5)>30)
 await p.click('#fit');await ok(()=>zoom===1)
 const xyClick=await p.evaluate(()=>xy[123]);await p.mouse.click(m.x+xyClick[0],m.y+xyClick[1])
 await ok(()=>Math.abs(point-123)<4)
 const scr=await p.locator('#scrub').boundingBox()
 await p.mouse.click(scr.x+scr.width*.24,scr.y+20);await ok(()=>Math.abs(progress-.24)<.005)
 await p.keyboard.press('End');await ok(()=>stamp===cur.hi);await p.keyboard.press('Home');await ok(()=>stamp===cur.lo)
 await p.click('#compare');await p.selectOption('#cmp1','4');await p.selectOption('#cmpMode','km')
 await p.locator('#relTime').press('ArrowRight');assert.equal(await content('relPct'),'51%')
 await p.click('#openOther');await ok(()=>cur.id==='hp6-749-19')
 await p.click('#export');const png=await download('#png')
 assert.equal(png.toString('ascii',1,4),'PNG');assert.ok(png.readUInt32BE(16)>=1400&&png.readUInt32BE(20)>700)
 const picture=await p.evaluate(async b64=>{const b=await createImageBitmap(await (await fetch('data:image/png;base64,'+b64)).blob());const c=document.createElement('canvas').getContext('2d');c.drawImage(b,0,0,300,150);return [b.width,b.height,new Set(c.getImageData(0,0,300,150).data).size]},png.toString('base64'))
 console.log('PNG decoded',picture);assert.ok(picture[2]>185)
 await go(6)
 await p.click('#export')
 const file=await download('#allCSV'),selected=parse(file),raw=parse(await download('#rawCSV')),capture=parse(await download('#eventCSV'))
 assert.equal(raw.length,2333);assert.equal(selected.length,521);assert.equal(capture.length,1140)
 assert.equal(raw.filter(x=>x[8]==='1').length,520);assert.equal(capture[1][3],'inferred')
 assert.ok(selected.every((r,i)=>!i||(r[0]==='G124m10'&&Number.isFinite(Date.parse(r[1]))&&Number(r[2])>140&&Number(r[3])<0)))
 await p.click('#closeDialog')
 await p.click('#import');await p.setInputFiles('#pathFile',{name:'round-trip.csv',mimeType:'text/csv',buffer:file})
 await wait(()=>manual(cur));await ok(()=>cur.raw.length===520&&cur.raw.every((r,i)=>r.slice(0,3).every((a,j)=>a===trips[6].pts[i][j])))
 await p.click('#import')
 const bad=[
  ['date,lon,lat\n2024-01-02,,1\n2024-01-03,2,3','时间'],
  ['date,lon,lat\n2024-01-02 10:10,,1\n2024-01-03 10:10,2,3','坐标'],
  ['date,lon,lat\n2024-02-31T01:01:00Z,140,24\n2024-01-02T02:00:00Z,2,3','时间'],
  ['date,lon,lat\n2024-01-02T01:01:00Z,140,24\n2024-01-02T09:01:00+08:00,2,3','相同时间'],
  ['id,time,lon,lat\nA,2024-01-02T01:01:00Z,140,24\nB,2024-01-02T09:01:00+08:00,2,3','多个编号'],
  ['时间\t经度\t纬度\n2024-01-02T01:01:00Z\t140\t24\n2024-01-02T09:01:00Z\t2\t','坐标'],
  ['<gpx><trk><trkseg/><trkseg/></trk></gpx>','多段'],
  ['<gpx><trk><trkseg><trkpt/></trk></gpx>','格式']
 ]
 for(const [s,msg]of bad){
  await p.fill('#pasted',s);await p.click('#loadText');assert.ok((await content('inputErr')).includes(msg),s)
 }
 await p.fill('#pasted','时间\t纬度\t经度\n2025-02-14 00:00:00\t0\t-179\n2025-02-13T23:00:00Z\t0\t179');await p.click('#loadText')
 await ok(()=>manual(cur)&&cur.pts.length===2&&Math.abs(cur.dist[1]-222.39016)<.001&&cur.pts[0][1]===179&&xy[1][0]>xy[0][0])
 await p.click('#import')
 await p.setInputFiles('#pathFile',{name:'track.gpx',mimeType:'application/gpx+xml',buffer:Buffer.from('<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg><trkpt lat="0" lon="1"><time>2020-01-01T00:00:00.000Z</time></trkpt><trkpt lat="0" lon="2"><time>2020-01-01T00:01:01.123Z</time></trkpt></trkseg></trk></gpx>')})
 await wait(()=>cur.title==='track.gpx')
 await ok(()=>cur.pts.length===2&&Math.abs(cur.dur-61.123)<.0001&&Math.abs(cur.dist[1]-111.195)<.001)
 await p.reload();await wait(()=>document.body.dataset.ready==='true');await ok(()=>trips.length===9)
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(225)
 await p.click('#mobileSwitch');await p.click('[data-trip="8"]');await p.click('#play');await wait(()=>playing);await p.click('#play')
 await p.click('#toNext');await ok(()=>cur.id==='L013m01'&&$('chartType').value==='hits')
 await p.click('#compare');await p.selectOption('#cmp1','1');await p.click('#openOther')
 await ok(()=>cur.id==='ct160-307-20');assert.equal((await size())[2],390)
 console.log('Playback, layers, coordinate inversion, data/PNG, CSV/TSV/GPX, bad inputs, relative comparison & phone layout checked.')
})
