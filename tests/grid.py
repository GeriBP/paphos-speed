import sys,glob
for p in glob.glob('/tmp/venv/lib/python3*/site-packages'): sys.path.insert(0,p)
from PIL import Image
out,*n=sys.argv[1:]
cols=3 if len(n)>4 else 2; w=1800//cols; h=int(w*.72); rows=-(-len(n)//cols)
W=Image.new('RGB',(1800,rows*h))
for i,k in enumerate(n):
    try: im=Image.open(k).convert('RGB')
    except Exception as e: print(k,e); continue
    im.thumbnail((w-4,h-4)); 
    if im.width<w-60 and im.height<h-60: s=min((w-4)/im.width,(h-4)/im.height); im=im.resize((int(im.width*s),int(im.height*s)))
    W.paste(im,(i%cols*w,i//cols*h))
W.save(out,quality=88)
