import sys
sys.path.insert(0,'/tmp/venv/lib/python3.12/site-packages')
import glob
for p in glob.glob('/tmp/venv/lib/python3*/site-packages'): sys.path.insert(0,p)
from PIL import Image
out,*n=sys.argv[1:]
W=Image.new('RGB',(1560,1000))
for i,k in enumerate(n):
    im=Image.open('/tmp/work/%s.jpg'%k).convert('RGB');im.thumbnail((515,495));W.paste(im,(i%3*520,i//3*500))
W.save(out,quality=88)
