"""Sandal walker's head. The profile, eyelids and ink share one surface in mm."""
from math import sin, cos, pi, exp


# Height, half breadth, plane at the ear, face depth, occiput.
# The two breaks below the mouth distinguish lower lip from pointed chin.
PROFILE = [
    (1474,  2, 74, 75,  73), (1475,  7, 71, 78,  66),
    (1479, 16, 60, 82,  51), (1488, 30, 42, 85,  26),
    (1496, 40, 29, 85,   7), (1502, 46, 21, 86, -12),
    (1508, 51, 15, 89, -31), (1512, 54, 11, 90, -41),
    (1516, 57,  8, 91, -50), (1520, 59,  6, 91, -57),
    (1528, 64,  4, 92, -68), (1534, 68,  3, 92, -76),
    (1539, 72,  2, 90, -81), (1542, 73,  1, 90, -83),
    (1549, 76,  0, 91, -87), (1556, 77,  0, 91, -91),
    (1563, 77, -1, 90, -94), (1571, 77, -2, 90, -98),
    (1579, 77, -3, 90,-101), (1588, 78, -3, 92,-103),
    (1596, 79, -4, 94,-104), (1606, 80, -6, 95,-106),
    (1625, 80, -8, 92,-104), (1645, 77,-10, 85,-101),
    (1664, 66,-11, 69, -94), (1684, 44,-12, 45, -67),
    (1693,  9,-13, -2, -24),
]

# The ridge rises out of the inner brow. Its tip turns under before the lip.
RIDGE = [(1528, 0, 6), (1534, 3, 8), (1539, 13, 9), (1542, 17, 8),
         (1549, 12, 7), (1556, 8, 6), (1563, 5, 6), (1571, 3, 7),
         (1579, 2, 9), (1588, 0, 11)]


def section(rows, y):
    for a, b in zip(rows, rows[1:]):
        if y <= b[0]:
            t = (y-a[0])/(b[0]-a[0])
            return tuple(v + t*(w-v) for v,w in zip(a[1:],b[1:]))
    return rows[-1][1:]


def falloff(x):
    return exp(-x*x)


