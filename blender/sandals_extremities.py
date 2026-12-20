"""Hands and open sandals. Positions are in millimetres, in the left-side frame."""
from math import cos, sin, pi, exp

TAU = 2*pi
SKIN, PAPER, LINING = '#ffdfba', '#fffdf6', '#fff9e7'
GOLD, CORAL = '#efb753', '#e96546'
SEPIA, INK = 'ink#613842', 'ink#201b2a'


def ease(a, b, x):
    t = min(1, max(0, (x-a)/(b-a)))
    return t*t*(3-2*t)


class Surface:
    """Ring strips with shared indices at webbing and the thumb saddle."""
    def __init__(self):
        self.points = []
        self.faces = []

    def loop(self, coords):
        first = len(self.points)
        self.points.extend(coords)
        return list(range(first, len(self.points)))

    def join(self, a, b, skip=0):
        assert len(a) == len(b)
        for i in range(skip, len(a)):
            j = (i+1) % len(a)
            self.faces.append((a[i], a[j], b[j], b[i]))

    def webs(self, ring, count, lift):
        # Each neighbouring pair shares four edges from palm to back.
        # Twelve edges emerge around every proximal phalanx.
        n = len(ring)
        assert n == count*4+8
        edges = []
        for i in range(4, 2*count+1, 2):
            a, b = self.points[ring[i]], self.points[ring[-i]]
            edges.append(self.loop(tuple(x+(y-x)*t+d*sin(t*pi) for x, y, d in zip(a, b, lift))
                                   for t in (.25,.5,.75)))
        yield ring[:5] + edges[0] + ring[-4:]
        for i in range(1, count-1):
            k = 2*i+2
            a, b, c = edges[i-1]
            yield [b,a] + ring[k:k+3] + edges[i] + ring[-k-2:-k+1] + [c]
        k = 2*count
        a, b, c = edges[-1]
        yield [b,a] + ring[k:-k+1] + [c]

    def digit(self, root, rows):
        for row in rows:
            part = self.loop(row)
            self.join(root, part)
            root = part
        # End the last ring in a fan at the pad, away from articulations.
        center, = self.loop([tuple(sum(c)/len(root) for c in zip(*(self.points[i] for i in root)))])
        for i in range(len(root)):
            self.faces.append((root[i-1],root[i],center))

    def emit(self, builder, s, joint, color=SKIN):
        builder.mesh(joint, color, [(s*x*.001,y*.001,z*.001) for x,y,z in self.points],
                     [face[::s] for face in self.faces])


