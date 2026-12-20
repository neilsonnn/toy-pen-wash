"""Sandal walker's head in drawing space, millimetres, +Z forward."""
from math import cos, exp, pi, sin, sqrt, tau
from mathutils import Vector

HEAD = 'Head'
SKIN, PEACH, ROSE = '#ffdfba', '#f8c8a9', '#efab89'
DARK, SEPIA, LIP = 'ink#201b2a', 'ink#704649', 'ink#783e42'
WHITE, GOLD = '#fffdf6', '#efb753'
HAIR, SHEEN = '#201f2d', '#484658'

# Height, half-width, ear plane, face, back of skull. The lip and nose
# elevations correspond to the middle pose of the sandal sheet.
PROFILE = [
    (1470,  4, 69, 72, 66), (1472, 10, 68, 77, 59),
    (1476, 19, 59, 81, 44), (1483, 29, 45, 83, 21),
    (1491, 39, 30, 84, -3), (1498, 46, 21, 85,-19),
    (1503, 50, 16, 86,-32), (1507, 53, 13, 87,-40),
    (1511, 55, 11, 88,-47), (1515, 57, 10, 89,-52),
    (1519, 59,  9, 90,-59), (1523, 61,  8, 90,-64),
    (1527, 63,  6, 91,-68), (1533, 67,  4, 91,-75),
    (1537, 69,  3, 90,-79), (1541, 70,  2, 90,-82),
    (1544, 71,  1, 90,-85), (1550, 73,  0, 91,-90),
    (1556, 75, -1, 92,-93), (1561, 76, -1, 92,-96),
    (1567, 77, -2, 92,-98), (1573, 77, -3, 92,-101),
    (1579, 77, -4, 92,-103), (1585, 78, -5, 93,-105),
    (1591, 78, -6, 94,-106), (1596, 79, -7, 95,-107),
    (1603, 80, -8, 96,-108), (1614, 80, -9, 96,-108),
    (1628, 79,-10, 93,-105), (1643, 76,-12, 87,-102),
    (1659, 69,-13, 74,-96), (1674, 56,-13, 58,-84),
    (1686, 39,-13, 37,-65), (1692, 21,-14, 12,-40),
    (1694,  6,-14, -8,-20)
]
BRIDGE = [(1527,0,8),(1533,2,8),(1537,9,8),(1541,16,8),
          (1544,16,7),(1550,11,6),(1561,6,7),(1579,2,8),(1596,0,10)]


def at(rows, y):
    for a,b in zip(rows,rows[1:]):
        if y <= b[0]:
            t=(y-a[0])/(b[0]-a[0])
            return tuple(v+t*(w-v) for v,w in zip(a[1:],b[1:]))
    return rows[-1][1:]


def soft(x):
    return exp(-x*x)


def fade(x):
    t=max(0,min(1,x))
    return t*t*(3-2*t)


def surface(x,y,lift=0):
    w,ear,front,_=at(PROFILE,y)
    u=abs(x)
    k=min(1,u/w)
    power=2.47-.49*soft((y-1498)/26)
    depth=ear+(front-ear)*max(0,1-k**power)**(1/power)
    depth+=(1-k**5)*(
        4.6*soft((u-47)/19)*soft((y-1547)/19)
        -4.7*soft((u-35)/21)*soft((y-1573)/14)
        +2*soft((u-32)/26)*soft((y-1597)/10)
        +2*soft(u/15)*soft((y-1517)/3)
        +2.8*soft(u/12)*soft((y-1509)/4)
        +1.7*soft(u/13)*soft((y-1482)/7))
    if 1527<=y<=1596:
        ridge,radius=at(BRIDGE,y)
        depth+=ridge*soft(u/radius)+2.3*soft((u-9)/4)*soft((y-1537)/4)
    return x,y,depth+lift


