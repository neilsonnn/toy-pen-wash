"""The sandal walker. Dimensions below are millimetres in the standing pose."""
from math import sin, cos, pi, sqrt, exp

TAU = 2*pi
skin, flush, white = '#ffdfba', '#efab89', '#fffdf6'
ink, fine, seam = 'ink#201b2a', 'ink#613842', 'ink#605451'
gold, coral = '#efb753', '#e96546'
indigo, glint = '#201f2d', '#484658'
linen, light, tee = '#f3e7ce', '#fff9e7', '#fcfaf7'


def metres(p):
    return tuple(x*.001 for x in p)


def model(b):
    def loft(joint, color, rows, n=24):
        b.loft(joint, color, [(*metres(row[:5]), *row[5:]) for row in rows], n=n)

    def oval(joint, color, p, r, rot=(0, 0, 0), n=16):
        b.oval(joint, color, metres(p), metres(r), rot=rot, n=n)

    def line(joint, color, pts, r=1.3):
        width = [w*.001 for w in r] if isinstance(r, (list, tuple)) else r*.001
        b.line(joint, color, list(map(metres, pts)), width)

    # Sweep horizontal sections, keeping shared vertices at every join.
    def rings(joint, color, rows, closed=True):
        n = len(rows[0])
        verts = [metres(p) for row in rows for p in row]
        faces = []
        for j in range(len(rows)-1):
            for i in range(n if closed else n-1):
                k, m = j*n+i, j*n+(i+1)%n
                faces.append((k,m,m+n,k+n))
        if closed:
            faces.extend((tuple(reversed(range(n))), tuple(range(len(verts)-n,len(verts)))))
        b.mesh(joint, color, verts, faces)

    def hoop(joint, center, a, d, width=2.2):
        def point(t):
            return tuple(v+cos(t)*u+sin(t)*w for v,u,w in zip(center,a,d))
        line(joint, gold, [point(i*TAU/28) for i in range(29)], [width]*29)
        for start in (1.75,4.91):
            path=[point(start+i*.13) for i in range(5)]
            line(joint,'ink#ffedb0',[(x,y,z+width*.91) for x,y,z in path],
                 [.08,.85,1.2,.65,.05])

    from portrait import face
    face(b,rings,oval,line)
    head = 'Head'
    for s in (-1,1):
        # The ear catches the same peach wash as the cheek. Swing the
        # lower hoop out slightly so it reads edge-on and three-quarters.
        oval(head,skin,(s*81,1543,-1),(17,25,16),(0,0,-.24*s))
        oval(head,flush,(s*85,1545,8),(10,16,6),(0,0,-.24*s))
        line(head,fine,[(s*x,y,z) for x,y,z in [(79,1551,15),(86,1558,13),(91,1556,12),
                                               (94,1548,12),(90,1540,13),(88,1536,14)]],
             [.15,1.1,1.2,1.1,.9,.18])
        line(head,fine,[(s*94,1557,7),(s*96,1559,0),(s*96,1555,-7),(s*96,1547,-9),
                         (s*95,1539,-8),(s*94,1534,-4)],[.15,1.15,1.25,1.2,.95,.15])
        line(head,fine,[(s*97,1549,6),(s*98,1548,2),(s*98,1544,1),(s*96,1539,4)],[.1,1.2,.85,.1])
        oval(head,gold,(s*87,1524,8),(5,5,5),n=12)
        earring='Hoop'+('L' if s>0 else 'R')
        b.joint(earring,head,metres((s*89,1523,9)),metres((s*99,1477,5)))
        hoop(earring,(s*94,1500,7),(s*10,1,10),(s*5,-23,-2),2.8)

    # Gathered at the crown, then released in a short, loose ponytail.
    # The cap tucks into the skull along the temples and beneath the nape.
    def cap_point(a,v,lift=0):
        ripple=1+(.018*sin(5*a+2*v)+.014*cos(9*a+v))*cos(v)
        return ((101+lift)*sin(a)*cos(v)*ripple,1589+(120+lift)*sin(v),
                -20+(128+lift)*cos(a)*cos(v)*ripple)
    cap = []
    for j in range(16):
        row = []
        for i in range(48):
            a = TAU*i/48
            low = -.45+1.025*cos(a)+.055*sin(5*a)
            v = low+(pi*.5-low-.02)*j/15
            row.append(cap_point(a,v))
        cap.append(row)
    cap.insert(0,[(x*.67,1580+(y-1580)*.69,-12+z*.65) for x,y,z in cap[0]])
    rings(head,indigo,cap)
    oval(head,indigo,(-1,1703,-17),(23,7,31))
    oval(head,indigo,(1,1587,-122),(67,53,31))
    b.joint('Pony',head,(0,1.598,-.122),(0,1.535,-.196))
    b.joint('PonyTip','Pony',(0,1.535,-.196),(0,1.435,-.219))
    def fade(x):
        t=max(0,min(1,x))
        return t*t*(3-2*t)
    def tail(p):
        _,y,z=p
        move=fade((-.107-z)/.064)
        tip=fade((1.559-y)/.079)
        return {head:1-move,'Pony':move*(1-tip),'PonyTip':move*tip}
    loft(tail,indigo,[(1444,-2,-228,7,6),(1450,-3,-223,45,19),
                      (1464,1,-216,73,36),(1486,7,-207,87,49),
                      (1530,6,-202,77,56),(1567,3,-194,67,58),
                      (1601,1,-178,68,54),(1624,-5,-168,54,43),
                      (1635,-10,-158,31,25),(1637,-11,-152,5,9)])
    # Uneven flicks and broken reflected light all share the same weights.
    for x,y,z,turn in [(-44,1413,-243,-1),(-13,1428,-230,-1),(29,1417,-246,1),
                        (51,1426,-215,1),(12,1432,-196,-1)]:
        loft(tail, indigo, [(y,x+21*turn,z-15,.2,.2),(y+9,x+10*turn,z-9,4,4),
                            (y+23,x+3*turn,z-4,14,10),(y+39,x,z,22,16),
                            (1488,x-5*turn,-216,28,30),
                            (1539,.65*x,-201,13,18)],16)
    line(tail,glint,[(11,1510,-256),(20,1473,-260),(29,1448,-262),
                     (43,1415,-256)],[.1,2.6,1.6,.12])
    for s in (-1,1):
        loft(tail,indigo,[(1430+s*11,77*s,-241,1,1),(1452+s*9,65*s,-224,20,11),
                          (1488,70*s,-201,24,28),(1543,56*s,-195,19,33),
                          (1581,42*s,-193,18,22),(1618,28*s,-163,4,5)],16)
        line(tail,indigo,[(53*s,1598,-171),(75*s,1531,-186),(99*s,1485,-202),
                          (104*s,1458,-221),(95*s,1437,-241)],[6,6,4,2,.1])
        line(tail,glint,[(77*s,1512,-226),(81*s,1482,-238),(71*s,1456,-244)],
             [.2,2.6,.1])
    line(tail,indigo,[(-40,1561,-226),(-61,1504,-238),(-49,1456,-252),
                      (-27,1429,-253),(-19,1417,-260)],[5,18,12,6,.1])
    line(tail,glint,[(11,1579,-250),(33,1546,-251),(40,1509,-252),(32,1471,-255)],
         [.2,2.5,1.4,.1])
    for s in (-1,1):
        def swept(points,r,col=indigo):
            line(tail,col,[(s*x,y,z) for x,y,z in points],r)
        swept([(28,1664,-64),(67,1633,-104),(81,1599,-164),
               (71,1575,-193),(47,1559,-213),(29,1544,-219)],[6,10,9,7,4,.4])
        swept([(48,1657,5),(78,1643,-35),(90,1594,-70),(78,1570,-112),
               (67,1552,-172),(32,1539,-210)],[12,14,10,11,7,.1])
        swept([(84,1644,-44),(110,1595,-67),(102,1570,-97),(88,1543,-139)],
              [1.3,1.5,1.1,.1])
        swept([(27,1621,-168),(63,1625,-192),(77,1595,-209),(74,1576,-222),
               (80,1562,-238)],[1,3.2,2.3,1.6,.2])
        swept([(21,1630,-184),(42,1620,-209),(60,1601,-216)],[.1,2.1,.15],glint)
        swept([(76,1616,-83),(72,1562,-93),(59,1504,-87),(40,1476,-74)],
              [5,9,5,.1])
        swept([(47,1552,-113),(52,1524,-118),(34,1492,-116),(22,1477,-113)],
              [8,4,2,.2])
        swept([(59,1565,-147),(71,1536,-166),(79,1528,-178),(86,1519,-178)],
              [5,2.7,1.4,.2])
        swept([(68,1633,78),(96,1591,45),(74,1559,32),(63,1532,50)],
              [15,14,7,.1])
        swept([(65,1632,50),(87,1617,59),(81,1583,64),(77,1552,67)],
              [8,7,4,.1])
    # Pointed bangs with uneven gaps. The central curl is a single
    # interrupted silhouette, leaving the line of both upper lids clear.
    locks=[
        [(1568,-13,103,1,1),(1587,-4,110,5,4),(1612,4,114,8,7),
         (1645,3,108,13,13),(1675,-4,81,17,23),(1696,-10,43,17,24),(1713,-11,6,9,12),
         (1716,-10,3,1,2)],
        [(1594,31,101,1,1),(1614,28,111,7,5),(1644,24,102,14,13),
         (1672,17,81,19,22),(1699,5,48,18,22),(1712,-3,6,8,11),(1714,-4,4,1,1)],
        [(1589,-60,84,1,2),(1616,-55,97,8,9),(1643,-45,94,14,17),
         (1675,-29,72,14,23),(1692,-18,42,18,21)],
        [(1591,68,78,1,1),(1614,62,90,11,9),(1630,48,98,16,12),
         (1652,37,90,18,18),(1680,22,70,21,19),(1709,3,26,10,13)],
        [(1523,-75,46,1,1),(1560,-76,52,5,9),(1587,-79,66,12,18),
         (1619,-76,67,20,29),(1653,-64,51,24,35),(1686,-35,30,21,35),(1702,-16,14,12,16)],
        [(1543,69,46,1,1),(1566,74,56,7,15),(1592,79,64,13,20),
         (1621,78,62,20,29),(1650,64,51,24,35),(1682,35,30,23,36),
         (1701,15,17,12,15)],
        [(1570,-110,43,1,1),(1593,-104,51,6,5),(1620,-95,53,12,10),
         (1652,-72,50,17,14),(1682,-47,31,15,16),(1699,-8,29,9,10)],
        [(1590,106,56,1,1),(1612,99,65,7,6),(1643,82,59,15,16),
         (1674,55,55,15,14),(1693,25,45,10,14)]]
    for name,s in [('FringeL',1),('FringeR',-1)]:
        b.joint(name,head,(s*.034,1.661,.084),(s*.060,1.568,.078))
    def fringe(p):
        x,y,z=p
        w=fade((1.668-y)/.09)
        return {head:1-w,'FringeL' if x>-.015 else 'FringeR':w}
    for lock in locks:
        loft(fringe,indigo,lock,14)
    line(fringe,ink,[(4,1675,93),(12,1643,115),(11,1609,111),(2,1585,109),(-4,1573,105)],
         [1.7,1.3,.9,.6,.1])
    line(head,indigo,[(-5,1706,26),(-24,1720,34),(-68,1711,56),(-88,1692,48)],
         [4,2.4,1,.1])
    line(head,indigo,[(-10,1698,52),(-47,1694,79),(-111,1657,83),(-125,1621,64)],
         [4,2.4,1.4,.1])
    line(head,indigo,[(-37,1673,49),(-70,1674,61),(-101,1642,76),(-129,1616,62)],
         [1,5,4,.15])
    line(head,indigo,[(8,1697,35),(50,1694,61),(96,1663,65),(122,1624,54)],
         [3,1.9,1.3,.1])
    line(tail,indigo,[(-32,1605,-195),(-36,1599,-226),(8,1581,-239),(51,1544,-225)],
         [12,12,11,.3])
    line(tail,indigo,[(-44,1656,-87),(-82,1624,-160),(-100,1593,-183),
                      (-104,1557,-179),(-97,1536,-183)],[1,11,6,3,.2])
    # Broken bands of reflected paper with a cool ink edge, across the
    # crown rather than highlights following each separate lock.
    for a,v,r in [(-.98,.58,2.3),(-.83,.65,5),(-.67,.71,2.6),(-.56,.76,1.6),
                  (-2.22,.88,1.35),(-2.41,.96,3.8),(-2.6,1.01,5),(-2.83,1.02,2.2),
                  (-2.95,1.06,2.5),(-3.03,1.13,2),(.63,.74,1.8)]:
        path=[cap_point(a+.055*t,v+.058*t,2.1) for t in (-1,0,1)]
        line(head,white,path,[.1,r,.3])
    for x,y,z in [(-94,1638,60),(-81,1645,79),(-73,1649,83),
                  (-60,1654,89),(-48,1661,97),(-39,1666,98),(-32,1675,91)]:
        line(head,white,[(x-7,y-8,z),(x,y,z+3),(x+6,y+9,z-5)], [.15,3.1,.25])

    def neck(p):
        t = max(0,min(1,(p[1]-1.372)/.058))
        return {'Chest':1-t,'Neck':t}
    loft(neck,skin,[(1380,0,-8,52,49),(1400,0,-10,41,45),(1416,0,-12,33,38),
                    (1444,0,-7,29,37),(1485,0,0,35,42),(1523,0,-14,51,59)])
    torso = b.torso
    # The high waist holds the knit firmly. Three small tucks on the bias
    # and one larger return fold sweep from the front into the left hip.
    tank = [(1067,0,0,81,63),(1077,0,0,89,65),(1084,0,4,93,73),
            (1090,-1,6,104,81),(1097,-4,7,110,85),(1103,-3,5,105,82),
            (1110,-1,3,97,77),(1118,0,3,103,77),(1126,1,3,99,76),
            (1135,1,4,94,76),(1148,0,4,92,76),(1164,0,4,96,81),
            (1181,0,6,103,85),(1196,0,9,111,94),(1214,0,16,120,106),
            (1235,0,20,128,118),(1254,0,20,132,117),(1268,0,16,134,109)]
    def tank_point(row,i):
        y,x,z,w,d=row
        a=TAU*i/48
        u,k=sin(a),cos(a)
        drape=exp(-((y-1109)/39)**2)
        v=y+drape*(8*sin(3*a-.45)+2*sin(7*a)+14*k*u-4)
        crest=exp(-((y-1097)/16)**2)
        fold=(4*sin(7*a+.02*y)+5*cos(4*a-.017*y))*drape
        fold+=crest*(6*sin(3*a+.65)+3*max(-u,0)**2+7*k*k)
        for center,slope,depth,side in [(1113,33,16,1),(1120,-30,9,1),
                                        (1106,-24,13,-1),(1133,27,10,-1)]:
            delta=y-center-slope*u
            fold+=depth*max(0,side*k)*(exp(-((delta+8)/8)**2)-exp(-(delta/6)**2))
        # The diagonal pull on the front of the tank resolves at the
        # armholes, leaving an uninterrupted plane at the narrow waist.
        v+=12*u*u*max(0,k)*exp(-((y-1224)/41)**2)
        dart=6*(u*u*4-.5)*exp(-((y-1240)/35)**2)*max(0,k)**2
        return x+(w+fold)*u, v, z+(d+fold+dart)*k
    chest=[[tank_point(row,i) for i in range(48)] for row in tank]
    rings(torso,tee,[row+[row[0]] for row in chest],False)

    def panel_point(panel,u,v,lift=1,mirror=1,offset=0):
        # Track ink between two particular cloth sections in the rest pose.
        i=int(u%len(panel[0]))
        w=u%1
        a=panel[int(v)]
        c=panel[int(v)+1]
        result=[]
        for j in range(3):
            next_i=(i+1)%len(a)
            low=a[i][j]*(1-w)+a[next_i][j]*w
            high=c[i][j]*(1-w)+c[next_i][j]*w
            result.append(low+(high-low)*(v%1))
        angle=(u-offset)*TAU/len(a)
        result[0]+=mirror*lift*sin(angle)
        result[2]+=lift*cos(angle)
        return tuple(result)

    def tuck(path,r=1.25,color=seam):
        line(torso,color,[panel_point(chest,u,v,1.4) for u,v in path],r)
    tuck([(-10,8.3),(-8.5,7.2),(-7.2,6.1),(-8.6,6.3)], [.2,1.6,1.4,.1])
    tuck([(-6,3.7),(-3,4.2),(-1,5.6),(1,6.5),(2,6.7),(1,5.9),(-2,3.1)],
         [.1,.8,1.5,1.6,1.3,1.2,.1])
    tuck([(5,7.7),(6,7.5),(7.5,7.3),(7,6.5),(6,6.1)], [.1,1.2,1.55,1.35,.1])
    tuck([(6,6.9),(4.15,6.9),(2.05,7.2)],1.1)
    tuck([(9.1,12.7),(9.9,11.7),(10.1,8.9),(11.4,8.1)],1.4)
    tuck([(-10,9.1),(-8.7,10),(-6.5,11),(-7.9,9.4)],1.15)
    tuck([(18,4.3),(20,4.8),(21,5.5),(23,7.4),(24.2,7.7),(23.5,6.4),(22,4.8)])
    tuck([(27.5,7.6),(28.5,7.35),(30,7.15),(29.7,6.6),(28,6.5)],1.45)
    tuck([(16.2,15.8),(18,14.8),(21,14.1),(23,13.8)],1.1)
    tuck([(25,12.8),(27,13.5),(29,13.9),(30.2,13.7)],1.2)
    tuck([(-10,12.3),(-7,12.2),(-3,12.7)],1.1)
    tuck([(-9.5,5.7),(-7.8,4.5),(-5,3.1),(-3,2.3)], [.2,1.25,1.3,.15])
    tuck([(-3.4,4.7),(-1.1,6.2),(.8,7)], [.1,3.6,.2],white)
    tuck([(25,8),(22,6),(18,5.1)], [.1,4.2,.1],white)
    armholes={}
    for s in (-1,1):
        lower = [chest[-1][i*s] for i in range(25)]
        # Each cross section goes from the centre front to the centre back.
        scoop = [(0,1304,90),(20,1306,89),(38,1313,86),(57,1325,81),(66,1341,74),
                 (78,1349,66),(91,1350,59),(104,1348,53),(114,1341,48),
                 (115,1320,48),(119,1308,44),(126,1296,31),(134,1289,9),
                 (135,1295,-21),(133,1307,-33),(129,1319,-42),(125,1345,-51),
                 (111,1349,-58),(97,1351,-65),(82,1351,-70),(68,1347,-74),
                 (56,1339,-78),(39,1332,-82),(20,1327,-86),(0,1323,-87)]
        edge=[(s*x,y,z) for x,y,z in scoop]
        mid=[((x+u)*.5,(y+v)*.5,(z+w)*.5+4*cos(pi*i/24))
             for i,((x,y,z),(u,v,w)) in enumerate(zip(lower,edge))]
        rings(torso,tee,[row[::s] for row in (lower,mid,edge)],False)
        # One shared ridge closes the front and back across the collarbone.
        ridge=[(0,1406,-9),(18,1406,-9),(34,1405,-9),(49,1402,-9),
               (64,1398,-9),(79,1394,-9),(94,1390,-9),(110,1386,-9),
               (124,1381,-9),(140,1376,-9),(154,1371,-9),(163,1362,-9),(166,1350,-9)]
        ridge=[(s*x,y,z) for x,y,z in ridge]
        surround={}
        for side in (1,-1):
            low=edge[::side][:13]
            r1,r2=[],[]
            for i,((x,y,z),(u,v,w)) in enumerate(zip(low,ridge)):
                for row,t in [(r1,.45),(r2,.8)]:
                    h=sin(t*pi*.5)
                    row.append((x+(u-x)*h,y+(v-y)*h,w+(z-w)*(cos(t*pi*.5) if i<12 else 1-h)))
            surround[side]=[r1[8],r2[8]]
            for start,stop,c in [(0,5,skin),(4,9,tee)]:
                rings(torso,c,[row[start:stop][::s*side] for row in (low,r1,r2,ridge)],False)
            line(torso,seam,low[:5]+[r1[4],r2[4],ridge[4]],1.15)
            line(torso,seam,list(reversed(low[8:]))+[r1[8],r2[8],ridge[8]],1)
        armholes[s]=edge[8:17]+surround[-1]+[ridge[8]]+surround[1][::-1]
        line(torso,fine,[(s*14,1352,68),(s*23,1354,66),(s*39,1360,64),(s*58,1365,56)],
             [.15,.8,1,.2])
        line(torso,white,[(s*31,1310,90),(s*54,1320,84),(s*67,1334,76),
                           (s*74,1348,70)], [.1,1.3,2.5,.1])
    oval(torso,ink,(0,1315,-89),(5.5,6.5,2),n=10)

    # Woven belt above the natural waist. Slightly higher on the left,
    # following the top of the trouser yoke around to the back.
    def waistband(y,w,d,a):
        return (w*sin(a),y+4*sin(a)-4*cos(a),d*cos(a))
    strap=[(1048,94,68),(1051,97,73),(1079,96,69),(1082,93,66)]
    belt=[[waistband(y,w,d,TAU*i/48) for i in range(48)] for y,w,d in strap]
    rings(torso,coral,belt)
    for row in belt[1:3]:
        line(torso,fine,row+[row[0]],1.35)
    buckle=[(-17,1051,74),(-12,1046,74),(12,1046,74),(17,1051,74),
            (17,1071,71),(12,1076,71),(-12,1076,71),(-17,1071,71),(-17,1051,74)]
    line(torso,fine,[(x,y,z-.9) for x,y,z in buckle],[3.3]*len(buckle))
    line(torso,gold,buckle,[2.5]*len(buckle))
    line(torso,ink,[(18,1063,74),(9,1062,75),(2,1063,75)],1.7)
    for theta in [0,.68,1.42,2.08,-2.08,-1.42,-.68]:
        sections=[]
        for y,w,d in [(1040,105,77),(1051,100,76),(1077,100,74),(1084,93,68)]:
            sections.append([waistband(y,w,d,pi+theta+t) for t in (-.078,0,.078)])
        rings(torso,light,sections,False)
        for k in (0,2):
            line(torso,seam,[row[k] for row in sections],1.2)
    for theta in [.69,.84,.99]:
        oval(torso,fine,waistband(1064,97,72,theta),(2,2,2),n=8)
    for s in (-1,1):
        suffix='L' if s==1 else 'R'
        arm, wrist = b.arm(s),'Hand'+suffix
        def sym(pts):
            return [(s*x,y,z) for x,y,z in pts]
        # Sew the shoulder into the arm opening. The same fourteen vertices
        # sweep out over the shoulder cap and continue to the wrist.
        shoulder=[(153,1333,45),(144,1317,41),(142,1305,33),(142,1294,21),
                  (143,1284,7),(143,1293,-17),(144,1306,-32),(148,1318,-42),
                  (157,1332,-48),(163,1359,-39),(164,1369,-24),(164,1370,-7),
                  (163,1368,16),(161,1356,35)]
        armcap=[(176,1310,43),(165,1304,40),(155,1294,31),(151,1285,20),
                (149,1278,3),(151,1285,-18),(155,1293,-33),(165,1306,-42),
                (178,1305,-46),(187,1335,-39),(191,1352,-25),(192,1355,-5),
                (190,1351,17),(185,1337,35)]
        # Flex only the arm side of the seam. Keep the tank edge and all
        # its penwork attached to the chest, even on a large backswing.
        def shoulder_weights(p):
            x,y,_=p
            t=max(0,min(1,(abs(x)-.138)*20+max(0,1.274-y)*25))
            w={k:f*t for k,f in arm(p).items()}
            for k,f in torso(p).items():
                w[k]=w.get(k,0)+f*(1-t)
            return w
        turn=[(181,1296,41),(169,1290,38),(159,1282,30),(154,1276,19),
              (152,1268,2),(154,1275,-19),(159,1281,-33),(168,1292,-41),
              (182,1297,-46),(197,1319,-40),(204,1331,-24),(206,1335,-4),
              (203,1332,18),(195,1318,36)]
        armrows=[armholes[s],sym(shoulder),sym(armcap),sym(turn)]
        for y,x,z,w,d in [(1278,184,-4,31,39),(1244,189,-7,32,38),
                           (1191,202,-10,30,36),(1137,220,-20,27,32),
                           (1086,236,-26,25,30),(1077,240,-27,25,29),
                           (1067,243,-27,25,28),(1058,244,-26,25,28),(1049,244,-24,25,29),(1008,247,-12,27,32),
                           (955,247,5,24,30),(878,244,30,19,25),
                           (834,241,40,17,23),(813,240,46,17,23),(793,239,51,16,24)]:
            row=[]
            for i in range(14):
                a=TAU*i/16 if i<=8 else pi+pi*(i-8)/6
                drop=15*max(0,sin(a))**2 if y==1278 else 0
                row.append((s*(x-w*sin(a)),y-drop,z+d*cos(a)))
            armrows.append(row)
        armverts=[metres(p) for row in armrows for p in row]
        armfaces=[]
        for j in range(len(armrows)-1):
            for i in range(14):
                k=14*j+i
                n=14*j+(i+1)%14
                armfaces.append((k,n,n+14,k+14)[::s])
        b.mesh(shoulder_weights,skin,armverts,armfaces)
        line(arm,fine,sym([(229,1074,0),(241,1067,1),(256,1063,0)]),[.2,.95,.2])
        # Slightly cupped palms, interleaved with the knuckle roots.
        loft(wrist,skin,[(714,s*226,52,11,22,.65),(723,s*229,54,15,34,.69),
                          (738,s*231,54,16,36,.72),(761,s*234,53,19,38,.79),
                          (788,s*238,49,18,32),(814,s*240,45,16,24)])
        for i,(z,y) in enumerate([(78,662),(61,654),(44,663),(28,681)]):
            line(wrist,skin,sym([(231,744,z),(228,722,z),(222-i*2,y+29,z-2),
                                 (212-i*4,y+8,z-6),(209-i*4,y+2,z-8),(207-i*4,y,z-9)]),
                 [9,9,8,6.7,5.3,1.8])
            if i:
                line(wrist,fine,sym([(237,731,z+9),(234,712,z+9),(223,y+21,z+7)]),
                     [.15,.9,.2])
        line(wrist,skin,sym([(234,787,64),(224,770,80),(212,750,91),(202,728,91),
                             (198,721,86),(197,720,83)]),[10,14,11,9,6,2])
        line(wrist,fine,sym([(221,739,94),(223,756,93),(231,771,89)]),[.1,1.1,.1])
        line(wrist,fine,sym([(249,760,58),(246,746,42),(245,731,38)]),[.1,.9,.1])
        if s==1:
            # A narrow strap tilted with the wrist, gold bezel and crown.
            band=[]
            for d,w in [(-7,22),(-5,23),(5,23),(7,22)]:
                band.append([(241+w*sin(t),837+d+8*cos(t),40-d*.25+27*cos(t))
                             for t in [i*TAU/24 for i in range(24)]])
            rings(arm,gold,band)
            line(arm,fine,band[0]+band[0][:1],1)
            oval(arm,gold,(260,841,56),(7,18,18),(0,-.63,0))
            oval(arm,white,(265,841,60),(3,14,14),(0,-.63,0))
            line(arm,ink,[(271,838,57),(268,841,62),(264,850,65)],1.4)
            oval(arm,gold,(253,836,72),(2.4,3,2),n=8)
        else:
            line(arm,fine,sym([(237,887,56),(245,865,61),(252,841,59)]),[.1,.8,.1])

    # A single pair of trousers. Each leg shares the front and rear rise
    # with the seat, then follows its own knee and ankle down to the cuff.
    # Pools of cloth around the seat and the upper leg gradually settle
    # into one long fold. The ankle turn is half the width of the thigh.
    rise = [(801,200,137,-11),(837,200,143,-13),(873,193,138,-14),
            (918,174,122,-13),(964,149,105,-8),(1006,117,88,-3),
            (1030,105,78,0),(1045,97,72,0),(1058,91,68,0)]
    legs = [(132,113,0,41,53),(144,114,-2,43,55),(155,110,-3,49,60),
            (172,115,4,55,67),(196,114,4,62,76),(234,111,-2,66,82),
            (306,112,-2,75,91),(364,109,-1,81,96),(414,107,4,85,102),
            (456,105,10,88,108),(498,103,11,91,112),(550,102,9,94,118),
            (622,100,2,98,123),(689,99,-4,101,121),(752,98,-7,101,121)]
    vertices,faces=[],[]
    def loop(points):
        start=len(vertices)
        vertices.extend(points)
        return list(range(start,len(vertices)))
    def sew(lower,upper,s=1):
        for j in range(len(lower)):
            faces.append((lower[j-1], lower[j], upper[j], upper[j-1])[::s])
    def fabric(p):
        x,y,_=p
        if y>=.928:
            return torso(p)
        side=1 if x>0 else -1
        weights=b.leg(side)(p)
        if y>.76:
            thigh='ThighL' if x>0 else 'ThighR'
            f=weights.get(thigh,0)*(.36+.64*min(1,abs(x)/.092)) if abs(x)>.00001 else 0
            return {'Hips':1-f,thigh:f}
        return weights
    last=None
    for y,w,d,z in rise:
        circumference=loop([(w*sin(i*TAU/48),y,z+d*cos(i*TAU/48)) for i in range(48)])
        if last is None:
            bottom=circumference
        else:
            sew(last,circumference)
        last=circumference
    faces.append(tuple(last))
    saddle=loop([(0,801-28*sin(i*pi/8),-11-137*cos(i*pi/8)) for i in range(1,8)])
    panels={}
    for s in (-1,1):
        last=None
        panels[s]=[]
        for y,x,z,w,d in legs:
            row=[]
            for i in range(32):
                t=(i-4)*TAU/32
                # A pressed fold sweeps from the pocket to the inner cuff.
                # Ease in the volume at the hem rather than at the knee.
                press=t+.63-.0017*y
                slack=1+.032*sin(4*t+.004*y+s*.41)+.017*cos(7*t-1.3*s)
                slack+=.112*exp(-16*sin(press)**2) - .084*exp(-21*sin(press+.22)**2)
                slack+=.035*exp(-11*sin(t-.0017*y+1)**2)
                v=y+5*sin(t+s*1.3+y*.012)
                if y<=234:
                    slack+=(.05 if y<150 else .12)*sin(3*t-y/19+s)+.037*cos(5*t+y/35)
                    v+=sin(2*t-1)*7+5*cos(3*t+.3)
                    if y<155:
                        v+=9*sin(t)
                if 306<=y<=622:
                    bias=exp(-((y-456)/126)**2)
                    v+=bias*(21*sin(t-.75)+9*sin(2*t+s))
                    slack+=bias*.04*sin(3*t-.021*y+s)
                    slack-=.095*bias*exp(-((y-450+95*sin(t-.9)+30*s)/26)**2)
                if y>=600:
                    v+=6*s*cos(t*3.0)
                if y<=155:
                    slack=1+.023*cos(5*t)
                    v=y+13*sin(t)+5*sin(3*s*t-.6)+4*cos(4*t)
                if y==172:
                    v+=10*sin(t)
                row.append((s*max(2,x+w*sin(t)*slack),v,z+d*cos(t)*slack))
            panels[s].append(row)
            current=loop(row)
            if last is None:
                faces.append(tuple(current[::-s]))
            else:
                sew(last,current,s)
            last=current
        sew(last,[bottom[i*s] for i in range(25)]+saddle,s)
    b.mesh(fabric,linen,list(map(metres,vertices)),faces)
    line(torso,seam,[(0,1045,73),(-2,1004,86),(-2,965,98),(1,918,110),(0,889,120)],1.35)
    line('Hips',seam,[(0,975,-111),(0,918,-136),(0,873,-153),(0,828,-156)],1.3)
    for s in (-1,1):
        leg=b.leg(s)
        def hipsection(y):
            lo,hi=next((a,c) for a,c in zip(rise,rise[1:]) if a[0]<=y<=c[0])
            t=(y-lo[0])/(hi[0]-lo[0])
            return [a*(1-t)+c*t for a,c in zip(lo[1:],hi[1:])]
        def hipline(pts,width=1.35):
            path=[]
            for x,y,side in pts:
                w,d,z=hipsection(y)
                path.append((s*x,y,z+side*(d*sqrt(max(0,1-(x/w)**2))+.9)))
            line(fabric,seam,path,width)

        # A shallow folded facing along each slash pocket.
        facing,inside=[],[]
        for y,angle,roll in [(1042,.84,1),(1001,.765,4),(961,.706,11),(940,.697,17),
                             (925,.706,19),(901,.85,15),(880,1.13,6),(869,1.38,1)]:
            w,d,z=hipsection(y)
            roll*=.42
            def fold(offset,h):
                return (s*(w+h)*sin(angle+offset),y,z+(d+h)*cos(angle+offset))
            facing.append([fold(-.24,-1),fold(-.10,roll*.5),fold(-.04,roll),fold(0,roll)])
            inside.append([fold(0,roll),fold(.02,roll*.65),fold(.045,.7),fold(.065,-1)])
        rings(fabric,light,[r[::-s] for r in facing],False)
        rings(fabric,'#b38f74',[r[::-s] for r in inside],False)
        line(fabric,ink,[r[-1] for r in facing],[.25,1.65,2.1,2.1,2.05,1.8,1.35,.24])
        line(fabric,seam,[r[-2] for r in facing][1:6],[.2,.8,1.05,.92,.1])
        line(fabric,seam,[facing[-2][1],inside[-2][0],inside[-2][2]],1.35)
        hipline([(45,1046,1),(54,1016,1),(53,974,1),(47,935,1),(47,967,1)],
                [.2,1.4,1.15,1,.3])
        hipline([(61,1045,1),(73,1012,1),(80,981,1)])
        hipline([(41,963,-1),(79,957,-1),(124,947,-1),(126,938,-1),
                 (96,945,-1),(41,956,-1),(41,963,-1)])
        oval(fabric,seam,(s*80,935,-112),(4,4,3),n=10)
        hipline([(10,826,-1),(34,819,-1),(77,845,-1),(106,858,-1)], [.2,1.12,1.2,.2])
        # Short pen marks follow the spaces between pleats. Place them on the
        # individual cut panel rather than floating across a moving crease.
        def wrinkle(path,weight,color=seam):
            points=[panel_point(panels[s],t,j,1.4,s,4) for t,j in path]
            line(leg,color,points,weight)
        # Use the same material points for the creases and their narrow
        # rims of unpainted paper, so the press stays put through a step.
        wrinkle([(1.6,13.9),(2.15,13.2),(2.7,12.2),(3.1,11.8)],[.2,1.05,1.12,.1])
        wrinkle([(24.6,13.8),(23,13.4),(21,12.4),(19,11.9)],1.3)
        wrinkle([(27,11),(26,10),(23,8.9),(22.5,8.2)],1.2)
        wrinkle([(7.1,13.9),(6.7,13.1),(6.1,12.2),(5.6,11.5),(5,10.7)],
                [.1,1.15,1.35,.9,.1])
        wrinkle([(7.4,13.4),(7.3,13.1),(6.6,12.3),(6.3,11.9)],[.2,3.6,2.6,.1],light)
        wrinkle([(12.1,13.5),(11.5,12),(10.4,10.4),(9.1,9),(8.2,7.7)],
                [.15,1,1.45,1.2,.25])
        wrinkle([(5.1,9.9),(4.4,9),(4.0,8.0),(3.7,7.0),(3.2,5.6)],[.1,1.1,1.25,1,.2])
        wrinkle([(4.6,10),(4,9),(3.6,8.2)], [.2,3,.2], light)
        wrinkle([(20.3,10.1),(20.8,8.7),(19.8,7.75),(18.9,7.1)],[.25,1.15,1.35,.2])
        wrinkle([(10.8,7.3),(11.4,6.2),(11.7,4.9),(11,4.2)],[.15,1.1,1.2,.15])
        wrinkle([(2.5,4.9),(3.8,4.2),(4.1,3.2),(3.6,3.7)],[.2,1.3,1,.2])
        wrinkle([(19,6.7),(17.9,5.5),(16.7,4.2),(17.1,3.6)],1.2)
        wrinkle([(15.5,4.5),(16.9,3.2),(18,2.8)],1.15)
        # A few broken reserves of paper against the high crease. These
        # strips are cut on the same grid as the pressed cloth.
        def reserve(rows,shade):
            band=[]
            for j,l,r in rows:
                band.append([panel_point(panels[s],l+(r-l)*i/4,j,1.6,s,4) for i in range(5)])
            rings(leg,shade,[row[::s] for row in band],False)
        reserve([(10.4,5.35,5.5),(11,5.6,6.4),(12,6.1,8.1),(13,6.8,8.5),(13.6,7.6,7.8)],white)
        reserve([(5.8,3.4,3.5),(6,3.1,3.7),(7,2.6,4),(8,2.75,4.3),(8.8,4.3,4.5)],white)
        reserve([(8.5,8.3,8.38),(9,8.6,9.3),(10,9.7,10.5),(10.7,10.9,11)],'#e0c29e')
        reserve([(6.7,15.8,15.9),(7,15.6,16.5),(8,16.6,17.7),(8.2,17.5,17.6)],light)
        reserve([(9.6,20.55,20.65),(10,20.8,21.7),(11,21,22.2),(12,22.6,22.7)],white)
        # An uneven turned hem, higher on the outside.
        cuff=[]
        for y,w,d in [(112,50,62),(115,54,64),(145,59,72),(150,60,74),(153,56,70)]:
            cuff.append([(s*113+(w+3*cos(5*t))*sin(t),y+s*13*sin(t)+5*sin(3*t-.6)+4*cos(4*t),d*cos(t)-1)
                         for t in [TAU*i/32 for i in range(32)]])
        rings(leg,light,cuff)
        line(leg,seam,cuff[-2]+[cuff[-2][0]],1.4)
        line(leg,seam,cuff[1]+[cuff[1][0]],1.15)
        line(leg,seam,[cuff[1][4*s],cuff[2][5*s],cuff[3][6*s]],1.35)
        line(leg,seam,[cuff[1][15*s],cuff[2][16*s],cuff[3][17*s]],1.25)
        ankle='Foot'+('L' if s>0 else 'R')
        toe='Toe'+('L' if s>0 else 'R')
        def shoe(p):
            t=min(1,max(0,(p[2]-.118)/.039))
            return {ankle:1-t,toe:t}
        def lower(p):
            t=min(1,max(0,(p[1]-.076)/.052))
            return {ankle:1-t,('ShinL' if s>0 else 'ShinR'):t}
        loft(lower,skin,[(38,s*114,-14,34,45),(66,s*114,-7,33,46),(89,s*114,-2,34,42),
                         (109,s*114,2,31,40),(146,s*114,5,35,41),(177,s*114,4,39,50)])
        # Build the sole and foot in cross sections from heel to toe.
        def sandal(color,parts):
            rows=[]
            for z,x,y,w,h in parts:
                rows.append([(s*(x+w*cos(t)),y+h*sin(t),z) for t in [TAU*i*s/24 for i in range(24)]])
            rings(shoe,color,rows)
        sole=[(-65,114,4),(-61,114,21),(-45,114,38),(12,114,36),(53,116,37),
              (85,116,46),(115,115,51),(152,116,53),(175,114,47),(192,109,41),
              (201,101,31),(206,97,10)]
        sandal(coral,[(z,x,7,w,7) for z,x,w in sole])
        sandal(light,[(z,x,12,w-2,5) for z,x,w in sole])
        for edge in (-1,1):
            line(shoe,fine,sym([(x+edge*w,7,z) for z,x,w in sole]),1.35)
        sandal(skin,[(-60,114,33,11,12),(-44,114,42,31,29),(-6,114,53,34,42),
                     (40,114,48,32,34),(95,117,34,44,23),(130,116,31,48,18),
                     (157,114,29,41,13)])
        for i in range(5):
            x,z=81+i*17,169-i*5
            oval(toe,skin,(s*x,28,z),(11.5-i*.9,11-i,30-i*2),n=12)
            oval(toe,white,(s*x,37-i,z+14-i),(6-i*.7,1,6-i*.6),n=8)
            line(toe,fine,sym([(x+8,34-i,z+8),(x+9,31-i,z+16),
                               (x+7,28,z+23-i*2)]),1.1)
        # Thin crossed straps follow the arch. The heel stays open.
        for strap in [[(69,11,135),(78,43,129),(108,55,119),(133,55,105),
                       (157,42,95),(162,10,84)],
                      [(79,11,72),(80,46,83),(106,59,96),(135,52,116),
                       (158,37,133),(166,10,139)]]:
            line(shoe,'#f09f74',sym(strap),[5]*6)
            line(shoe,light,sym([(x,y+4,z) for x,y,z in strap]),2.3)
            line(shoe,fine,sym([(x,y+1,z+5) for x,y,z in strap]),1)