def hand(b, s, hand_bone, wrist_ring, weights, trace):
    surface = Surface()
    cuff = surface.loop((s*x,y,z) for x,y,z in wrist_ring)

    # The palm broadens at the thenar eminence. Pull in the centre of the
    # palm and roll the little-finger side under, keeping the knuckles proud.
    rows = [cuff]
    for y, x, z, width, depth in [
            (809,207,47,16.5,23.6), (800,206,49,17,25.6),
            (788,205,51,18,30), (771,203,52,18.4,34.2),
            (753,201,53,16.6,36.8), (741,199,53,15,37)]:
        row = []
        for i in range(24):
            a = i*TAU/24
            u, v = sin(a), cos(a)
            roll = ease(803,741,y)
            palm = max(0,u)
            thenar = 6.4*exp(-((v-.57)/.41)**2-((y-777)/25)**2)*palm
            dx = -width*u - roll*(5*v*v+2*max(-v,0)) - thenar
            dx += roll*(3*palm**4 - 2*max(0,-u)**2*cos(12*a))
            row.append((x+dx,y+roll*6*max(0,-v),z+depth*v))
        # Leave the interior of the thumb opening empty, including vertices.
        if y==771:
            part = surface.loop(row[:1])+[None]*3+surface.loop(row[4:])
        else:
            part = surface.loop(row)
        surface.join(rows[-1],part,skip=4 if y in (771,753) else 0)
        rows.append(part)

    # Replace a 4 by 2 patch on the radial side with a continuous thumb.
    root = rows[3][:5]+[rows[4][4]]+rows[5][4::-1]+[rows[4][0]]
    thumb = []
    for x,y,z,w,d,pitch in [
            (181,768,87,11.2,15,.32), (175,763,91,10.3,13,.61),
            (170,756,93,9.4,10.5,.95), (166,748,95,9.8,10.3,1.14),
            (163,740,96,8.9,9.5,1.31), (161,734,96,8.8,9.2,1.41),
            (160,727,95,8.2,8.9,1.65), (160,722,94,6.4,6.3,1.78),
            (160,720,93,3.3,3.5,1.8)]:
        row = []
        for i in range(12):
            a = (i-2)*TAU/12
            along = d*cos(a)*sin(pitch)
            across = -w*sin(a)
            row.append((x+.8*across-.6*along, y+d*cos(a)*cos(pitch),
                        z+.6*across+.8*along))
        thumb.append(row)
    surface.digit(root,thumb)
    nail(b,s,hand_bone,[row[5:]+row[:5] for row in thumb])
    trace(hand_bone, SEPIA, [thumb[1][11],thumb[2][11],thumb[3][11]], [.12,.74,.1])

    # Scallop the web edge. The four unequal rays spring from this loop.
    boundary = [
        (194,724,89),(187,723,87),(183,721,83),(182,719,79),
        (184,719,70),(184,717,61),(185,720,51),(182,721,42),
        (179,726,33),(178,729,25),(178,731,21),(181,732,18),
        (187,733,17),(193,732,18),(196,731,21),(198,730,25),
        (201,726,33),(206,722,42),(208,720,51),(211,717,61),
        (209,719,70),(207,719,79),(205,721,83),(201,723,87)]
    row = surface.loop(boundary)
    bridge = surface.loop(tuple((x+y)*.5 for x,y in zip(surface.points[i],point))
                          for i,point in zip(rows[-1],boundary))
    surface.join(rows[-1],bridge)
    surface.join(bridge,row)
    # Per-digit length, spreading and curl. The section frame rotates with
    # each phalanx so the pads remain rounded even with curled fingertips.
    fingers = [
        (194,719,79,64,8.8,1.,.54), (197,718,60,73,9.1,-2.,.7),
        (194,722,42,66,8.4,-4.,.91), (188,730,25,55,7.4,-5.,1.04)]
    for root,(x,y,z,length,radius,spread,curl) in zip(surface.webs(row,4,(0,2.4,0)),fingers):
        loops = []
        for t,r in [(.085,1),(.23,.94),(.39,.91),(.45,.98),(.51,.94),(.60,.84),
                    (.72,.82),(.76,.86),(.82,.81),(.91,.76),(.957,.64),(.99,.39),(1,.18)]:
            # Integrate a smooth curl, easing out beyond the last joint.
            pitch = .125+curl*t
            cx = x+length*(cos(pitch)-cos(.125))/curl
            cy = y-length*(sin(pitch)-sin(.125))/curl
            cz = z+spread*t
            loop = []
            for i in range(12):
                a = i*TAU/12
                back = -sin(a)*radius*r
                loop.append((cx+back*cos(pitch), cy-back*sin(pitch), cz+radius*r*cos(a)))
            loops.append(loop)
        surface.digit(root,loops)
        trace(hand_bone, SEPIA, [loops[2][8],loops[3][9],loops[2][10]], [.05,.59,.05])
        nail(b,s,hand_bone,loops)

    def wrist(p):
        return weights(p) if p[1] > .798 else hand_bone

    surface.emit(b,s,wrist)
    trace(hand_bone,SEPIA,[(212,756,68),(212,745,65),(211,735,61)], [.1,.88,.1])
    trace(hand_bone,SEPIA,[(176,745,53),(183,755,59),(181,775,66)], [.1,.84,.12])


def nail(b,s,joint,loops):
    # The thin crescent of paper follows the dorsal surface. Its root and
    # tip taper back into the pad. Both fingers and toes have dorsal index 9.
    patch = Surface()
    last = None
    for loop, width in zip(loops[-5:-1],(.48,.91,.88,.57)):
        row = []
        for i,t in ((8,width),(9,0),(10,width)):
            row.append(tuple(v+(u-v)*t+.027*(v-r)
                             for u,v,r in zip(loop[i],loop[9],loop[3])))
        part = patch.loop(row)
        if last is not None:
            for i in range(2):
                patch.faces.append((last[i],last[i+1],part[i+1],part[i]))
        last = part
    patch.emit(b,s,joint,'#fff3df')


