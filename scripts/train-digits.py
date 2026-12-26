# Optional offline training from repository root with Pillow, NumPy, sklearn and DejaVu/Noto fonts. No production input.
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,json,glob
from sklearn.linear_model import LogisticRegression
rng=np.random.default_rng(49)
X=[];Y=[]
fonts=[p for p in sorted(glob.glob('/usr/share/fonts/truetype/**/*.ttf',recursive=True)) if any(x in p for x in ('DejaVuSans.','DejaVuSans-Bold.','NotoSansArabic-','NotoKufiArabic-','NotoNaskhArabic-'))]
for path in fonts:
 for size in [18,23,31,44,55]:
  font=ImageFont.truetype(path,size)
  for code in (0x6f0,0x660,48):
   for d in range(10):
    im=Image.new('L',(96,96),0)
    ImageDraw.Draw(im).text((48,48),chr(code+d),anchor='mm',font=font,fill=255)
    if not im.getbbox():continue
    for _ in range(6):
     a=np.array(im.filter(ImageFilter.GaussianBlur(rng.uniform(0,1.1))))>rng.uniform(70,165)
     yy,xx=np.where(a)
     if not len(xx):continue
     w=np.ptp(xx)+1;h=np.ptp(yy)+1
     features=np.zeros((12,12))
     np.add.at(features,((yy-yy.min())*12//h,(xx-xx.min())*12//w),1.)
     X.append([*np.minimum(1,features.flatten()*144/(w*h)),min(2,w/h),min(1,h/size)])
     Y.append(d)
model=LogisticRegression(C=2,max_iter=350).fit(X,Y)
print(len(X),model.score(X,Y))
open('src/lib/digit-weights.json','w').write(json.dumps({'weights':model.coef_.round(5).tolist(),'bias':model.intercept_.round(5).tolist()},separators=(',',':'))+'\n')
