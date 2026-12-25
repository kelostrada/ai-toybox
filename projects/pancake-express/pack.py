"""Crop and pack with a clear gutter to keep the edges clean on Safari."""
from PIL import Image
from pathlib import Path
import json
import os
os.chdir(Path(__file__).parent)
dest=Path('../../public/pancake-express/art')
dest.mkdir(exist_ok=True)
index={}
sheets=[]
def pack(items):
    def save():
        name='tray'+str(len(sheets))+'.webp'
        sheets.append(name)
        sheet.crop((0,0,right,y+tall+4)).save(dest/name,quality=92,method=5)
    x=y=4
    right=tall=0
    size=2048
    sheet=Image.new('RGBA',(size,size))
    for name,pic,w,ax,ay in sorted(items,key=lambda row:-row[1].height):
        if x+pic.width+4>size: x,y,tall=4,y+tall+8,0
        if y+pic.height+4>size:
            save()
            x=y=4
            right=tall=0
            sheet=Image.new('RGBA',(size,size))
        sheet.paste(pic,(x,y))
        index[name]=[len(sheets),x,y,*pic.size,round(w,6),round(ax,3),round(ay,3)]
        x+=pic.width+8
        right=max(x-4,right)
        tall=max(tall,pic.height)
    if right:save()
items=[]
for p in sorted(Path('build').glob('*.json')):
    if p.stem=='demo':continue
    width,up=json.loads(p.read_text())
    img=Image.open(p.with_suffix('.png')).convert('RGBA')
    k=width*100/img.width
    box=img.getbbox()
    if min(box[:2])<=0 or max(box[2:])>=img.width: print('Check crop',p.stem,box)
    items.append((p.stem,img.crop(box),k,img.width/2-box[0],img.height/2+up*100/k-box[1]))
pack(items)
(dest/'index.js').write_text('window.PancakeArt='+json.dumps([sheets,index],separators=(',',':'))+';\n')
print(len(index),'parts in',len(sheets),'sheets')
