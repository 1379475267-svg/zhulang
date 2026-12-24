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
test(async()=>{
 const mobile={hasTouch:true,isMobile:true,deviceScaleFactor:2}
 const swipe=async(el,from,to)=>{
  const box=await el.boundingBox()
  const session=await p.context().newCDPSession(p)
  const points=(x,y=.4)=>[{x:box.x+x*box.width,y:box.y+y*box.height,id:2,force:.6}]
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(from)})
  for(let i=1;i<=8;i++)await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(from+(to-from)*i/8)})
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await session.detach()
 }
 for(const width of [390,320]){
  p=await open('逐浪',width,width===390?844:684,mobile)
  await wait(()=>document.body.dataset.ready==='true')
  await p.tap('#mobileSwitch');await p.tap('[data-trip="8"]')
  await wait(()=>cur.id==='L013m01')
  const x=await p.evaluate(()=>cx)
  await swipe(p.locator('#live'),.4,.68)
  assert.ok(await p.evaluate(()=>cx)!==x)
  await p.tap('#fit');await wait(()=>Math.abs(cx-initialCX)<1e-8);await p.tap('#zoomIn');await wait(()=>zoom>1)
const mapBox=await p.locator('#live').boundingBox()
  const cdp=await p.context().newCDPSession(p)
  const fingers=d=>[1,-1].map((s,i)=>({x:mapBox.x+mapBox.width*.5+d*s,y:mapBox.y+mapBox.height*.47,id:i+1}))
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers(30)})
  for(const d of [40,50,60,70])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:fingers(d)})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await cdp.detach()
  await wait(()=>zoom>2.5&&touches.size===0)
  await p.tap('#layers');await p.tap('#showRaw');await p.tap('#layers')
  await swipe(p.locator('#scrub'),.25,.67)
  assert.ok(await p.evaluate(()=>Math.abs(progress-.67)<.035))
  await p.tap('#play');await wait(()=>playing);await p.tap('#play');await p.tap('#compare');await p.tap('#closeDialog')
  console.log(width,'map',await size());assert.equal((await size())[2],width)
  await p.close()
 }
})
