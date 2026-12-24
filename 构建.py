"""Bundle locally, without Node, package managers, CDNs or a local web server."""
from pathlib import Path
import base64, json, hashlib, re
root=Path(__file__).resolve().parent
asset=root/"assets"
def text(name):return (root/name).read_text(encoding="utf8")
def b64(path):return base64.b64encode(path.read_bytes()).decode("ascii")
def data(p):
    mime={".mp3":"audio/mpeg",".wav":"audio/wav",".jpg":"image/jpeg",".png":"image/png"}[p.suffix]
    return "data:"+mime+";base64,"+b64(p)
def bundle(name,scripts,payload):
    photos={p.stem:data(p) for p in sorted(asset.glob("*.jpg"))}
    payload.update(images=photos,license=text("vendor/LICENSES.txt"),sources=text("来源.md"))
    page=text("src/index.html")
    page=page.replace("<!--style-->", "<style>\n"+text("src/style.css")+"\n</style>")
    linked=[text("vendor/"+s+".js") for s in scripts+["icons"]]
    raw=json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace("<",r"\u003c")
    code=linked+["const DATA="+raw+";",text("src/app.js")]
    for s in code:
        if "</script" in s.lower():raise ValueError("script terminator found")
    page=page.replace("<!--bundle-->", "\n".join("<script>\n"+s+"\n</script>" for s in code))
    result=root/(name+".html")
    result.write_text(page,encoding="utf8",newline="\n")
    print(result.name,len(result.read_bytes()),hashlib.sha256(result.read_bytes()).hexdigest())

import csv, gzip, math, statistics
from datetime import datetime, timezone
from collections import defaultdict

archive=root/'原始数据'

def utc(date):return int(datetime.fromisoformat(date).replace(tzinfo=timezone.utc).timestamp())
def nice(t):return datetime.fromtimestamp(t,timezone.utc).strftime("%Y-%m-%d %H:%M")
def read(name):
    with (archive/(name+'.csv')).open(encoding='utf-8-sig',newline='') as f:
        yield from csv.DictReader(f)

def prepare(key,art,raw,events):
    # 按时间排序，同秒取 smaj 最小的合格记录。保留原始点，便于在地图上核查筛选。
    gps=art=='penguin'
    window,gap=(60,300) if gps else (21600,86400)
    duplicate=removed=0
    choice={}
    raw.sort(key=lambda r:r[0])
    for i,r in enumerate(raw):
        assert all(map(math.isfinite,r[:3])) and -180<=r[1]<=180 and -85<=r[2]<=85
        if not gps and (r[3]=='Z' or not 0<r[4]<=10000):
            removed+=1
            continue
        if r[0] in choice:
            duplicate+=1
            if gps or raw[choice[r[0]]][4]<=r[4]:continue
        choice[r[0]]=i
    groups=defaultdict(list)
    for t,i in choice.items():groups[t//window].append(i)
    picks=[]
    # 同时间窗选离经纬度中位数最近的真实观测点。样本不跨经度 180°。
    for group in groups.values():
        x,y=(statistics.median(raw[i][j] for i in group) for j in (1,2))
        def metric(i):
            _,lon,lat,_,*e=raw[i]
            return ((lon-x)*math.cos(math.radians(y)))**2+(lat-y)**2,e[0] if e else 0,i
        picks.append(min(group,key=metric))
    # 固定两端为首末合格记录，防止 GPS 对齐的事件丢失。
    picks[0],picks[-1]=min(choice.values()),max(choice.values())
    assert len(picks)>1 and all(raw[i][0]<raw[j][0] for i,j in zip(picks,picks[1:]))
    lo,hi=raw[picks[0]][0],raw[picks[-1]][0]
    evt=sorted(ev for ev in events if lo<=ev[0]<=hi)
    skips=sum(raw[j][0]-raw[i][0]>gap for i,j in zip(picks,picks[1:]))
    print(key, len(raw), len(picks), "gaps",skips,nice(lo),nice(hi), "events",len(evt),"/",len(events))
    return dict(id=key,art=art,window=window,gap=gap,raw=raw,picks=picks,
                duplicates=duplicate,excluded=removed,events=evt,outside=len(events)-len(evt))

def data_set():
    manifest=json.loads((archive/'数据校验.json').read_text(encoding='utf8'))
    for name,entry in manifest.items():
        blob=(archive/name).read_bytes()
        if hashlib.sha256(blob).hexdigest()!=entry['sha256']:raise ValueError(name+" sha256")
    tags=defaultdict(list)
    for r in read('penguinfeeding'):tags[r['id']].append([utc(r['date']),int(r['dive_id'])])
    tracks=[]
    for file,art in [('sese','elephant'),('hase','harp'),('lipe','penguin')]:
        groups=defaultdict(list)
        for r in read(file):
            a=[utc(r['date']),float(r['lon']),float(r['lat']),r['lc']]
            if art!='penguin':a.extend(int(float(r[k])) for k in ('smaj','smin','eor'))
            groups[r['id']].append(a)
        for key in sorted(groups):tracks.append(prepare(key,art,groups[key],tags[key]))
    assert sum(len(r['raw']) for r in tracks)==32933 and len(tracks)==9
    assert sum(len(r['events'])+r['outside'] for r in tracks)==5797
    return tracks

def terrain():
    grids=json.loads(text('assets/地形索引.json'))
    for g in grids:
        b=(asset/g['file']).read_bytes()
        if hashlib.sha256(b).hexdigest()!=g['sha256']:raise ValueError(g['file']+" sha256")
        assert len(gzip.decompress(b))==g['width']*g['height']*2
        g['packed']=base64.b64encode(b).decode()
    return grids

if __name__=='__main__':
    bundle("逐浪",["internmap.min","d3-array.min","d3-geo.min","topojson-client.min"],
           dict(tracks=data_set(),grids=terrain(),world=json.loads(text('assets/land-50m.json'))))