def face(b, rings, oval, line):
    # The eyes and mouth interrupt the horizontal loops. Redirect each
    # opening into concentric quad rings for the orbital rim and muzzle.
    vertices,faces=[],[]
    def add(point):
        vertices.append(point)
        return len(vertices)-1

    def circle(indices):
        return list(zip(indices,indices[1:]+indices[:1]))

    def bridge(outer,inner):
        for (i,j),(p,q) in zip(circle(outer),circle(inner)):
            faces.append((i,j,q,p))

    holes=[(2,14,1550,1596),(-14,-2,1550,1596),(-6,6,1498,1527)]
    rows={}
    n=20
    for y,w,ear,_,rear in PROFILE:
        row={}
        for i in range(-n,n+24):
            if any(left<i<right and lo<y<hi for left,right,lo,hi in holes):
                continue
            # Give the bridge of the nose its own narrow strips of quads.
            if i<=n:
                a=i*pi/(n*2)
                x=w*sin(a)*(.71+.29*sin(a)**2)
                row[i]=add(surface(x,y))
            else:
                a=(i-n)*pi/24
                row[i]=add((w*cos(a),y,ear+(rear-ear)*sin(a)))
        rows[y]=row
    for a,c in zip(PROFILE,PROFILE[1:]):
        row,other=rows[a[0]],rows[c[0]]
        for i in row:
            j=i+1 if i<n+23 else -n
            if j in row and i in other and j in other:
                faces.append((row[i],row[j],other[j],other[i]))
    faces.append(tuple(reversed(rows[PROFILE[0][0]].values())))
    faces.append(tuple(rows[PROFILE[-1][0]].values()))

    for left,right,lo,hi in holes:
        levels=[y for y in rows if lo<y<hi]
        boundary=([rows[lo][i] for i in range(left,right+1)]
                  +[rows[y][right] for y in levels]
                  +[rows[hi][i] for i in range(right,left-1,-1)]
                  +[rows[y][left] for y in reversed(levels)])
        lip=lo==1498
        center=0 if lip else (36 if left>0 else -36)
        # Start on the bottom arc. Keep the corners on the horizontal
        # meridian so the closed lid and lip ends stay on the cheek.
        count=len(boundary)
        ring=boundary
        sizes=[(17.5,7.1),(14.2,4.5),(11,2.7),(8,1)] if lip else [(24,19),(21,16),(17,13),(12,9),(7,5)]
        for w,h in sizes:
            loop=[]
            for i in range(count):
                a=tau*(i-(right-left)/2)/count-pi/2
                x=center+w*cos(a)
                y=(1514 if lip else 1573)+h*sin(a)
                if not lip:
                    y+=(abs(x)-36)*.056
                lift=.4 if lip else -.64*soft((w-12)/8)
                loop.append(add(surface(x,y,lift)))
            bridge(ring,loop)
            ring=loop
        # A narrow concealed quad patch under each painted feature.
        sixth=(right-left)//2
        m=count//2-sixth
        tile={}
        for i in range(sixth+1):
            tile[i,0]=ring[i]
            tile[i,m]=ring[2*sixth+m-i]
        for j in range(1,m):
            tile[0,j]=ring[-j]
            tile[sixth,j]=ring[sixth+j]
            for i in range(1,sixth):
                p=Vector(vertices[tile[0,j]]).lerp(Vector(vertices[tile[sixth,j]]),i/sixth)
                tile[i,j]=add(surface(p.x,p.y,.35 if lip else -.44))
        for i in range(sixth):
            for j in range(m):
                faces.append((tile[i,j],tile[i+1,j],tile[i+1,j+1],tile[i,j+1]))
    b.mesh(HEAD,SKIN,[tuple(c*.001 for c in p) for p in vertices],faces)

    def draw(color,points,width,s=1,lift=1):
        line(HEAD,color,[surface(s*x,y,lift) for x,y in points],width)

    draw(SEPIA,[(0,1551),(.3,1545),(.6,1541),(2,1538)], [.1,.72,.85,.1],lift=.65)
    # Short parted mouth and a lower lip catching a point of paper.
    bow=[(-11,1513,1513.3),(-7,1510,1514),(-2,1509,1514.8),
         (3,1509,1514.7),(7,1510,1514),(11,1513,1513.3)]
    rings(HEAD,ROSE,[[surface(x,y+(z-y)*t,1) for x,y,z in bow] for t in (0,.4,.7,1)],False)
    draw(LIP,[(-12,1513),(-8,1514),(-3,1515),(3,1514.9),(8,1514),(12,1512.5)],
         [.12,.9,1.56,1.46,.9,.09],lift=1.56)
    draw(DARK,[(-7,1514),(-1,1514.1),(5,1514)],[.1,1.14,.1],lift=1.82)
    draw('ink#fff9ec',[(-5,1510),(-1,1510),(3,1510)],[.1,.89,.1],lift=1.47)
    draw(SEPIA,[(-6,1505),(0,1504),(5,1505)],[.1,.45,.1],lift=.67)

    # Match walk-avatar's paired eyelid excursions and independent lash
    # channel. Every iris point converges on the same closed-eye arc.
    for name,y,z in [('LidUpper',1.58,.088),('LidLower',1.56,.088),('Lash',1.58,.093)]:
        b.joint(name,HEAD,(0,y,z),(0,y+.01,z))

    def lids(x):
        t=min(1,max(0,(x-17)/38))
        arc=max(0,1-(2*t-1)**2)
        center=1571+2.5*t
        return center-10.9*arc**.75,center+14.8*arc**.65,center-4.6*arc

    def fold(p):
        closed=lids(abs(p[0])*1000)[2]
        w=min(1,max(0,(1000*p[1]-closed+8)/30))
        return {'LidUpper':w,'LidLower':1-w}

    def lash(p):
        _,high,closed=lids(abs(p[0])*1000)
        w=min(1,(high-closed)/20)
        return {HEAD:1-w,'Lash':w}

    for s in (-1,1):
        def eye(x,y,lift):
            dome=2.99*soft((x-36)/18)*soft((y-1573)/17)
            return surface(s*x,y,dome+lift)
        columns=[17.01+37.98*i/20 for i in range(21)]
        def patch(color,cols,lift,n=6):
            rings(fold,color,[[eye(x,lo+(hi-lo)*j/n,lift) for x,lo,hi in cols][::s]
                              for j in range(n+1)],False)
        patch(WHITE,[(x,*lids(x)[:2]) for x in columns],1)
        patch('#d2c7c2',[(x,lo*.17+hi*.83,hi) for x in columns for lo,hi,_ in [lids(x)]],1.36,2)
        cx=34.2
        def iris(color,cy,rx,ry,lift):
            cols=[]
            for j in range(17):
                a=(pi-.015)*(j/16-.5)
                x=cx+rx*sin(a)
                lo,hi,_=lids(x)
                cols.append((x,max(lo,cy-ry*cos(a)),min(hi,cy+ry*cos(a))))
            patch(color,cols,lift)
        iris(DARK,1575,7.45,11.3,1.97)
        iris('#495476',1572.3,6.25,8.1,2.41)
        iris('ink#211d28',1576.4,4.87,8.65,2.82)
        oval(fold,'ink#fffdf6',eye(cx-2.6*s,1579.4,3.47),(1.92,2.15,.65),n=10)
        oval(fold,'ink#fff4d2',eye(cx+2.6*s,1567,3.1),(.9,.67,.5),n=8)
        top=[eye(x,lids(x)[1],2.83) for x in columns]
        weights=[.22+sin(pi*i/22)**.6*(.82+.087*i) for i in range(21)]
        line(lash,DARK,top,weights)
        line(lash,DARK,[eye(43,1585,2.8),eye(50,1582,3),eye(56,1577,2.25),
                        eye(60,1579,1.55)],[.2,2.44,1.46,.1])
        line(fold,SEPIA,[eye(x,lids(x)[0],1.4) for x in (43,47,50,53,55)],
             [.1,.38,.59,.8,.15])
        draw(SEPIA,[(18,1584),(25,1590),(36,1592),(44,1591),(50,1588)],[.12,.67,.81,.7,.1],s)
        draw(DARK,[(14,1599),(19,1602),(30,1606),(41,1607),(52,1603),(59,1599)],
             [.17,1.9,2.34,2,1.08,.14],s,1.26)
        draw(SEPIA,[(6,1535),(9,1536),(12,1535)],[.1,.52,.1],s,.6)
        for i,x in enumerate((39,45,51,56)):
            y=1544+i
            draw(ROSE,[(x-2,y-3),(x,y),(x+2,y+4)],[.1,.94,.1],s,.72)


