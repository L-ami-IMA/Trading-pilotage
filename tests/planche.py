import sys
from PIL import Image
out=sys.argv[1]; L=[Image.open(f).convert('RGB') for f in sys.argv[2:]]
w=max(i.width for i in L); h=max(min(i.height,1372*2) for i in L)
o=Image.new('RGB',(len(L)*(w+16),h),(60,60,60))
for i,c in enumerate(L):o.paste(c,(i*(w+16),0))
o.save(out)
