"""可选工具。按 assets/地形索引.json 的 DAP2 链接自行下载到同一文件夹，
然后传入该目录路径。构建单文件应用时直接使用随附的压缩栅格，无需本步骤。
"""
import struct, gzip, hashlib, sys, json
from pathlib import Path
from array import array

regions={"planet":[-90,90,-180,180,12],"northern":[37,72,-79,-32,2],"southern":[-77,-42,49,135,2],"australia":[-38,-34,148,152,1]}
links={
  "planet.dods": "https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.dods?altitude%5B(-90):12:(90)%5D%5B(-180):12:(180)%5D",
  "northern.dods": "https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.dods?altitude%5B(37):2:(72)%5D%5B(-79):2:(-32)%5D",
  "southern.dods": "https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.dods?altitude%5B(-77):2:(-42)%5D%5B(49):2:(135)%5D",
  "australia.dods": "https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.dods?altitude%5B(-38):1:(-34)%5D%5B(148):1:(152)%5D"
}
sha=lambda raw:hashlib.sha256(raw).hexdigest()
root=Path(__file__).resolve().parents[1]/'assets'
def grid(name,directory):
    lo,hi,left,right,step=regions[name]
    height=(hi-lo)*60//step+1
    width=(right-left)*60//step+1
    path=directory/(name+'.dods')
    blob=path.read_bytes()
    raw=blob.split(b'Data:\n',1)[1]
    size=width*height
    assert struct.unpack_from('>2I',raw)==(size,size)
    start=size*4+8
    for n,minimum in [(height,lo),(width,left)]:
        assert struct.unpack_from('>2I',raw,start)==(n,n)
        coords=struct.unpack_from('>'+str(n)+'d',raw,start+8)
        assert all(abs(y-(minimum+j*step/60))<1e-6 for j,y in enumerate(coords))
        start+=8+8*n
    assert start==len(raw)
    values=array('i',raw[8:8+size*4])
    assert values.itemsize==4
    if sys.byteorder=='little':values.byteswap()
    assert -12000<=min(values)<=max(values)<=9000
    # 以南端开始，保留每行首值，其他列减前一列，整数米无损。
    delta=array('h',(z-(values[k-1] if k%width else 0) for k,z in enumerate(values)))
    assert delta.itemsize==2
    if sys.byteorder=='big':delta.byteswap()
    packed=gzip.compress(delta.tobytes(),compresslevel=7,mtime=0)
    file=name+'.i16.gz'
    (root/file).write_bytes(packed)
    print(name,width,height,min(values),max(values),len(packed))
    return dict(name=name,file=file,west=left,south=lo,width=width,height=height,minutes=step,
                minimum=min(values),maximum=max(values),source=links[path.name],
                originalSha256=sha(blob),sha256=sha(packed))

if __name__=='__main__':
    if len(sys.argv)!=2:raise SystemExit('python 地形.py <包含四份 .dods 的目录>')
    results=[grid(name,Path(sys.argv[1])) for name in regions]
    (root/'地形索引.json').write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')