def watch(b,weights,oval,trace):
    # Satin gold strap, dial and stepped bezel. The dial plane faces out
    # and slightly forward as the hand hangs by the thigh.
    band = Surface()
    rows = []
    for h,w,d in [(-6,18,23),(-6.6,20,25),(-5,21,26),(5,21,26),(6.6,20,25),(6,18,23)]:
        row = band.loop((209+w*sin(a),842+h+6*cos(a),38+d*cos(a)-.25*h)
                        for a in (TAU*i/32 for i in range(32)))
        if rows:
            band.join(rows[-1],row)
        rows.append(row)
    band.join(rows[-1],rows[0])
    band.emit(b,1,weights,GOLD)
    trace(weights,SEPIA,[band.points[i] for i in rows[1]+rows[1][:1]],[.72]*33)
    def dial(u,v,h):
        return (226+.8*h-.6*u,845+v,53+.6*h+.8*u)

    case = Surface()
    last = None
    for radius,h in [(12,-3),(15.2,-1),(15.8,2),(15,5),(13.2,5.2),(12.5,4.1)]:
        row = case.loop(dial(radius*sin(a),radius*cos(a),h) for a in (TAU*i/32 for i in range(32)))
        if last is None:
            case.faces.append(tuple(reversed(row)))
        else:
            case.join(last,row)
        last = row
    case.emit(b,1,weights,GOLD)
    face = Surface()
    face.faces.append(tuple(face.loop(case.points[i] for i in last)))
    face.emit(b,1,weights,PAPER)
    trace(weights,SEPIA,[case.points[i] for i in last+last[:1]],[.65]*33)
    for angle in (0,pi*.5,pi,pi*1.5):
        trace(weights,GOLD,[dial(d*sin(angle),d*cos(angle),4.55) for d in (8.8,10.5,11.4)], [.36,1,.45])
    trace(weights,INK,[dial(x,y,4.8) for x,y in ((-4,3),(0,0),(4,8))], [.47,1.02,.32])
    for p,r in [(dial(0,0,5),(1.6,1.6,1.6)),(dial(16,0,1.6),(2,2.5,2))]:
        oval(weights,GOLD,p,r,n=8)


def foot(b,s,shoe,trace):
    # Rotate the section plane from the shin, behind the heel, around the
    # arch, and onto the forefoot. The two malleoli sit at different heights.
    skin = Surface()
    last = None
    for z, x, y, w, dy, dz in [
            (5,114,165,36,0,44), (2,114,139,32,0,40),
            (-2,114,118,29,0,37), (-4,114,105,28,0,36),
            (-5,114,94,28,1,37), (-6,114,84,29,3,40),
            (-6,114,76,30,7,44), (-5,114,67,31,12,49),
            (-2,114,57,32,18,53), (1,114,49,33,24,55),
            (7,114,43,33,26,55), (14,114,41,32,25,53),
            (27,114,39,32,23,47), (45,114,38,32,22,37),
            (64,114,37,35,21,27), (80,114,35,39,19,20),
            (96,114,34,43,18,12), (109,114,33,45,17,6),
            (120,114,32,46,16,2), (130,114,31,46,15,0),
            (140,114,30,46,14,0)]:
        points = []
        for i in range(28):
            a = i*TAU/28
            across, down = -cos(a),sin(a)
            ankle = 4.8*exp(-((y-82+5*across)/10)**2)*across**6
            arch = 12*exp(-((z-56)/35)**2)*max(0,-across)*max(0,down)
            # Flatten the bearing surface only, retaining the rounded instep.
            flat = ease(15,60,z)*max(0,down)*(1-down)*.83
            points.append((x+(w+ankle)*across,y-dy*(down+flat)+arch,z-dz*down))
        row = skin.loop(points)
        if last:
            skin.join(last,row)
        else:
            skin.faces.append(tuple(reversed(row)))
        last = row

    # The ball is broadest at the big toe. The little toe turns in before
    # the others, and has the shortest bearing pad.
    toes = [(81,12,29,12,158,199,2),(103,9.1,27,10.4,157,196,1),
            (122,8.5,26,9.5,155,189,-1),(139,7.5,25,8.5,152,180,-2),
            (154,6.2,24,7.6,151,171,-1.2)]
    outline = []
    for j, (x,w,y,h,z,end,drift) in enumerate(toes):
        if not j:
            outline.extend([(x-w,y,z),(x-.9*w,y-.6*h,z),(x-.65*w,17,z)])
        outline.append((x,16,z))
        if j!=4:
            next_x, next_w, _, _, next_z, *_ = toes[j+1]
            outline.append(((x+w+next_x-next_w)/2,18,(z+next_z)*.5))
        else:
            outline.extend([(x+.65*w,17,z),(x+.9*w,y-.6*h,z),(x+w,y,z)])
    for j, (x,w,y,h,z,end,drift) in reversed(list(enumerate(toes))):
        if j==4:
            outline.extend([(x+.9*w,y+.6*h,z),(x+.65*w,y+h,z)])
        outline.append((x,y+h+1,z))
        if j:
            prev_x, prev_w, py, ph, prev_z, *_ = toes[j-1]
            outline.append(((x-w+prev_x+prev_w)/2,(y+h+py+ph)/2-1,(z+prev_z)*.5))
        else:
            outline.extend([(x-.65*w,y+h,z),(x-.9*w,y+.6*h,z)])
    row = skin.loop(outline)
    middle = skin.loop(tuple(.5*(u+v) for u,v in zip(skin.points[i],p))
                       for i,p in zip(last,outline))
    skin.join(last,middle)
    skin.join(middle,row)
    for root,(x,w,y,h,z,end,drift) in zip(skin.webs(row,5,(0,0,-2)),toes):
        loops = []
        for t,r in [(.13,.96),(.26,.89),(.39,.9),(.48,.98),(.56,.95),
                    (.68,.93),(.79,.95),(.89,.84),(.964,.6),(.993,.31)]:
            loops.append([(x+drift*t-w*r*cos(i*TAU/12),
                           y-h*r*sin(i*TAU/12)+sin(t*pi)*.55,
                           z+t*(end-z)) for i in range(12)])
        skin.digit(root,loops)
        nail(b,s,shoe,loops)
        trace(shoe, SEPIA,[loops[2][8],loops[3][9],loops[2][10]],[.06,.64,.08])
    skin.emit(b,s,shoe)
    trace(shoe,SEPIA,[(144,98,4),(146,86,0),(149,77,-5),(146,72,-11)],
          [.1,.8,.82,.15])
    trace(shoe,SEPIA,[(84,91,4),(81,84,3),(82,80,-2)], [.1,.81,.14])


