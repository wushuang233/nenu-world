"""Regenerate the small sign outline subset from the locally installed Noto CJK font.
The game needs only the triangles, never the font file or these curves."""
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
import sys,json
font=TTFont(sys.argv[1] if len(sys.argv)>1 else '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',fontNumber=2)
gs=font.getGlyphSet(); cmap=font.getBestCmap()
class Outline(BasePen):
 def __init__(self):super().__init__(gs);self.lines=[]
 def _moveTo(self,p):self.contour=[p]
 def _lineTo(self,p):
  if p!=self.contour[-1]:self.contour.append(p)
 def _curveToOne(self,a,b,c):
  d=self.contour[-1]
  for i in range(1,5):
   t=i/4;k=1-t
   self._lineTo(tuple(round(d[j]*k**3+3*a[j]*k*k*t+3*b[j]*k*t*t+c[j]*t**3,1) for j in [0,1]))
 def _closePath(self):
  if self.contour[0]==self.contour[-1]:self.contour.pop()
  if len(self.contour)>=3:self.lines.append(self.contour)
p={}
for x in sorted(set('学生二食堂超市综合体育馆日星春夏秋月华一食堂东北师范大学净月校区信息科学与技术学院传媒科学学院环境学院综合教学楼政法学院冬华公寓勤奋创新为人师表图书馆YUE CHUN XING RI DONG HUA DORMITORY')):
 pen=Outline();gs[cmap[ord(x)]].draw(pen);p[x]=pen.lines
with open('lettering.json','w') as f:json.dump(p,f,ensure_ascii=False,separators=(',',':'))

