"""Loose tangerine shirt, cropped trousers and a pale pageboy cut."""
from math import cos, sin, pi, copysign, exp


def model(b):
    pen='ink#302633'
    ochre='ink#6d432c'
    denim='ink#3e405b'
    cotton='#f8924d'
    fold='#d97038'
    chambray='#b7c6e5'
    skin='#fff3df'
    hair='#ffe3a6'
    brass='#e9b565'
    black='#272633'
    head='Head'
    hip='Hips'
    # Soft parts share each base layer's skinning. One spring per patch,
    # pinning the stitches and blending toward the free edge. All the ink
    # and trim on that piece use the same sampler as the cloth or hair.
    def ease(a,b,v):
        t=min(1,max(0,(v-a)/(b-a)))
        return t*t*(3-2*t)

    def drape(base,bone,w):
        return {**{k:v*(1-w) for k,v in base.items()},bone:w}

    b.joint('ShirtFront','Spine',(0,1.198,.095),(0,1.046,.163))
    b.joint('ShirtBack','Spine',(0,1.198,-.092),(0,1.046,-.106))
    for s,side in [(1,'L'),(-1,'R')]:
        b.joint('Collar'+side,'Chest',(s*.047,1.423,.066),(s*.077,1.303,.13))
        b.joint('Fringe'+side,'Head',(s*.039,1.646,.083),(s*.05,1.535,.121))

    def torso(p):
        _,y,z=p
        # Keep the tuck on the waistband. Only the fabric above it floats.
        w=.83*ease(1.026,1.062,y)*ease(1.215,1.094,y)*ease(.02,.094,abs(z))
        return drape(b.torso(p),'ShirtFront' if z>0 else 'ShirtBack',w)

    def collar(p):
        x,y,z=p
        w=ease(1.416,1.31,y)*ease(.044,.097,z)*ease(.012,.06,abs(x))
        return drape({'Chest':1},'CollarL' if x>0 else 'CollarR',w)

    def fringe(p,side=None):
        x,y,z=p
        if side is None:
            # The cap barely moves. Blend across the part at centre.
            w=.4*ease(1.646,1.555,y)*ease(.017,.09,z)
            left=ease(-.034,.034,x)
            return {head:1-w,'FringeL':left*w,'FringeR':(1-left)*w}
        w=ease(1.646,1.539,y)*ease(.017,.09,z)
        return drape({head:1},'FringeL' if side>0 else 'FringeR',w)

    # Stitch lines attached to the same shaped sections as the fabric.
    class Garment(list):
        def __init__(self,sections,creases=()):
            super().__init__(sections)
            self.creases=creases

        def samples(self):
            # Roll through broad changes in section without softening a
            # drafted crease or rounding off a turned edge.
            for a,c in zip(self,self[1:]):
                yield a[0]
                if c[0]-a[0]>.012:
                    yield .5*(a[0]+c[0])
            yield self[-1][0]

        def section(self,i,t):
            a,c=self[i:i+2]
            x=self[max(0,i-1)]
            z=self[min(len(self)-1,i+2)]
            def blend(j):
                span=c[0]-a[0]
                u=(c[j]-x[j])*span/(c[0]-x[0]) if i>0 else c[j]-a[j]
                v=(z[j]-a[j])*span/(z[0]-a[0]) if i<len(self)-2 else c[j]-a[j]
                return a[j]+(c[j]-a[j])*t*t*(3-2*t)+t*(1-t)*(u*(1-t)-v*t)
            return [blend(j) for j in range(1,5)]

    def on(rows, y, angle, s=1, back=1, lift=.001):
        i=0
        while i<len(rows)-2 and rows[i+1][0]<y:
            i+=1
        bottom,top=rows[i:i+2]
        t=(y-bottom[0])/(top[0]-bottom[0])
        a,c,w,d=rows.section(i,t) if isinstance(rows,Garment) else [u+(v-u)*t for u,v in zip(bottom[1:5],top[1:5])]
        p=(bottom[5] if len(bottom)>5 else 1)*(1-t)+(top[5] if len(top)>5 else 1)*t
        def h(v):return copysign(abs(v)**p,v)
        if isinstance(rows,Garment):
            theta=s*(angle if back>0 else pi-angle)
            if a<-.045:
                theta=-theta
            for az,yy,span,height,depth,slope in rows.creases:
                delta=y-yy
                u=abs((theta-az-slope*delta+pi)%(2*pi)-pi)/span
                v=abs(delta)/height
                lift+=depth*max(0,1-u*u-v*v)**2
        return (a+s*(w+lift)*h(sin(angle)),y,c+back*(d+lift)*h(cos(angle)))

    def stroke(bone,rows,path,s=1,back=1,color=pen,r=.00135):
        # Include intermediate sections on long ink lines so the stroke
        # follows the corners of a pressed cuff and the relief of a tuck.
        points=[on(rows,*path[0],s,back)]
        for (y0,a0),(y1,a1) in zip(path,path[1:]):
            if isinstance(rows,Garment) and rows.creases and not isinstance(r,list) and y1!=y0:
                for row in rows if y1>y0 else reversed(rows):
                    t=(row[0]-y0)/(y1-y0)
                    if .09<t<.91:
                        points.append(on(rows,row[0],a0+(a1-a0)*t,s,back))
            points.append(on(rows,y1,a1,s,back))
        b.line(bone,color,points,r)

    # A continuous face cage. Each row is an authored profile landmark
    # in mm: height, half span, cheek at centre, occiput, rise at the
    # back of the jaw, projection of bridge / lips and its lateral falloff.
    # Tilting the low loops into the ear keeps the lip break off the cheek.
    def cheek(y,front,projection,width):
        # Smooth the cheek plane through the close-set lip and bridge loops.
        delta=y-1451
        span=48+.218*delta+.00025*delta**2
        return y,span,front,-58-.27*delta,59-.55*delta,projection,width

    profile=[
        (1465, 37,  59,-44, 19,  0,25),
        (1459, 43,  79,-48, 39,  1,24),
        (1451, 49,  92,-55, 59,  2,24),
        cheek(1454,97,4,23),cheek(1461,100,5,21),cheek(1469,101,4,19),
        cheek(1476,101,1,17),cheek(1480,102,3,17),cheek(1484,102,8,18),
        cheek(1487,102,9,19),cheek(1489,102,7,20),cheek(1492,102,11,20),
        cheek(1497,102,8,17),cheek(1506,101,8,15),cheek(1511,101,8,14),
        cheek(1515,100,16,14),cheek(1519,100,26,14),cheek(1522,100,28,14),
        cheek(1528,100,24,14),cheek(1535,99,21,15),cheek(1545,97,16,16),
        cheek(1557,96,10,17),
        (1570, 74, 100,-88,  0,  5,17),
        (1582, 79, 102,-89,  0,  2,17),
        (1612, 81,  96,-91,  0,  0,17),
        (1641, 77,  81,-81,  0,  0,17),
        (1668, 55,  52,-61,  0,  0,17),
        (1681, 20,  15,-27,  0,  0,17)]
    half=[0,.035,.068,.105,.145,.19,.24,.3,.37,.46,.56,.68,.8,.94,
          1.08,1.23,1.37,1.51,1.65,1.81,1.99,2.17,2.36,2.56,2.76,2.95,pi]
    angles=half+[-a for a in half[-2:0:-1]]
    def face_row(row,a):
        y,w,f,k,tilt,projection,width=row
        x=w*sin(a)
        q=.5-.5*cos(a)
        z=f+(k-f)*q
        h=y+tilt*q*(1.43-.43*q)
        if cos(a)>0:
            def bump(x0,h0,sx,sy):
                return max(0,1-((abs(x)-x0)/sx)**2-((h-h0)/sy)**2)**2
            # Median ridge, subtle nostril wing, malar planes and eye socket.
            z+=projection*max(0,1-(x/width)**2)**2
            z+=6*bump(11,1518,8,7)+5*bump(46,1533,25,27)
            z-=4*bump(33,1555,24,16)+2*bump(37,1504,16,22)
            z+=3*bump(28,1571,25,11)
            # The chin's flat and the turn of the mandibular angle.
            z+=4*bump(17,1464,16,25)+3*bump(50,1481,14,36)
        return x*.001,h*.001,z*.001
    loops=[[face_row(row,a) for a in angles] for row in profile]
    # Continue the jaw loops into the open collar. Keep the underside
    # of the chin on the head and soften the turn down the nape.
    def throat(p):
        _,y,z=p
        chest=1-ease(1.388,1.441,y)
        turn=ease(1.426,1.484,y+.035*ease(.035,.065,z)*ease(1.425,1.451,y))
        return {'Chest':chest,'Neck':1-chest-turn,head:turn}
    neck=[(1.302,.004,.067,.062),(1.326,.005,.063,.066),
          (1.343,.004,.058,.062),(1.36,.001,.055,.057),
          (1.379,-.002,.05,.051),(1.392,-.004,.045,.047),
          (1.407,-.006,.041,.043),(1.423,-.008,.039,.041),
          (1.439,-.007,.037,.04),(1.451,-.005,.036,.04)]
    skin_rows=[[(w*sin(a),y,z+d*cos(a)) for a in angles] for y,z,w,d in neck]
    skin_rows.append([(.036*sin(a),1.463-.005*cos(a),-.001+.041*cos(a)) for a in angles])
    b.rings(throat,skin,[v for row in skin_rows+loops for v in row],len(angles))

    # Interpolate the actual surface, including the lifted jaw loops.
    # Fold strokes, the lids and the mouth stay registered to the sculpt.
    def face(x,y,lift=.6):
        def interp(a,b,t):return a+(b-a)*t
        def section(row):
            for p,q in zip(row,row[1:]):
                if p[0]*1000<=abs(x)<=q[0]*1000:
                    t=(abs(x)*.001-p[0])/(q[0]-p[0])
                    return interp(p[1],q[1],t),interp(p[2],q[2],t)
            return 0,0
        last=None
        for row in loops[2:]:
            h,z=section(row)
            if last and last[0]<=y*.001<=h:
                return x*.001,y*.001,interp(last[1],z,(y*.001-last[0])/(h-last[0]))+lift*.001
            last=h,z
        raise ValueError((x,y))
    def draw(points,widths,color=pen,s=1):
        b.line(head,color,[face(s*x,y) for x,y in points],[w*.001 for w in widths])
    draw([(-24,1487),(-20,1487),(-13,1488.7),(-6,1489.1),(0,1488.6),
          (4,1489),(10,1488.8),(17,1488.3),(22,1487),(24,1486.4)],
         [.13,1.15,1.38,1.27,1.55,1.3,1.12,1.14,.8,.1])
    draw([(-10,1479),(-6,1478.4),(1,1478.4),(7,1479.1)],[.15,1.06,.91,.08],'ink#775050')
    draw([(-2,1516),(-4,1517),(-6,1517.3),(-8,1517.4),(-11,1518),(-14,1518)],
         [.08,.74,1.14,1.27,.87,.07])
    draw([(-1,1534),(-.7,1529),(-.4,1522),(0,1520),(1,1519)],[.1,.5,.94,1.04,.12])
    for s in (-1,1):
        # Narrow reflected whites, swept lids and a restrained lower lash
        # are only visible through the moving split in the fringe.
        upper=[(14,1550),(19,1553),(26,1555),(34,1556),(42,1556),(49,1556.4),(54,1558)]
        lower=[(14,1550),(19,1549.4),(26,1548.6),(34,1548.7),(42,1550.2),(49,1553),(54,1558)]
        eye=[face(s*x,y,.62) for p,q in zip(upper,lower) for x,y in (p,q)][1:-1]
        quads=[(0,2,1)]+[(i,i+1,i+3,i+2) for i in range(1,len(eye)-3,2)]+[(9,10,11)]
        b.mesh(head,'#8b8b9f',eye,quads if s>0 else [f[::-1] for f in quads])
        b.oval(head,black,face(32*s,1552,1.05),(.0067,.0045,.0015),(0,.54*s,0),16)
        b.oval(head,'#fdf0d5',face((32-1.5*s)*s,1554,2.5),(.001,.001,.001),n=8)
        draw(upper,[.12,.72,1.49,1.83,1.55,.92,.16],s=s)
        draw(lower[2:-1],[.12,.66,.76,.14],'ink#565063',s)
        draw([(15,1562),(20,1564),(31,1568),(46,1571),(58,1571)],
             [.17,2.36,3.27,2.7,.1],s=s)
        # Outline the turn of the jaw with a single thinning contour.
        b.line(head,'ink#564557',[(s*x,y-.0005,z+.0002) for x,y,z in loops[2][3:20]],
               [.0001,.00035,.00059,.0007,.00076,.00089,.00095,.00097,.00102,
                .0011,.00108,.00103,.00093,.0009,.00069,.00041,.0001])

        # Sculpted helix and concha, anchored under the hair at the temple.
        rim=[(78,1510,11),(80,1512,15),(82,1519,19),(86,1532,23),
             (91,1547,22),(95,1558,15),(98,1564,5),(99,1565,-6),
             (99,1561,-16),(97,1553,-21),(95,1541,-20),
             (92,1531,-15),(89,1523,-8),(86,1514,1)]
        def point(p):
            x,y,z=p
            return s*(x-3)*.001,y*.001,z*.001
        def cartilage(t,offset):
            return [point((85+(x-85)*t+offset,1535+(y-1535)*t,4+(z-4)*t)) for x,y,z in rim]
        sections=[cartilage(t,d) for t,d in ((.53,-31),(.84,-12),(1,-4),(1,0),(.82,3),(.59,0),(.25,-5))]
        ear=[p for ring in sections for p in (ring if s<0 else reversed(ring))]
        b.rings(head,skin,ear,len(rim))
        b.line(head,pen,cartilage(.85,3.5)[2:12],.00142)
        b.line(head,ochre,cartilage(.99,.2)[:5],.00093)
        b.line(head,pen,[point(p) for p in [(88,1517,12),(91,1529,9),(93,1536,13),
                  (95,1544,11),(96,1549,5),(95,1545,-3),(93,1534,-6),(90,1529,-5)]],.0013)
        b.line(head,ochre,[point(p) for p in [(90,1529,11),(93,1535,4),(93,1534,-1)]],.00117)


    # A single swept cut. The edge follows the brow, turns up over
    # the ear, then tucks against the nape. Dimensions are in mm.
    hairline=[(0,1535),(.14,1539),(.24,1533),(.41,1541),(.48,1538),
              (.66,1539),(.74,1543),(.94,1535),(1.04,1545),(1.19,1529),
              (1.30,1550),(1.47,1566),(1.64,1572),(1.78,1562),
              (1.93,1543),(2.06,1536),(2.29,1523),(2.57,1514),
              (2.88,1513),(pi,1516)]

    def hem(a):
        angle=abs(a)
        for (low,u),(high,v) in zip(hairline,hairline[1:]):
            if angle<=high:
                t=(angle-low)/(high-low)
                return u+(v-u)*t+1.8*sin(7*a)-1.2*sin(13*a)
        return 1516

    def crop(a,i,lift=0):
        z=cos(a)
        edge=hem(a)
        side=ease(.34,.02,abs(z))
        at_back=ease(.05,-.94,z)
        ear=ease(1.96,1.76,abs(a))*ease(1.21,1.42,abs(a))
        # Rise, width, front and back projection, parting.
        rings=[
            (edge+15,59,92,43,0),(edge+3,76,119,53,0),
            (edge,85,134,60,0),(edge+5,93,146,66,0),
            (edge*.64+1597*.36,101,154,85,0),
            (edge*.33+1597*.67,106,153,105,-1),
            (1598,105,147,111,-2),(1624,100,141,109,-2),
            (1652,94,130,105,1),(1672,81,108,98,2),
            (1684,64,78,96,7),(1696,46,46,80,9),
            (1708,26,13,62,12),(1715,12,-16,52,12),
            (1716,3,-30,40,11)]
        y,w,front,rear,part=rings[i]
        low=ease(1597,1518,y)
        # Behind the ears the flat planes fold in and converge towards the neck.
        w-=low*(at_back*23+ear*7)
        w+=(9*side+12*at_back)*exp(-((y-1567)/23)**2)
        w+=(1.7*sin(5*a+.9)+1.3*sin(9*a))*ease(1716,1620,y)
        v=(sin(a)*w+part)
        depth=.5*(front-rear)+(front+rear)*.5*z
        # Keep the arc of the ear opening centred on the helix.
        depth-=side*(18-5*ear)*ease(1690,1610,y)
        if i<6:
            depth+=4.8*sin(5*a)*ease(.3,.9,z)*(1-i/6)
        if i<=1:
            depth-=9*ease(0.,1.,z)
        return ((v+lift*sin(a))*.001,(y+lift*ease(1630,1710,y))*.001,
                (depth+lift*z)*.001)

    n=112
    cap=[crop(-pi+j*2*pi/n,i) for i in range(15) for j in range(n)]
    b.rings(fringe,hair,cap,n)
    def comb(joint,color,path,widths,lift=.65):
        b.line(joint,color,[crop(a,i,lift) for a,i in path],[v*.001 for v in widths])

    # Just a few tapered cuts in the broad fringe. Let the edge and
    # the pen share the spring weights, including across the part.
    for s in (-1,1):
        for a,r,rows in [(.25,1.05,6),(.57,1.32,8),(.92,1.23,9),(1.18,.86,6)]:
            def curve(i):
                return s*(a+.073*(i-2)/6-.14*sin((i-2)*pi/(rows-2)))+.038*cos(a*6+i*.3)
            comb(fringe,pen,[(curve(i),i) for i in range(2,rows+1)],
                 [.18]+[r]*(rows-3)+[.05])
        comb(fringe,'#fff7d3',[(s*.66,5),(s*.62,6),(s*.6,7)],[.15,1.6,.2])
        comb(head,ochre,[(s*2.54,2),(s*2.41,3),(s*2.33,4),(s*2.3,5)],[.2,1.2,.9,.05])

    # Sectioned locks at the loose lower edge. Each grows from the cap,
    # turns inward and tapers to a narrow point.
    def tuft(a,tip,offset,span,flare,bend,ink_edge=False):
        pts=[]
        ink_path=[]
        joint=fringe if abs(a)<1.32 else head
        for i,w,push,u,t in [(2,.25,0,1,1),(2,.43,flare*.54,.79,.4),
                             (3,.88,flare,.49,.04),(4,1,flare*.56,.18,0),
                             (5,.88,1.,0,0),(6,.69,-6.,0,0),(7,.33,-12.,0,0)]:
            theta=a+offset*u+bend*sin(u*pi)
            x,y,z=crop(theta,i,push)
            y=y+(tip*.001-y)*t
            if t==1:w=.018
            # At the nape the ends lie flat and disappear under the cap.
            d=span*(.51 if abs(a)<1.32 else .265)*w
            for k in range(12):
                across=span*w*sin(k*pi/6)
                out=d*cos(k*pi/6)
                pts.append((x+.001*(across*cos(theta)+out*sin(theta)),y,
                            z+.001*(out*cos(theta)-across*sin(theta))))
            ink_path.append((x+.001*d*sin(theta),y,z+.001*d*cos(theta)))
        b.rings(joint,hair,pts,12)
        if ink_edge:b.line(joint,pen,ink_path[:5],[.0001,.0011,.0013,.0009,.0001])

    tuft(-.32,1530,.16,18,1.7,.05)
    tuft(.48,1535,.17,18,1.5,.034)
    tuft(-.99,1524,.16,14,3,.09,True)
    tuft(1.16,1528,.04,8,3,-.07)
    tuft(-1.21,1526,.006,9,2,.03)
    for s in (-1,1):
        tuft(1.99*s,1529,-.052*s,11,2,.055*s)
        tuft(2.24*s,1516,.008*s,10,2,.052*s,True)
        tuft(2.43*s,1511+5*s,.029*s,13,2,-.03*s)
        tuft(2.68*s,1510-3*s,.09*s,11,2,-.05*s)
        tuft(2.93*s,1500+5*s,.12*s,12,3,-.02*s,True)
        tuft(2.08*s,1540,-.109*s,6,13,.064*s)
        comb(head,pen,[(s*2.84,2),(s*2.75,3),(s*2.64,4)],[.08,1.06,.2])
    tuft(3.11,1508,-.035,9,2,-.07)

    # Follow a bolt of cloth round the body, folding the surface along
    # diagonal creases. The same function runs for the ink on each crease.
    def tailored(rows,bone,color,creases,n=48):
        rows.creases=creases
        vertices=[on(rows,y,j*2*pi/n,lift=0)
                  for y in rows.samples() for j in range(n)]
        b.rings(bone,color,vertices,n)

    # The front billows out past the buckle in a long diagonal. The
    # shorter back hangs from a shallow, sloped yoke into a narrow tuck.
    shirt=Garment([
        (1.009,0,0,.093,.069),(1.024,0,0,.099,.074),
        (1.035,0,.008,.108,.092,.85),(1.046,0,.018,.122,.124,.86),
        (1.058,.002,.028,.121,.136,.86),(1.072,.003,.028,.118,.133,.87),
        (1.089,.004,.026,.116,.128,.89),(1.121,.003,.019,.119,.12,.89),
        (1.165,0,.013,.127,.111,.86),(1.218,0,.005,.142,.101,.87),
        (1.259,0,-.001,.152,.094,.87),(1.296,0,-.007,.164,.09,.82),
        (1.326,0,-.009,.17,.082,.84),(1.343,0,-.01,.149,.076,.86),
        (1.368,0,-.01,.108,.066,.91),(1.391,0,-.008,.076,.056),
        (1.407,0,-.004,.053,.046)])
    shirt.creases=[
        (.23,1.055,.49,.023,-.013,-6.1),
        (-.39,1.076,.51,.026,.009,5.6),
        (.73,1.093,.53,.046,-.012,4.9),
        (-.85,1.054,.55,.03,-.013,7.5),
        (2.38,1.061,.61,.03,.009,-8),
        (-2.70,1.067,.53,.033,-.012,-7.7),
        (2.44,1.21,.16,.124,-.011,-.6),
        (-2.3,1.21,.19,.137,-.009,.5)]
    verts=[]
    n=64
    def front_slot(y):
        return min(.47,max(0,(y-1.325)*3.15+max(0,y-1.371)*4.5))
    fs=[]
    previous=None
    for y in shirt.samples():
        slot=front_slot(y)
        start=len(verts)
        for j in range(n+int(slot>0)):
            a=slot+(2*pi-2*slot)*j/n
            verts.append(on(shirt,y,a,lift=0))
        # A single common seam below the first open button.
        row=[*range(start,len(verts))]
        if not slot:
            row.append(start)
        if previous:
            fs.extend((previous[j],previous[j+1],row[j+1],row[j]) for j in range(n))
        previous=row
    b.mesh(torso,cotton,verts,fs)
    for s in (-1,1):
        edge=[on(shirt,y,front_slot(y),s,lift=.0006) for y in (1.325,1.338,1.352,1.366,1.38,1.395,1.407)]
        b.line('Chest',pen,edge,.00135)
        b.line(throat,ochre,[(s*.014,1.364,.053),(s*.023,1.394,.035),(s*.029,1.425,.019),(s*.036,1.461,.004)],.00093)
    stroke(torso,shirt,[(y,.044) for y,*_ in shirt[:12]]+[(1.325,.04)],color=ochre,r=.00117)
    for y in (1.065,1.151,1.232,1.317):
        x,_,z=on(shirt,y,0)
        b.oval(torso,black,(x,y,z+.001),(.0056,.0056,.0025),n=12)
        b.oval(torso,brass,(x,y,z+.003),(.0035,.0035,.0018),n=12)
    for s in [-1,1]:
        stroke(torso,shirt,[(1.293,0),(1.292,.35),(1.286,.81),(1.278,.97),(1.269,1.16)],s,-1,r=.00176)
        stroke(torso,shirt,[(1.073,1.28),(1.127,.97),(1.186,.72),(1.244,.58),(1.284,.53)],s,-1,r=.00165)
        stroke(torso,shirt,[(1.106,1.17),(1.164,.91),(1.206,.98),(1.245,1.14)],s,r=.00162)
        if s==-1:
            stroke(torso,shirt,[(1.046,1.14),(1.063,.83),(1.112,.63),(1.156,.5)],s,color=fold,r=[.0002,.006,.004,.0001])
        stroke(torso,shirt,[(1.046,1.12),(1.07,.82),(1.106,.66),(1.18,.5)],s,r=.0017)
    stroke(torso,shirt,[(1.045,-.23),(1.058,-.46),(1.081,-.74)],back=-1,r=.0019)
    stroke(torso,shirt,[(1.045,.71),(1.054,.38),(1.048,.13),(1.057,-.05),(1.089,-.46)],back=-1,r=.0019)
    stroke(torso,shirt,[(1.072,.42),(1.104,.57),(1.136,.64),(1.103,.68),(1.072,.42)],back=-1,r=.00152)
    stroke(torso,shirt,[(1.045,-.64),(1.059,-.48),(1.076,-.18),(1.092,.19),(1.117,.34)],r=.00158)
    stroke(torso,shirt,[(1.043,.61),(1.066,.39),(1.085,.34)],r=.00158)

    # Raised collar. Swept from the center back to two separately
    # rolled points. Each cross section runs from neck to free edge.
    for s in (-1,1):
        sections=[]
        for i in range(9):
            a=pi-i*.265
            sections.append(((s*.052*sin(a),1.423-.018*cos(a),-.007+.062*cos(a)),
                             (s*.076*sin(a),1.383-.011*cos(a),-.008+.077*cos(a))))
        sections += [((s*.032,1.412,.051),(s*.079,1.364,.06)),
                     ((s*(.022+s*.002),1.407,.057),(s*.075,1.352,.073)),
                     ((s*.017,1.39,.069),(s*.07,1.339,.087)),
                     ((s*.02,1.365,.084),(s*.064,1.323+s*.004,.097))]
        verts=[]
        for j,(inset,edge) in enumerate(sections):
            x,y,z=inset
            X,Y,Z=edge
            peak=(.0038 if j<9 else .006)
            verts.extend([inset,((x*2+X)/3+s*peak*sin(min(j/2,pi/2)),(y*2+Y)/3,(z*2+Z)/3+peak*min(1,(j-4)*.5)),edge])
        fs=[(i,i+1,i+4,i+3) for i in range(len(verts)-3) if i%3!=2]
        # Turn the edge under so a lifted tip shows its underside in Blender.
        m=len(verts)
        inner=[(x*.979,y,z*.979) for x,y,z in verts]
        surface=fs+[tuple(i+m for i in reversed(face)) for face in fs]
        rim=[0,1,*range(2,m,3),m-2,*range(m-3,0,-3)]
        surface.extend((i,i+m,j+m,j) for i,j in zip(rim,rim[1:]+[0]))
        b.mesh(collar,'#ffa65a',verts+inner,surface if s<0 else [f[::-1] for f in surface])
        b.line(collar,pen,verts[::3],.00175)
        b.line(collar,pen,verts[2::3],.00164)
        b.line(collar,pen,verts[-6::3]+verts[-2:],.00179)
        b.line(collar,ochre,verts[25::3],.00115)

    # One continuous trouser surface. Each leg has 48 columns. At the
    # fork the inner 12 join their counterparts along a saddle seam. The
    # outer 36 continue over the seat to one uninterrupted waistband.
    seat=Garment([(.812,0,-.002,.153,.102,.81),(.838,0,-.004,.153,.105,.84),
          (.871,0,-.004,.149,.105,.86),(.909,0,-.004,.143,.099,.84),
          (.949,0,-.002,.13,.092,.84),(.979,0,0,.118,.084,.81),
          (1.004,0,0,.108,.08,.83),(1.025,0,0,.104,.074,.87)])
    seat.creases=[(.41,.935,.12,.075,-.004,1.1),(-.41,.935,.12,.075,-.004,-1.1),
                  (.89,.869,.31,.07,.004,-2.7),(-.89,.869,.31,.07,.004,2.7),
                  (2.59,.842,.42,.027,-.005,9.8),(-2.59,.842,.42,.027,-.005,-9.8)]
    cloth,polys,seam=[],[],{}
    def add(point,shared=None):
        if shared is not None:
            if shared in seam:
                return seam[shared]
            seam[shared]=len(cloth)
        cloth.append(point)
        return len(cloth)-1
    def join(s,low,high,loop=True):
        for i in range(0 if loop else 1,len(low)):
            f=(low[i-1],low[i],high[i],high[i-1])
            polys.append(f if s>0 else f[::-1])

    def trouser_weights(p):
        x,y,z=p
        if y<.712:
            return lower['L' if x>0 else 'R'](p)
        # Both sides use exactly the same weights along the inner seam.
        flex=1-ease(.718,.941,y)
        # The top of the near pocket stays on the belt as a leg swings.
        flex*=1-.32*ease(.72,.853,y)*ease(.043,.144,abs(x))*ease(-.04,.083,z)
        center=1-ease(.0,.045,abs(x))
        lock=ease(.712,.78,y)*center
        flex*=1-.64*lock
        left=.5*lock+(1-lock)*int(x>0)
        return {'ThighL':left*flex,'ThighR':(1-left)*flex,hip:1-flex}

    def trouser_half(s,rows):
        low=None
        for y in rows.samples():
            leg_ring=[on(rows,y,(j-6)*pi/24,s,lift=0) for j in range(48)]
            row=[add(p) for p in leg_ring]
            if low is None:
                polys.append(tuple(reversed(row) if s>0 else row))
            else:
                join(s,low,row)
            low=row
        rise=seat[0][0]
        arc=[on(seat,rise,j*pi/36,s,lift=0) for j in range(37)]
        saddle=[(0,rise-.061*sin(j*pi/12),-.002-.102*cos(j*pi/12)) for j in range(1,12)]
        for t in (.31,.66):
            row=[]
            for a,c in zip(leg_ring,arc+saddle):
                x,y,z=(v+t*(w-v) for v,w in zip(a,c))
                row.append(add((x,y,z+.026*sin(t*pi)*z)))
            join(s,low,row)
            low=row
        row=[add(p,(0,j) if j==0 or j>=36 else None) for j,p in enumerate(arc+saddle)]
        join(s,low,row)
        low=row[:37]
        for i,y in enumerate(list(seat.samples())[1:],1):
            row=[add(on(seat,y,j*pi/36,s,lift=0),(i,j) if j in (0,36) else None) for j in range(37)]
            join(s,low,row,False)
            low=row
        return low

    lower={'L':b.leg(1),'R':b.leg(-1)}
    hems=[]
    belt=[(1.001,0,0,.112,.083,.81),(1.027,0,0,.108,.082,.82),(1.035,0,0,.104,.079,.85)]
    b.loft(hip,black,belt,36)
    for y in (1.005,1.029):
        b.line(hip,brass,[(-.023,y,.084),(.015,y,.086),(.022,y,.084)],.0027)
    for s in [-1,1]:
        b.line(hip,brass,[(s*.022,1.002,.084),(s*.022,1.017,.086),(s*.022,1.031,.084)],.0026)
        for a in (.62,1.82,2.76):
            stroke(hip,belt,[(.998,a),(1.012,a),(1.028,a),(1.035,a)],s,color=chambray,r=.0063)
        for y,r,color in [(.93,.0035,pen),(.932,.0012,chambray)]:
            stroke(trouser_weights,seat,[(y,.23),(y,.45),(y-.002,.68),(y-.006,1.)],s,-1,color,r)
        b.oval(trouser_weights,black,on(seat,.91,.535,s,-1,.0015),(.005,.005,.004),n=12)
        stroke(trouser_weights,seat,[(.916,.47),(.962,.41),(.998,.4)],s,color=denim,r=.0011)
    stroke(trouser_weights,seat,[(y,.052) for y,*_ in seat],r=.00138)
    stroke(trouser_weights,seat,[(y,.01) for y,*_ in seat],back=-1,r=.00135)

    for s,side in [(1,'L'),(-1,'R')]:
        leg=trouser_weights
        arm=b.arm(s)
        hand='Hand'+side
        def foot(p):
            t=min(1,max(0,(p[2]-.118)/.039))
            return {'Foot'+side:1-t,'Toe'+side:t}

        def ankle(p):
            t=min(1,max(0,(p[1]-.076)/.052))
            return {'Foot'+side:1-t,'Shin'+side:t}

        def mirror(rows):
            return Garment((y,s*x,*other) for y,x,*other in rows)
        def points(seq):
            return [(x*s,y,z) for x,y,z in seq]

        # Sloping drop shoulder, lean upper arm, one return fold just
        # below the elbow. Keep the fullness on the underside of the arm.
        sleeve=mirror([(.876,.241,.026,.031,.037),(.897,.244,.019,.039,.043),
            (.911,.249,.018,.048,.047,.88),(.924,.25,.012,.05,.049,.89),
            (.941,.247,.007,.047,.049,.87),(.95,.246,.006,.044,.048),
            (.961,.245,.001,.05,.053),(.978,.245,-.006,.051,.055,.94),
            (.999,.244,-.009,.051,.057), (1.018,.244,-.014,.052,.062),
            (1.049,.239,-.027,.054,.062,.91),(1.066,.238,-.036,.055,.062,.9),
            (1.083,.234,-.036,.055,.064),(1.11,.229,-.03,.051,.062,.91),
            (1.153,.214,-.018,.05,.059),(1.22,.195,-.013,.051,.061,.9),
            (1.272,.182,-.01,.055,.065,.88),(1.301,.174,-.008,.051,.064,.89),
            (1.322,.158,-.007,.047,.06),(1.339,.145,-.008,.04,.053),
            (1.356,.128,-.009,.03,.042),(1.369,.105,-.009,.018,.028),
            (1.379,.081,-.009,.011,.017)])
        tailored(sleeve,arm,cotton,[
            (.62,.943,.64,.022,-.012,19),
            (1.54,.957,.64,.023,-.007,-4),
            (2.39,.93,.61,.035,.011,13),
            (.3,1.056,.71,.028,-.014,14),
            (1.39,1.068,.84,.028,.005,-17),
            (1.62,1.11,.6,.03,-.007,-16),
            (2.39,1.135,.54,.058,.008,-4),
            (.5,1.22,.26,.15,-.009,5.5),
            (2.64,1.212,.25,.135,-.009,-5)],36)
        # A burst of folds on the hidden side of the elbow and a
        # single flame-shaped fold flowing into the shoulder seam.
        for back in (-1,1):
            stroke(arm,sleeve,[(.909,.27),(.937,.04),(.958,-.23),(.979,.23)],s,back,r=.00179)
            stroke(arm,sleeve,[(1.076,.64),(1.163,.29),(1.241,.039),(1.291,.009)],s,back,r=.0018)
            stroke(arm,sleeve,[(1.164,-.47),(1.186,-.36),(1.215,-.16),(1.241,.004)],s,back,r=.00155)
            stroke(arm,sleeve,[(1.247,1.34),(1.268,.86),(1.28,.51),(1.287,.16),(1.276,-.19)],s,back,pen,r=.0015)
            stroke(arm,sleeve,[(.938,.55),(.945,.32),(.969,.42),(.982,.8)],s,back,r=.0017)
        # The dropped shoulder and the roll under the elbow.
        stroke(arm,sleeve,[(1.179,-.48),(1.227,-.49),(1.286,-.41),(1.317,-.18)],s,-1,r=.00155)
        stroke(arm,sleeve,[(1.074,.45),(1.104,.78),(1.111,1.12),(1.133,1.59)],s,-1,r=.0018)
        stroke(arm,sleeve,[(1.082,.48),(1.103,.89),(1.112,1.03)],s,-1,color=fold,r=[.0001,.0044,.0002])
        stroke(arm,sleeve,[(.917,.08),(.944,.52),(.956,.12),(.971,-.37)],s,r=.002)
        stroke(arm,sleeve,[(1.03,-.5),(1.044,-.12),(1.056,.39),(1.067,.83)],s,r=.0021)
        stroke(arm,sleeve,[(1.041,.08),(1.056,.47),(1.066,.78)],s,color=fold,r=[.0003,.007,.0003])
        stroke(arm,sleeve,[(1.113,1.3),(1.096,1.54),(1.079,1.51),(1.055,1.38),(1.039,.98)],s,r=.00165)
        stroke(arm,sleeve,[(1.047,1.28),(1.067,1.59),(1.069,1.94),(1.058,2.29)],s,r=.002)
        stroke(arm,sleeve,[(1.03,.43),(1.04,.81),(1.033,1.37),(1.017,2.02)],s,-1,r=.0019)

        # Wrap one open cuff around the wrist. The two lips share the
        # sleeve opening, then separate from a single button under the vent.
        def cuff(u,t,h=0):
            a=1.36+u*(2*pi-.31+.44*t)
            lap=ease(.81,1,u)**2
            vent=ease(.23,0,u)**2
            spread=(lap*.022+vent*.01)*t
            radius=.037+.003*t+spread+h
            x=.24+.004*t+radius*sin(a)
            y=.843+.065*t+t*(.02*lap-.005*vent)+.008*sin(a)-.009*cos(a)
            z=.039-.023*t+(.044+.004*t+spread*.4+h)*cos(a)
            return x*s,y,z
        panel=[]
        n=40
        for t,r in [(0,-.002),(0,0),(.24,.001),(.75,.001),(1,0),
                    (1,-.002),(.75,-.001),(.24,-.001)]:
            panel.extend(cuff(i/n,t,r) for i in range(n+1))
        side_count=len(panel)//(n+1)
        faces=[]
        for k in range(side_count):
            i,j=k*(n+1),((k+1)%side_count)*(n+1)
            faces.extend((i+p,i+p+1,j+p+1,j+p) for p in range(n))
        faces.extend([tuple(i*(n+1) for i in range(side_count)),
                      tuple(i*(n+1)+n for i in reversed(range(side_count)))])
        b.mesh(arm,'#f9a466',panel,faces if s>0 else [f[::-1] for f in faces])
        for t in [0,1]:
            b.line(arm,pen,[cuff(i/n,t,.0009) for i in range(n+1)],.00145)
        for u in [0,1]:
            b.line(arm,pen,[cuff(u,t,.0017) for t in [0,.23,.64,1]],.00162)
        b.oval(arm,black,cuff(.976,.71,.002),(.003,.006,.006),n=12)
        b.oval(arm,brass,cuff(.976,.71,.004),(.002,.0038,.0038),n=12)

        # Slim wrists with the fingers curled just into the palm.
        palm=mirror([(.73,.244,.054,.012,.023),(.739,.245,.054,.016,.032),
                     (.754,.244,.054,.019,.034),(.77,.242,.053,.02,.032),
                     (.792,.24,.049,.018,.028),(.81,.24,.046,.016,.024),
                     (.825,.24,.043,.016,.024),(.847,.241,.04,.019,.026),
                     (.88,.242,.032,.022,.029)])
        b.loft(arm,skin,palm,18)
        for i in range(4):
            x=.242+.003*sin(i*1.16)
            z=.079-i*.0165
            base=.747-.002*i
            y=[.673,.669,.676,.689][i]
            curl=.024+i*.002
            q=1-.065*max(i-1,0)
            b.line(hand,skin,points([(x,base,z),(x+.003,y+.049,z+.001),
                (x+.002,y+.034,z),(x-.009,y+.015,z+.001),
                (x-.022,y+.005,z+.002),(x-curl,y+.009,z+.003)]),
                [r*q for r in (.0095,.0088,.008,.0069,.0061,.0025)])
            if i in (0,2):
                b.line(hand,ochre,points([(x+.006,base,z+.006),(x+.009,y+.038,z+.006),
                                          (x-.004,y+.012,z+.006)]),.00086)
        # The base of the thumb rolls into the palm, then hooks toward
        # the fingers. Leave the knuckles visible beside the trouser seam.
        b.oval(hand,skin,(s*.235,.763,.071),(.014,.021,.015),n=14)
        b.line(hand,skin,points([(.237,.777,.067),(.229,.756,.08),
                (.218,.738,.089),(.207,.724,.092),(.204,.72,.087)]),
               [.014,.013,.0105,.008,.0035])
        b.line(hand,ochre,points([(.239,.754,.087),(.23,.741,.093),(.222,.737,.094)]),.00091)

        # Flat slash pockets on both sides.
        pocket=[(.997,.76),(.969,.85),(.933,.96),(.899,1.12),(.869,1.3),(.842,1.48)]
        stroke(leg,seat,pocket,s,color=denim,r=.002)
        stroke(leg,seat,[(y-.003,a-.035) for y,a in pocket],s,color='#cad5e8',r=.0024)

        # Pressed outer legs taper at the ankle. Pull the panel inward
        # above the knee, bunch the underside toward the inner seam.
        slacks=mirror([(.142,.114,.006,.049,.057,.88),(.161,.114,.003,.05,.059,.86),
            (.18,.114,-.001,.052,.061,.8),(.19,.113,-.003,.05,.06,.83),
            (.201,.112,-.004,.054,.065,.86),(.224,.112,-.004,.051,.061,.9),
            (.265,.112,-.009,.052,.066,.88),(.337,.111,-.007,.054,.068,.91),
            (.385,.109,-.004,.056,.068,.88),(.419,.109,.004,.057,.067,.94),
            (.433,.108,.011,.058,.068),(.451,.108,.016,.059,.067),
            (.468,.109,.017,.061,.069,.87),(.49,.108,.015,.062,.071,.87),
            (.515,.106,.013,.063,.073,.89),(.568,.1,.007,.066,.079,.9),
            (.642,.091,.001,.069,.083,.93),(.694,.086,-.002,.072,.088,.91),
            (.727,.082,-.003,.074,.09,.88)])
        slacks.creases=[
            (-1.16,.196,.7,.023,-.01,32),(.48,.195,.42,.018,-.007,-26),
            (.94,.235,.38,.067,.004,-5),(-2.35,.22,.55,.028,-.009,-25),
            (-.61,.423,.66,.028,-.006,-12),(.14,.494,.82,.035,.004,-16),
            (-1.65,.464,.64,.03,-.01,-20),(1.96,.439,.58,.035,-.008,-9),
            (-2.02,.464,.47,.032,.013,-14),(2.79,.47,.58,.024,.016,-14),
            (2.99,.486,.91,.034,-.013,-14),(-2.94,.531,.68,.068,.009,4),
            (-.63,.687,.33,.18,-.005,-1.5),(.12,.682,.25,.165,.004,.1),
            (1.8,.71,.41,.06,-.004,6.1)]
        hems.append(trouser_half(s,slacks))
        trouser_cuff=mirror([(.141,.114,.002,.051,.062,.8),
            (.145,.114,.002,.053,.063,.79),(.166,.114,-.001,.053,.065,.81),
            (.171,.113,-.001,.052,.062,.8)])
        def roll(p):
            x,y,z=p
            u=(x*s-.114)/.072
            return x,y-.009*u+.004*sin(4*u)+.058*z,z
        b.rings(leg,'#cad5e8',[roll(on(trouser_cuff,y,i*pi/15,lift=0))
                               for y,*_ in trouser_cuff for i in range(30)],30)
        for back in (-1,1):
            for y in (.14,.171):
                b.line(leg,pen,[roll(on(trouser_cuff,y,i*pi/10,back=back))
                    for i in range(-5,6)],.0017)
            stroke(leg,slacks,[(.171,.21),(.181,.03),(.193,-.215),(.204,-.32),(.234,-.08)],s,back,denim,.00186)
            stroke(leg,slacks,[(.19,.61),(.228,.78),(.255,.94)],s,back,denim,.00192)
            stroke(leg,seat,[(.855,.68),(.832,.49),(.815,.28)],s,back,denim,.00145)
        stroke(leg,slacks,[(.463,-.67),(.541,-.22),(.605,.19),(.664,.37),(.713,.46)],s,color=denim,r=.00187)
        stroke(leg,slacks,[(.43,-.78),(.465,-.49),(.483,-.51)],s,color=denim,r=.00192)
        stroke(leg,slacks,[(.567,1.01),(.596,.47),(.639,.17),(.671,.038)],s,-1,denim,.00134)
        stroke(leg,slacks,[(.431,.02),(.454,.4),(.482,.66),(.491,.47),(.508,.32)],s,-1,denim,.002)
        stroke(leg,slacks,[(.473,.81),(.481,.42),(.465,-.01),(.459,-.36)],s,-1,pen,.00169)
        stroke(leg,slacks,[(.462,-1.24),(.454,-.72),(.441,-.46),(.432,.29),(.412,.84)],s,-1,denim,.00221)
        stroke(leg,slacks,[(.723,1.91),(.681,1.76),(.62,1.44),(.571,1.25),(.518,1.09)],s,color=denim,r=.00143)

        # A folded sock and a small asymmetric welt above a stacked heel.
        sock=mirror([(.058,.114,.012,.034,.045),(.086,.114,.01,.034,.04),
             (.104,.114,.008,.038,.043),(.113,.114,.006,.033,.041),
             (.12,.114,.003,.042,.045),(.128,.114,.002,.041,.046),
             (.136,.114,.001,.036,.04),(.19,.114,.002,.04,.046)])
        b.loft(ankle,'#edeee8',sock,18)
        stroke(ankle,sock,[(.101,-.86),(.113,.017),(.111,.75),(.123,1.36)],s,color=denim,r=.0014)
        b.loft(foot,black,mirror([(.001,.114,-.034,.043,.047,.78),(.015,.114,-.034,.043,.047,.78)]))
        # Transverse edge loops across the ball of the foot let the
        # rubber, welt and ink flex together when pushing off.
        def sole(color,z0,z1,y0,y1,w):
            vertices=[]
            for z in [z0,z0+.005,z0+.017,(z0+.118)*.5,.118,.128,.14,.15,.157,.172,.183,z1-.01,z1]:
                # A shallow toe spring lifts the edge of the sole into the
                # rolled welt. Both layers finish on the same curved rim.
                bottom=y0+.0045*ease(.165,.209,z)**2
                width=w*max(.01,1-abs((z-(z1+z0)*.5)/((z1-z0)*.5))**3)**.34
                for k in range(16):
                    x=cos(pi*k/8)
                    y=sin(pi*k/8)
                    vertices.append((s*.114+width*copysign(abs(x)**.43,x),
                                     (bottom+y1)*.5+(y1-bottom)*.5*copysign(abs(y)**.43,y),z))
            b.rings(foot,color,vertices,16)
        sole('#eee6d8',-.084,.204,.007,.019,.052)
        sole(black,.066,.204,.002,.012,.05)
        shoe=mirror([(.017,.114,.058,.052,.142,.84),(.026,.114,.056,.053,.144,.84),
            (.035,.114,.052,.051,.141,.84),(.044,.114,.039,.048,.13,.86),
            (.052,.114,.017,.046,.11,.85),(.068,.114,.002,.046,.084),
            (.078,.114,-.008,.045,.069),(.089,.114,-.013,.043,.06),
            (.092,.114,-.013,.035,.052)])
        b.loft(foot,'#bd9559',shoe,48)
        for k in (-1,1):
            stroke(foot,shoe,[(.019,a) for a in (0,.32,.65,1,1.34,1.7,2,2.34,2.65,2.97,pi)],k,r=.00186)
            stroke(foot,shoe,[(.038,0),(.043,.42),(.049,.67),(.058,.94),(.074,.99),(.088,.95)],k,color=ochre,r=.00226)
            stroke(foot,shoe,[(.029,3),(.062,2.98),(.087,2.91)],k,color=ochre,r=.00165)
            stroke(foot,shoe,[(.052,.018),(.052,.28),(.053,.54),(.05,.94),
                              (.04,1.31),(.024,1.56)],k,color='#956333',r=.0065)
            stroke(foot,shoe,[(.084,.58),(.087,1.06),(.088,1.7),(.086,2.46),(.086,pi)],k,color=ochre,r=.002)
        b.oval(foot,'#855d37',(s*.114,.054,.129),(.015,.003,.006),(.45,0,0),12)

    polys.append(tuple(hems[0]+hems[1][-2:0:-1]))
    b.mesh(trouser_weights,chambray,cloth,polys)