def sandal(b,s,shoe,trace):
    # A bevelled outsole and a pale leather footbed. Transverse edge loops
    # straddle the metatarsal pivot, with a slight rocker past the toe.
    profile = [(-66,114,4),(-64,114,17),(-59,114,27),(-50,114,35),
               (-35,114,38),(-14,115,38),(8,116,36),(33,117,35),
               (53,117,38),(77,116,44),(93,115,49),(111,114,52),
               (119,114,53),(128,114,53),(137,114,53),(146,114,53),
               (155,114,52),(164,114,51),(174,113,49),(184,111,46),
               (193,108,41),(201,104,34),(206,100,25),(209,98,16),(210,96,4)]
    def rocker(z):
        return 4*ease(177,211,z)+1.5*ease(-46,-67,z)

    for dye,margin,base,top in [(CORAL,0,0,11),(LINING,1.75,10.2,16.5)]:
        sole = Surface()
        last = None
        for z,x,w in profile:
            r = w-margin
            shape = [(-r+2,base),(r-2,base),(r-.6,base+.5),(r,base+1.9),
                     (r,top-1.9),(r-.6,top-.5),(r-2,top),(-r+2,top),
                     (-r+.6,top-.5),(-r,top-1.9),(-r,base+1.9),(-r+.6,base+.5)]
            row = sole.loop((x+dx,y+rocker(z),z) for dx,y in shape)
            if last is None:
                sole.faces.append(tuple(reversed(row)))
            else:
                sole.join(last,row)
            last = row
        sole.faces.append(tuple(last))
        sole.emit(b,s,shoe,dye)
    for side in (-1,1):
        trace(shoe,SEPIA,[(x+side*w,10+rocker(z),z) for z,x,w in profile],.94)

    # Interleave the two leather strips on the instep. Give the upper
    # strap just enough extra clearance to pass over its neighbour.
    for front in (-1,1):
        strip = Surface()
        last = None
        edges = []
        for j in range(25):
            a = (j/24-.5)*pi
            u,v = sin(a),cos(a)
            anchor = ease(.9,1,abs(u))
            top = 5.9*exp(-(u/.49)**4) if front==1 else 0
            def pt(t,lift):
                z = 106+front*27*u+t
                x = 114+u*(47.1+min(0,(z-112)*.22)+v+lift+3.2*u**6)
                y = 32-(z-114)*.082 + (22+lift+top)*v - 21*anchor
                return x,y,z
            row = strip.loop([pt(-6.8,2.5),pt(-5.6,3.6),pt(0,4.2),pt(5.6,3.6),
                              pt(6.8,2.5),pt(6.8,0),pt(5.5,-.7),pt(-5.5,-.7),pt(-6.8,0)])
            edges.append((pt(-5.8,3.7),pt(6.5,2.9)))
            if last is None:
                strip.faces.append(tuple(reversed(row)))
            else:
                strip.join(last,row)
            last = row
        strip.faces.append(tuple(last))
        strip.emit(b,s,shoe,'#f09f74')
        trace(shoe,LINING,[a for a,_ in edges],1.2)
        trace(shoe,SEPIA,[b for _,b in edges],.87)


def model_extremities(b,oval,line,s,wrist_ring,wrist_weights):
    side = 'L' if s>0 else 'R'
    def trace(joint,color,path,width):
        line(joint,color,[(s*x,y,z) for x,y,z in path],width)
    def shoe(p):
        # Skin and shoe share a bend field. Anchoring both on the same
        # toe roll keeps the leather from sliding through a raised foot.
        _,y,z = p
        shin = ease(.059,.112,y)*(1-ease(.026,.065,z))
        toe = ease(.114,.158,z)
        return {'Shin'+side:shin,'Foot'+side:1-shin-toe,'Toe'+side:toe}

    hand(b,s,'Hand'+side,wrist_ring,wrist_weights,trace)
    if s>0:
        watch(b,wrist_weights,oval,trace)
    foot(b,s,shoe,trace)
    sandal(b,s,shoe,trace)