def model_head(b, rings, oval, line, hoop):
    face(b,rings,oval,line)
    for s,side in [(-1,'R'),(1,'L')]:
        # A folded helix, recessed bowl and pierced lobe. The outer rim
        # turns forward so the fold still reads in profile.
        def ear(u,y,d):
            return s*(81+u*.64+d*.77),1540+y,2-u*.77+d*.64
        perimeter=[(-13,13),(-7,21),(2,24),(11,22),(16,16),(17,6),(14,-5),
                   (10,-14),(6,-21),(0,-24),(-7,-21),(-11,-11),(-14,0)]
        rows=[]
        for r,d in [(.17,-15),(.78,-12),(1,-4),(1,1),(.9,6),(.73,7),(.59,3),(.25,1)]:
            row=[ear(u*r,y*r,d) for u,y in perimeter]
            rows.append(row[::-s])
        rings(HEAD,SKIN,rows)
        oval(HEAD,ROSE,ear(1,1,2),(4,14,7),n=12)
        line(HEAD,SEPIA,[ear(u,y,6) for u,y in [(-8,10),(-1,17),(9,16),(11,7),(7,0),(6,-7)]],
             [.12,1.16,1.15,.86,.76,.1])
        line(HEAD,SEPIA,[ear(u,y,7) for u,y in [(-8,1),(-1,7),(3,5),(-1,1),(-2,-5),(4,-9)]],
             [.1,.95,.85,.71,.86,.1])
        oval(HEAD,GOLD,(87*s,1521,4),(4.8,5,4.5),n=12)
        oval(HEAD,'ink#ffedb0',(89*s,1523,7),(1.7,1.7,1.4),n=8)
        name='Hoop'+side
        b.joint(name,HEAD,(.087*s,1.521,.004),(.097*s,1.472,-.001))
        hoop(name,(92*s,1496,2),(s*9,1,12),(s*5,-24.5,-2),2.7)

    # Rake the hairline back from the part, break it above the ears, and
    # tighten it into the nape below the tie.
    def crown(a,v,lift=0):
        ripple=(2.2*sin(5*a+1.9*v)+1.7*cos(9*a+2*v)+1.1*sin(15*a-v))*cos(v)**2
        r=lift+ripple
        return ((100+r)*sin(a)*cos(v)-4*sin(v),
                1595+(116+r)*sin(v),-20+(128+r)*cos(a)*cos(v))
    cap=[]
    for j in range(21):
        row=[]
        for i in range(64):
            a=tau*i/64
            low=-.23+.79*cos(a)+.056*sin(5*a)+.12*soft(cos(a)/.20)
            row.append(crown(a,low+(pi/2-low-.014)*j/20))
        cap.append(row)
    cap.insert(0,[(x*.67,1586+(y-1586)*.67,-11+z*.66) for x,y,z in cap[0]])
    rings(HEAD,HAIR,cap)

    # Each lock is a smooth sweep through artist-placed sections. Extend
    # the broad face of the ribbon across the flow, even on a hooked tip.
    def lock(bone,knots,axis=(1,0,0),accent=False,spark=False):
        controls=list(map(Vector,knots))
        rows=[]
        for j in range(4*(len(knots)-1)+1):
            i=min(j//4,len(controls)-2)
            t=j/4-i
            a,c=controls[i:i+2]
            m=(c-controls[max(i-1,0)])*.5
            n=(controls[min(i+2,len(controls)-1)]-a)*.5
            q=a+(c-a)*(t*t*(3-2*t))+m*(t*(1-t)**2)-n*(t*t*(1-t))
            tangent=((c-a)*(6*t*(1-t))+m*((1-t)*(1-3*t))+n*(t*(3*t-2))).to_3d().normalized()
            depth=tangent.cross(Vector(axis)).normalized()
            across=depth.cross(tangent)
            rows.append([tuple(q.to_3d()+across*(max(.23,q[3])*cos(a))+depth*(max(.21,q[4])*sin(a)))
                         for a in (tau*k/12 for k in range(12))])
        rings(bone,HAIR,rows)
        if spark:
            # Sample actual strand vertices to keep the broken band on
            # the surface as the fringe swings across the forehead.
            for i,k,w in [(6,2,1.75),(7,3,3.4),(8,4,1.64)]:
                line(bone,'ink#fffdf6',[rows[j][k] for j in (i-1,i,i+1)],[.1,w,.1])
        if accent:
            path=[row[3] for row in rows[4:-3:2]]
            line(bone,SHEEN,path,1.12)

    b.joint('Pony',HEAD,(0,1.596,-.118),(0,1.538,-.197))
    b.joint('PonyTip','Pony',(0,1.538,-.197),(0,1.445,-.213))
    def tail(p):
        _,y,z=p
        move=fade((-.104-z)/.074)
        tip=fade((1.558-y)/.082)
        return {HEAD:1-move,'Pony':move*(1-tip),'PonyTip':move*tip}

    # A rounded draw at the tie, a weighted centre, and staggered,
    # outward-turning tips sharing the same two spring joints.
    oval(HEAD,HAIR,(0,1589,-119),(66,53,35),n=22)
    lock(tail,[(0,1590,-116,37,29),(-7,1599,-165,64,44),(-12,1560,-197,75,53),
               (-11,1510,-199,69,46),(-18,1482,-218,56,29),(-24,1468,-228,28,14),
               (-32,1462,-238,3,2)])
    for x,z,end,tip,y in [
        (-68,-185,-102,-228,1440),(-55,-221,-70,-259,1428),(-17,-231,-38,-263,1441),
        (14,-229,-4,-264,1435),(47,-210,64,-256,1449),(60,-189,84,-229,1458),
        (-47,-169,-84,-194,1451),(22,-168,15,-193,1436)]:
        lock(tail,[(.18*x,1590,-138,14,14),(.62*x,1598,-175,28,28),
                   (x,1557,z,27,27),(x*1.1,1500,z-8,26,19),
                   (x*.45+end*.55,y+22,tip+19,17,11),(x*.14+end*.86,y+6,tip+8,7,5),
                   (end,y,tip,.35,.31)])
    for s in (-1,1):
        lock(tail,[(s*27,1641,-96,11,9),(s*70,1608,-148,17,18),
                   (s*80,1563,-182,9,12),(s*96,1523,-199,1,.6)],(0,0,1))
        for path,r in [
            ([(48,1624,-94),(89,1595,-157),(98,1546,-178),(91,1511,-183)],[2,3,1.8,.1]),
            ([(51,1579,-205),(91,1517,-210),(104,1460,-229),(98,1439,-245)],[6,5,2,.1]),
            ([(27,1533,-234),(42,1498,-249),(58,1457,-260),(67,1442,-254)],[6,6,3,.1])]:
            line(tail,HAIR,[(s*x,y,z) for x,y,z in path],r)
        line(tail,SHEEN,[(s*x,y,z) for x,y,z in [(34,1599,-221),(52,1582,-239),
                        (54,1543,-247),(46,1513,-244)]],[.2,2.4,1.4,.1])
        lock(HEAD,[(s*25,1680,0,19,20),(s*62,1648,-44,34,35),
                   (s*77,1604,-67,32,24),(s*62,1547,-90,30,22),(s*36,1484,-77,.4,.3)],
             (0,0,1))
        line(HEAD,HAIR,[(s*79,1637,-39),(s*104,1588,-71),(s*88,1544,-98),
                        (s*64,1519,-132)],[.3,2.2,1.8,.1])

    # Keep each fringe attached to one side of the part across its entire
    # width. A spatial left/right split would tear the central curl.
    for s,side in [(-1,'R'),(1,'L')]:
        name='Fringe'+side
        b.joint(name,HEAD,(s*.032,1.666,.083),(s*.058,1.573,.078))
        def fringe(p):
            w=fade((1.673-p[1])/.099)
            return {HEAD:1-w,name:w}
        def mirrored(rows):
            return [(s*x,y,z,w,d) for x,y,z,w,d in rows]

        lock(fringe,mirrored([(1,1699,19,13,14),(39,1680,59,23,25),(71,1647,68,22,22),
                              (83,1603,60,18,19),(81,1568,52,10,13),(70,1534+8*s,47,.3,.4)]),spark=s<0)
        lock(fringe,mirrored([(18,1696,26,13,13),(60,1666,48,21,23),
                              (96,1624,49,13,14),(106,1593,44,8,8),(101,1567+12*s,43,.2,.2)]))
        lock(fringe,mirrored([(6,1695,37,14,12),(31,1670,79,19,21),(52,1638,98,14,10),
                              (60,1608,99,9,7),(62,1587+3*s,93,.4,.3)]))
        line(fringe,HAIR,[(x*s,y,z) for x,y,z in [(38,1665,54),(84,1645,76),(98,1607,74),
                            (95,1587,71)]],[1.5,3.7,2,.1])
        line(fringe,HAIR,[(x*s,y,z) for x,y,z in [(58,1631,85),(77,1592,79),(69,1555,67)]],
             [5.8,3,.1])
        if s>0:
            lock(fringe,[(-10,1702,3,13,14),(-3,1687,62,19,19),(7,1653,103,15,14),
                         (9,1614,115,10,9),(1,1586,112,4,3),(-10,1566,107,.2,.2)],accent=True)
            lock(fringe,[(-7,1698,12,16,17),(13,1680,70,20,21),(24,1648,106,13,12),
                         (28,1613,113,6,6),(29,1595,109,.25,.25)])
        else:
            lock(fringe,[(-8,1702,21,15,18),(-27,1684,69,17,16),(-45,1641,100,11,13),
                         (-57,1613,97,3,4),(-66,1591,89,.2,.2)],spark=True)
            line(fringe,HAIR,[(-4,1686,53),(-34,1673,96),(-77,1649,84),(-108,1612,75),
                             (-124,1589,69)],[3,6,5,2.4,.15])

    line(HEAD,HAIR,[(-2,1695,18),(-19,1716,31),(-61,1707,48),(-99,1682,41)],
         [5,2.7,1,.1])
    line(HEAD,HAIR,[(10,1693,30),(39,1701,52),(82,1674,53),(110,1646,34)],
         [1.2,1.6,1.1,.1])
    line(HEAD,HAIR,[(-41,1681,17),(-73,1678,36),(-119,1643,62),(-139,1619,54)],
         [1.2,1.7,.88,.1])
    # Broken paper-white reflections across the turn of the crown.
    for i in range(11):
        a=-1.97+i*.106
        v=.67+.14*sin(i*.36)+.035*cos(i*2.8)
        w=(1,2,4,5,2,1.7,4.3,2.6,1.4,3,1.2)[i]
        line(HEAD,'ink#fffdf6',[crown(a-.025*t,v+.089*t,3.2) for t in (-1,0,1)],
             [.11,w,.15])
    for i in range(7):
        a=-2.3-i*.116
        v=.91+.18*sin(i*.6)+.04*cos(i*2)
        line(HEAD,'ink#fffdf6',[crown(a-.05*t,v+.065*t,2.1) for t in (-1,0,1)],
             [.15,2.8+1.9*sin(2*i),.15])
