import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H=2400,1640; S=2; w,h=W//S,H//S
rng=np.random.default_rng(7)
def noise(cell,seed):
    r=np.random.default_rng(seed); g=r.random((h//cell+3,w//cell+3)).astype(np.float32)*255
    im=Image.fromarray(g.astype(np.uint8)).resize(((w//cell+3)*cell,(h//cell+3)*cell),Image.BICUBIC)
    return np.asarray(im,dtype=np.float32)[:h,:w]/127.5-1
def fbm(cell,oct,seed): 
    o=0;a=1;t=0
    for i in range(oct): o=o+a*noise(max(2,cell>>i),seed+i); t+=a; a*=.55
    return o/t
def blur(a,r): 
    lo,hi=a.min(),a.max(); im=Image.fromarray(((a-lo)/(hi-lo+1e-6)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)); return np.asarray(im,dtype=np.float32)/255*(hi-lo)+lo
main=[(330,330),(430,250),(500,265),(590,170),(740,150),(815,190),(835,300),(846,425),(884,430),(892,300),(925,170),(1060,120),(1190,165),(1330,125),(1500,170),(1570,250),(1690,235),(1800,330),(1790,440),(1730,510),(1800,570),(1910,575),(1985,640),(1900,720),(1790,740),(1740,800),(1640,805),(1590,860),(1500,850),(1430,900),(1400,960),(1450,1040),(1560,1030),(1650,1025),(1720,1075),(1830,1060),(1940,1130),(1985,1250),(1910,1330),(1930,1430),(2010,1530),(1890,1550),(1770,1480),(1640,1540),(1500,1500),(1430,1400),(1370,1290),(1325,1270),(1290,1370),(1210,1440),(1170,1540),(1050,1580),(930,1530),(790,1590),(660,1540),(590,1470),(450,1460),(400,1370),(290,1310),(320,1210),(270,1120),(390,1050),(330,1010),(230,960),(190,830),(260,750),(215,640),(290,540),(270,430)]
isles=[(2060,625,75,95),(2130,560,60,45),(2020,715,40,40),(2170,860,130,42),(2090,905,45,48),(2265,895,40,55),(2235,1110,82,78),(2090,1060,30,20),(1880,900,28,18),(2320,700,28,20),(130,1130,46,30),(170,1190,26,18),(110,560,30,40),(1700,140,56,26),(2060,1240,22,16)]
m=Image.new('L',(w,h),0); d=ImageDraw.Draw(m); d.polygon([(x/S,y/S) for x,y in main],fill=255)
for x,y,a,b in isles: d.ellipse([(x-a)/S,(y-b)/S,(x+a)/S,(y+b)/S],fill=255)
base=blur(np.asarray(m,dtype=np.float32)/255,6)
land=base-.5+.50*fbm(56,6,3)*np.clip(1.6-abs(base-.5)*2.6,0,1)
L=land>0
yy,xx=np.mgrid[0:h,0:w].astype(np.float32); X=xx*S; Y=yy*S
P={
'snow':{'Aurora Ice Bay':(660,265),'Fjord Harbour':(950,330),'Geyser Basin*':(1190,235),'Alpine Village':(1135,390),'Snowville':(1330,335),'Himalayan Trail*':(1510,315)},
'mount':{'Scottish Highlands*':(455,420),'Star Observatory*':(640,480),'Granite Valley':(490,610),'Redwood Fog*':(325,700),'Treehouse Village':(680,700),'The Long Hill':(470,800),'Temple Garden*':(340,900),'Crystal Cave':(650,840),'Bonebrook Valley':(500,965)},
'home':{'The Pines':(850,560),'The Moor':(1010,520),'The Gorge':(1160,552),'The River':(830,690),'The Woods':(985,680),'Peopleville':(1135,760),'The Rooftops':(1190,655),'City Park':(1300,730),'The Fairground':(1310,615),'The Old House':(960,810),'Market Square':(1100,860),'Tiny Town*':(1320,835),'The Greenhouse':(1420,790)},
'farm':{'Harvest Hollow':(1440,470),'Appletree Farm':(1500,590),'Lavender Valley*':(1620,470),'Lantern Lake & Fen':(1620,690),'Railway Halt*':(1690,585),'Steppe*':(1650,335)},
'coast':{'The Old Docks':(1360,935),'Venice':(1545,825),'Seaside':(1745,745),'Lighthouse Point':(1900,635),'Tidepool Cove*':(1640,1060),'The Reef':(1790,925),'Kettle Quay*':(2070,630),'Pirate Cove*':(2180,862),'Gull Crater Isle':(2235,1125)},
'dry':{'Sunset Savanna':(480,1130),'Wattle Creek':(450,1270),'Arches':(840,1070),'Rock Canyon':(1010,1050),'The Lantern Souk':(1180,1050),'Red Rock Desert*':(890,1200),'Tumbleford*':(1080,1185),'Dune Oasis':(660,1230),'Chimney Valley*':(640,1390),'Sunreed':(990,1350)},
'jungle':{'Jungle Lodge':(1730,1190),'Bamboo Mist':(1520,1160),'Floating Market':(1580,1310),'Night Market':(1905,1235),'Cenote Pueblo':(1760,1390),'Mangrove*':(1600,1430)}}
col={'snow':(236,242,247),'mount':(112,146,98),'home':(160,192,112),'farm':(198,206,116),'coast':(178,196,128),'dry':(222,184,122),'jungle':(72,142,84)}
wx=X+70*fbm(48,4,20); wy=Y+70*fbm(48,4,30); acc=np.zeros((h,w,3),np.float32); tot=np.zeros((h,w),np.float32)
D={}
for k,v in P.items():
    dm=np.min([np.hypot(wx-x,wy-y) for x,y in v.values()],axis=0); D[k]=dm
mn=np.min(list(D.values()),axis=0)
for k in P:
    ww=np.exp(-(D[k]-mn)/26); tot+=ww; acc+=ww[...,None]*np.array(col[k],np.float32)
C=acc/tot[...,None]
ridges=[([(560,440),(760,430),(960,455),(1220,470),(1400,400),(1590,370)],34,.8),([(420,480),(400,600),(410,730),(420,860),(560,900)],46,1.0),([(570,560),(590,680),(570,790)],34,.8),([(1360,1050),(1390,1160),(1400,1290)],38,.85),([(700,960),(860,970)],30,.5),([(760,1300),(850,1290)],24,.4)]
hm=np.zeros((h,w),np.float32); cone=np.hypot(X-2235,Y-1085)
for pts,rad,amp in ridges:
    best=np.full((h,w),1e9,np.float32)
    for (x1,y1),(x2,y2) in zip(pts,pts[1:]):
        t=np.clip(((wx-x1)*(x2-x1)+(wy-y1)*(y2-y1))/((x2-x1)**2+(y2-y1)**2),0,1)
        best=np.minimum(best,np.hypot(wx-x1-t*(x2-x1),wy-y1-t*(y2-y1)))
    hm=np.maximum(hm,amp*np.exp(-(best/rad)**2/1.6))
hm=np.maximum(hm,.8*np.exp(-((cone-24)/17)**2))
rid=1-abs(fbm(20,5,50))*1.9
elev=hm*(.45+.75*rid)*60+fbm(40,6,60)*7
gy,gx=np.gradient(elev); shade=np.clip(1-(gx+gy)*.13,.5,1.45)
rock=np.clip(hm*1.25-.2,0,1)[...,None]; C=C*(1-rock*.62)+np.array((142,134,122))*rock*.62
sn=np.clip((hm*rid-.55)*4,0,1)*np.clip((900-Y)/300,.0,1); C=C*(1-sn[...,None])+np.array((246,248,250))*sn[...,None]
C=C*(1+.07*fbm(8,3,80))[...,None]*shade[...,None]
dep=np.clip(blur(L.astype(np.float32),26)*2.1,0,1)[...,None]; sea=np.array((74,132,166))*(1-dep)+np.array((138,196,206))*dep; sea=sea*(1+.03*fbm(60,4,90))[...,None]
edge=np.clip(land/.05,0,1)[...,None]; C=C*edge+np.array((232,218,176))*(1-edge)
im=Image.fromarray(np.clip(np.where(L[...,None],C,sea),0,255).astype(np.uint8)).resize((W,H),Image.BICUBIC)
d=ImageDraw.Draw(im,'RGBA')
for n in('Venice','Tidepool Cove*','Night Market','The Old Docks','Seaside','Lighthouse Point','Fjord Harbour'):
    q=[p for v in P.values() for k,p in v.items() if k==n][0]; print(n,'to water',round(float(np.hypot(X-q[0],Y-q[1])[~L].min())))
def curve(pts,n=14):
    q=[pts[0]]+list(pts)+[pts[-1]]; o=[]
    for i in range(1,len(q)-2):
        a,b,c,e=q[i-1:i+3]
        for j in range(n):
            t=j/n; o.append(tuple(.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-e[k])*t*t+(3*b[k]-a[k]-3*c[k]+e[k])*t**3) for k in(0,1)))
    return o+[pts[-1]]
def river(pts,a=3,b=10):
    c=curve(pts,30)
    for i,(x,y) in enumerate(c[:-1]):
        s=a+(b-a)*i/len(c); x2,y2=c[i+1]; d.line([x,y,x2,y2],fill=(92,152,184,255),width=int(s)); d.ellipse([x-s/2,y-s/2,x+s/2,y+s/2],fill=(92,152,184,255))
pre=im.copy()
river([(590,610),(700,640),(760,740),(880,750),(1010,740),(1060,800),(1180,800),(1290,890),(1400,900),(1470,905)])
river([(790,960),(780,1100),(790,1200),(900,1300),(1000,1300),(1040,1420),(1090,1560)],3,14)
river([(1410,1200),(1500,1240),(1660,1250),(1690,1330),(1680,1450),(1700,1540)],3,16)
river([(1420,430),(1540,520),(1560,640),(1650,740),(1665,820)],3,8)
d.ellipse([1590,720,1660,752],fill=(92,152,184,255))
lm=Image.fromarray((L*255).astype(np.uint8)).resize((W,H),Image.BICUBIC); im=Image.composite(im,pre,lm); d=ImageDraw.Draw(im,'RGBA')
F=lambda s,i=2: ImageFont.truetype('/System/Library/Fonts/Avenir Next.ttc',s,index=i)
allp=[(n,k,p) for k,v in P.items() for n,p in v.items()]
isl={'Kettle Quay*','Pirate Cove*','Gull Crater Isle','The Reef'}
main_=[a for a in allp if a[0] not in isl]; live=[a for a in main_ if a[0][-1]!='*']; plan=[a for a in main_ if a[0][-1]=='*']; edges=[]; SEC={'Snowville','Jungle Lodge','Crystal Cave','Venice'}; secret=[a for a in live if a[0] in SEC]; live=[a for a in live if a[0] not in SEC]
def path_ok(a,b): 
    return all(L[min(h-1,int((a[1]+(b[1]-a[1])*t/20)/S)),min(w-1,int((a[0]+(b[0]-a[0])*t/20)/S))] for t in range(21))
off=[]
for n,k,p in main_:
    if not L[p[1]//S,p[0]//S]: off.append(n)
def dash(c,col,wd,on,offn):
    for i in range(0,len(c)-on,on+offn): d.line(c[i:i+on+1],fill=col,width=wd)
def cost(i,r): return math.dist(i[2],r[2])*(1 if i[1]==r[1] else 1.15)+(0 if path_ok(i[2],r[2]) else 900)
nm={a[0]:a for a in main_}
man=[('Peopleville','City Park',[]),('Peopleville','The Old House',[]),('Market Square','The Lantern Souk',[]),('Arches','Sunset Savanna',[(660,1075)]),('City Park','Appletree Farm',[(1400,690)]),('Peopleville','The Old Docks',[(1230,850)]),('Aurora Ice Bay','Fjord Harbour',[(790,400),(865,468),(925,420)])]
grp={a[0]:a[0] for a in live}
def find(a):
    while grp[a]!=a: a=grp[a]
    return a
for a,b,v in man: grp[find(a)]=find(b); edges.append((nm[a],nm[b],v))
for c0,a,b in sorted(((cost(a,b),a,b) for x,a in enumerate(live) for b in live[x+1:]),key=lambda t:t[0]):
    if find(a[0])!=find(b[0]): grp[find(a[0])]=find(b[0]); edges.append((a,b,[]))
def rd(a,z,via,n):
    q=random.Random(n).uniform(-.13,.13); mid=via or [((a[0]+z[0])/2-(z[1]-a[1])*q,(a[1]+z[1])/2+(z[0]-a[0])*q)]
    return curve([a]+mid+[z])
for a,b,v in edges:
    c=rd(a[2],b[2],v,a[0]+b[0]); d.line(c,fill=(120,92,58,150),width=7); d.line(c,fill=(244,228,188,255),width=4)
spur=[]
for p in plan+secret:
    b=min(live,key=lambda q:cost(p,q)); c=curve([p[2],b[2]],40); dash(c,(110,70,30,230) if p in plan else (120,70,170,255),4,3,3) if p[0] not in () else None; spur.append((p[0],b[0]))
print('EDGES',[(a[0],b[0]) for a,b,_ in edges]); print('SPURS',spur); q=[a[2] for a in main_]; print('min gap',sorted((round(math.dist(a[2],b[2])),a[0],b[0]) for i,a in enumerate(allp) for b in allp[i+1:])[:4]); import json; json.dump({k:v for k,v in P.items()},open('places.json','w'))
print('land share',round(float(L.mean()),3)); print('longest roads',sorted(((round(math.dist(a[2],b[2])),a[0],b[0]) for a,b,_ in edges),reverse=True)[:5])
for pts in ([(1360,935),(1520,955),(1700,985),(1850,990)],[(1850,990),(1960,930),(2060,880),(2180,862)],[(1850,990),(1960,1070),(2080,1125),(2235,1125)],[(1900,635),(1985,615),(2070,630)],[(1360,935),(1500,890),(1620,850),(1745,745)]): dash(curve(pts,40),(255,255,255,220),4,5,5)
random.seed(4)
for cx,cy,r in [(1960,250,60),(2030,215,85),(2120,240,80),(2205,205,75),(2270,255,62),(2070,290,70),(2170,300,66)]:
    d.ellipse([cx-r*1.35,cy-r*.75,cx+r*1.35,cy+r*.75],fill=(255,255,255,205))
allp+= [('Skyreach','sky',(2030,225)),('The Moon','sky',(2210,225))]
boxes=[]; clash=[]
for n,k,(x,y) in allp:
    new=n.endswith('*'); t=n.rstrip('*'); r=11
    d.ellipse([x-r,y-r,x+r,y+r],fill=(240,140,50,255) if new else (196,160,236,255) if t in ('Snowville','Jungle Lodge','Crystal Cave','Venice','The Reef','The Moon') else (255,255,255,255),outline=(40,50,60,255),width=3)
    home=t=='Peopleville'
    if home: d.ellipse([x-21,y-21,x+21,y+21],fill=(255,205,60,255),outline=(150,95,20,255),width=4); d.regular_polygon((x,y,14),3,fill=(150,60,40)); d.rectangle([x-8,y+3,x+8,y+12],fill=(150,60,40)); y+=10
    f=F(28,0) if home else F(21); tw=d.textlength(t,font=f); b=(x-tw/2-6,y+13,x+tw/2+6,y+41)
    for bb,nn in boxes:
        if b[0]<bb[2] and bb[0]<b[2] and b[1]<bb[3] and bb[1]<b[3]: clash.append((t,nn))
    boxes+=[(b,t),((x-r,y-r,x+r,y+r),t+' pin')]
    d.rounded_rectangle(b,7,fill=(255,236,170,245) if home else (255,255,255,205)); d.text((x-tw/2,y+13-(3 if home else 0)),t,font=f,fill=(28,38,48,255))
for t,x,y,c in [('SNOW AND ICE',1130,70,(255,255,255)),('MOUNTAINS AND BIG FORESTS',20,690,(255,255,255)),('HOME AND CLAN LANDS',1015,466,(40,60,30)),('FARM AND FLOWER COUNTRY',1830,440,(60,60,20)),('DRYLANDS',760,1440,(110,65,20)),('JUNGLE AND WARM RIVERS',2000,1405-60,(255,255,255)),('COAST AND ISLANDS',2050,970,(255,255,255)),('THE SKY',2060,110,(255,255,255))]:
    f=F(27,0)
    if t.startswith('MOUNT'):
        for i,s in enumerate(['MOUNTAINS','AND BIG','FORESTS']): d.text((x,y+i*32),s,font=f,fill=c,stroke_width=2,stroke_fill=(50,95,120))
    else: d.text((x-(d.textlength(t,font=f)/2 if t in('SNOW AND ICE','HOME AND CLAN LANDS','THE SKY') else 0),y),t,font=f,fill=c,stroke_width=2,stroke_fill=(255,255,255) if sum(c)<400 else (50,95,120))
x0,y0=1990,1395
x0=2010; d.rounded_rectangle([2090,1395,2385,1625],16,fill=(255,250,238,240),outline=(190,80,60,255),width=3)
d.ellipse([2106,1408,2146,1454],fill=(214,84,66,255)); d.rectangle([2119,1458,2133,1468],fill=(120,80,50,255)); d.text((2156,1412),'BALLOON WORLD TOUR',font=F(17,0),fill=(150,50,40,255))
for i,s in enumerate(['Andean Terraces','The Great Wall','Silverleaf','Castle Hill','Clockbend','Tulip Polder','Canal Lock','The Zinc Quays (coming)']): d.text((2160,1438+i*22),s,font=F(17),fill=(40,40,40,255))
d.rounded_rectangle([20,1490,590,1622],12,fill=(255,255,255,225))
d.ellipse([36,1546,56,1566],fill=(255,255,255),outline=(40,50,60),width=3); d.text((66,1543),'in the game now',font=F(20),fill=(30,40,50)); d.ellipse([266,1546,286,1566],fill=(240,140,50),outline=(40,50,60),width=3); d.text((296,1543),'being built or planned',font=F(20),fill=(30,40,50))
d.ellipse([36,1506,56,1526],fill=(196,160,236),outline=(40,50,60),width=3); d.text((66,1503),'secret: shown (with its road) once found',font=F(20),fill=(30,40,50))
d.line([36,1597,86,1597],fill=(214,190,140),width=6); d.text((96,1583),'road',font=F(20),fill=(30,40,50)); dash([(410+i*6,1597) for i in range(10)],(110,70,30),4,2,2); d.text((476,1583),'road later',font=F(20),fill=(30,40,50)); dash([(266+i*6,1597) for i in range(12)],(74,132,166),4,2,2); d.text((346,1583),'boat',font=F(20),fill=(30,40,50))
im.save('map.png'); im.resize((1500,1025),Image.LANCZOS).save('small.png')
print({k:len(v) for k,v in P.items()},len(allp),'in water',off,'label clashes',clash)

im.resize((1500,1025),Image.LANCZOS).convert('RGB').save('doc.jpg',quality=86)