def face(b, rings, oval, line, *, jaw=.965, cheek=.9, bridge=1.,
         opening=1., tilt=4., arch=.82, gaze=0.):
    head = 'Head'
    skin, white = '#ffdfba', '#fffdf6'
    lash, sepia, lip = 'ink#201b2a', 'ink#704649', 'ink#783e42'

    def width(y, w):
        return w * (1+(jaw-1)*falloff((y-1502)/27))

    def point(x, y, lift=0):
        w, side, front, _ = section(PROFILE, y)
        u = abs(x)
        q = min(1., u/width(y,w))
        curve = 2.48 - .46*falloff((y-1495)/20)
        depth = side + (front-side)*max(0,1-q**curve)**(1/curve)
        # Broad angular planes turn into the socket and temple. Taper the
        # relief before reaching the ear so both halves share a smooth join.
        plane = (1-q**6)
        depth += plane * (
            cheek * 5.2 * falloff((u-48)/22) * falloff((y-1548)/17)
            - 3.9 * falloff((u-35)/22) * falloff((y-1575)/14)
            + 2.5 * falloff((u-33)/27) * falloff((y-1591)/11)
            + 3.8 * falloff(u/15) * falloff((y-1516)/3)
            + 2.5 * falloff(u/13) * falloff((y-1508)/4)
            + 1.1 * falloff(u/16) * falloff((y-1486)/8)
        )
        if 1528 <= y <= 1588:
            z, r = section(RIDGE, y)
            depth += bridge*(z*falloff(u/r) + 2.7*falloff((u-10)/4)*falloff((y-1536)/4))
        return x, y, depth+lift

    skull = []
    # Half rings run from chin seam to back seam. Denser samples at the
    # centre crease retain the narrow, angular profile without a separate nose.
    angles = [0,.035,.07,.105,.145] + [i*pi/48 for i in range(3,25)]
    for y,w,side,_,rear in PROFILE:
        radius = width(y,w)
        front = [point(radius*sin(a),y) for a in angles]
        back = [(radius*cos(i*pi/20),y,side+(rear-side)*sin(i*pi/20)) for i in range(1,11)]
        half = front+back
        skull.append(half+[(-x,y,z) for x,y,z in half[-2:0:-1]])
    rings(head,skin,skull)

    def stroke(color, path, r, side=1, lift=1):
        line(head, color, [point(side*x,y,lift) for x,y in path], r)

    stroke(sepia, [(0,1551),(0,1543),(1,1539),(3,1536)], [.1,.77,.88,.07],lift=.5)
    # Broken warm contour along the mouth, a very small wash under it.
    bow=[(-15,1512.8,1513),(-9,1509,1514),(-4,1507,1514),
         (0,1507,1513),(5,1508,1514),(9,1509,1514),(14,1512.8,1513)]
    rings(head,'#efab89', [[point(x,y+(z-y)*t,.68) for x,y,z in bow]
                           for t in (0,.33,.67,1)],False)
    stroke(lip, [(-19,1513),(-13,1514),(-5,1514),(0,1513),(5,1514),(12,1514),(18,1513)],
           [.2,.95,1.12,1.25,1.15,.95,.15], lift=.95)
    stroke(sepia, [(-7,1504),(-1,1503),(6,1504)], [.15,.52,.08],lift=.3)
    stroke('ink#fff9ec',[(-6,1509),(-2,1509),(1,1509)], [.08,.84,.07],lift=.8)

    # Sliding the two lids together collapses the entire eye painting onto
    # one bowed arc. The separate lash slides down without losing its width.
    for name,y,z in [('LidUpper',1.58,.088),('LidLower',1.56,.088),('Lash',1.58,.093)]:
        b.joint(name,head,(0,y,z),(0,y+.01,z))

    def closed(x):
        t = min(1,max(0,(x-15)/42))
        return 1566 + tilt*t - 12*t*(1-t)

    def fold(p):
        w = min(1,max(0,(1000*p[1]-closed(abs(p[0])*1000)+8)/30))
        return {'LidUpper':w,'LidLower':1-w}

    for s in (-1,1):
        stroke(sepia,[(7,1535),(10,1536),(13,1535)], [.12,.62,.12],s,.5)
        # An almond cut on a bowed surface. Crop every iris layer with
        # the same upper lid, including its little rise at the outer corner.
        def lids(x):
            t = (x-15)/42
            slope = 1566 + tilt*t
            top = opening*11.9*max(0,1-(2*t-1)**2)**.76
            bottom = opening*7.1*max(0,1-(2*t-1)**2)**.87
            return slope-bottom, slope+top

        def eye(x,y,lift):
            dome = 3*falloff((x-35)/16)*falloff((y-1570)/16)
            return point(s*x,y,lift+dome)

        def sweep(p):
            x = abs(p[0])*1000
            w = min(1,max(0,(lids(x)[1]-closed(x))/20))
            return {head:1-w,'Lash':w}

        columns = [15.02+41.96*i/16 for i in range(17)]
        whites=[]
        for j in range(6):
            row=[]
            for x in columns:
                lo,hi=lids(x)
                row.append(eye(x,lo+(hi-lo)*j/5,1.3))
            whites.append(row[::s])
        rings(fold,white,whites,False)
        # A narrow apricot wash catches the light in the fold above each lash.
        folds = [(18,1573),(23,1581),(30,1584),(38,1586),(44,1585),(51,1581),(55,1576)]
        rings(head,'#f8c8a9',[[eye(x,(1-t)*lids(x)[1]+t*y,.7) for x,y in folds[::s]]
                              for t in (0,.5,1)],False)

        cx = 33.5 + s*gaze
        def iris(color, cy, rx, ry, lift):
            columns=[]
            for i in range(17):
                a = (pi-.02)*(i/16-.5)
                x = cx + rx*sin(a)
                lo,hi = lids(x)
                columns.append((x,max(lo,cy-ry*cos(a)),min(hi,cy+ry*cos(a))))
            rows=[[eye(x,lo+(hi-lo)*j/6,lift) for x,lo,hi in columns][::s] for j in range(7)]
            rings(fold,color,rows,False)

        iris(lash,1572,8.2,10.8,1.95)
        iris('#495476',1569,6.9,6.8,2.36)
        iris('ink#211d28',1573,4.7,8.4,2.85)
        oval(fold,'ink#fffdf6',eye(cx-3*s,1575,3.45),(1.9,2.1,.9),n=10)
        oval(fold,'ink#fff4d2',eye(cx+2.5*s,1564.7,2.8),(1.1,.75,.5),n=8)
        path = [eye(x,lids(x)[1],3.1) for x in columns]+[point(s*63,1576+tilt,1)]
        line(sweep, lash, path,[.2,.65,1.1,1.35,1.45,1.55,1.65,1.8,2,2.2,2.35,2.5,2.65,2.7,2.6,2.5,2.1,.1])
        line(sweep, lash, [eye(48,lids(48)[1],3),eye(54,1573+tilt,3),eye(59,1578+tilt,2)],
             [2.2,1.7,.08])
        line(fold, sepia, [eye(x,lids(x)[0],1.9) for x in (40,46,51,55,57)],
             [.1,.55,.85,1.1,.2])
        stroke(sepia,[(18,1580),(27,1586),(42,1588),(51,1585)], [.12,.82,.9,.1],s)
        stroke(lash,[(15,1596),(24,1599),(35,1599+4*arch),(45,1599+6*arch),(58,1600),(61,1598)],
               [.65,2.05,2.2,1.9,.8,.1],s,1.25)
        for x in (48,54,60):
            stroke('#efab89',[(x-2,1544),(x,1547),(x+2,1550)],[.1,.86,.1],s,.48)
