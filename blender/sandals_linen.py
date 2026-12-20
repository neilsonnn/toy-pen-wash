"""Sandals study. Drafted in millimetres, +Z in front, +X on her left."""
from math import cos, sin, exp, tau

LINEN = '#f3e7ce'
LIGHT = '#fff9e7'
SHADE = '#d7bc98'
INK = 'ink#433339'
SEAM = 'ink#605451'
LEATHER = '#e96546'
GOLD = '#efb753'


def ease(x):
    t = min(1., max(0., x))
    return t*t*(3-2*t)


def bell(x):
    return exp(-x*x)


def blend(a, b, t):
    return tuple(x+(y-x)*t for x, y in zip(a, b))


def section(profile, y):
    for p, q in zip(profile, profile[1:]):
        if y <= q[0]:
            return blend(p[1:], q[1:], (y-p[0])/(q[0]-p[0]))
    return profile[-1][1:]


def waist_tilt(a):
    # High at the small of the back, scooped over the hip bones.
    return 9*sin(a)-12*cos(a)+4*cos(2*a)-17


def model_linen(b, rings, oval, line):
    for s, side in ((1,'L'),(-1,'R')):
        b.joint('Cuff'+side,'Shin'+side,(s*.113,.15,0),(s*.113,.30,.009))

    def drape(p):
        x, y, z = p
        side = 'L' if x > 0 else 'R'
        thigh = 'Thigh'+side
        w = 0.
        if y < .78:
            # Short control loops over the kneecap, generous travel in
            # the hollow behind it, where the trouser has to compress.
            rear = ease((.08-z)/.16)
            reach = abs(y-.46)
            w = max(0., 1-(reach/.16)**2)*(1-rear) + max(0.,1-reach/.32)**2*rear
            leg = 'Shin'+side if y < .46 else thigh
            if y < .51:
                return {leg:1-w, 'Knee'+side:w}
        if y >= .91:
            return b.torso(p)
        # Drape the seat across the pelvis. Give the front pleat more
        # space to gather as the leg comes up. Pin the common inseam
        # to the centre so a long stride doesn't pull it to either side.
        front = ease((z+.08)/.185)
        release = .67-.026*front
        w *= ease((release-y)/.13)
        t = (y-release)/(.91-release)
        pin = ease((y-.48)/.282)*(1-ease(abs(x)/.084))**(1+3.5*z)
        t = t+(1-t)*pin
        # Feather the start of the rotation into the hanging panel. A
        # hard stop at the thigh makes a corner on the advancing leg.
        if t<.24:
            t = max(0,t+.24)**2/.96
        elif t>.66:
            # Settle into the pelvis with zero slope, so the stepping
            # thigh can't push a corner into the side of the hip.
            t += (1-t)*((t-.66)/.34)**2
        hip = {thigh:(1-t)**2, 'HipFold'+side:2*t*(1-t), 'Hips':t*t}
        if w>0:
            hip = {k:v*(1-w) for k,v in hip.items() if v>0}
            hip['Knee'+side] = w
        return hip

    def cloth(p):
        weights = {k:w for k,w in drape(p).items() if w>0}
        x,y,z = p
        if y >= .835:
            return weights
        # The two backs of the trouser leg compress against one another
        # only on a deep bend. Keep the front press and ankle independent.
        side = 'L' if x>0 else 'R'
        thigh = y > .46
        driver = ('Thigh' if thigh else 'Shin')+side
        if driver not in weights:
            return weights
        pinch = ease((-z-.01)/.09)*ease((abs(y-.46)-.05)/.096)
        if thigh:
            pinch *= ease((.835-y)/.121)*ease((abs(x)-.005)/.063)
        else:
            pinch *= ease((y-.125)/.095)
        if pinch>0:
            pressure = ('Hamstring' if thigh else 'Calf')+side
            if len(weights)==4:
                # At the very end of the knee gradient fold its last
                # sliver of influence back into the main thigh.
                weights[driver] += weights.pop('Knee'+side)
            weights[pressure] = weights[driver]*pinch
            weights[driver] *= 1-pinch
        # Yield on the inside of the roll as the two shins pass.
        if y < .39:
            gather = ease((.39-y)/.12)*ease((.192-abs(x))/.14)
            if gather>0:
                weights['Cuff'+side] = weights[driver]*gather
                weights[driver] *= 1-gather
        return weights

    # Front and back meet around a common 64-vertex waist. Below the
    # fork, 32 edges of that loop and a shared 16-edge gusset become
    # the 48 edges of each leg. No overlapped tubes or hidden end caps.
    vertices, faces = [], []

    def loop(points):
        first = len(vertices)
        vertices.extend((.001*x, .001*y, .001*z) for x, y, z in points)
        return list(range(first, len(vertices)))

    def stitch(lower, upper, s=1):
        for i in range(len(lower)):
            faces.append((lower[i-1], lower[i], upper[i], upper[i-1])[::s])

    # Front, side and back are drafted independently. The front hangs
    # from the pleats while the back falls straight into the thigh.
    # Height, half width, front and rear depth in millimetres.
    rise = [(816,158,109,127),(832,158,110,129),(848,158,110,131),
            (864,158,110,132),(882,158,110,132),(900,157.5,110,131),
            (917,156,109,128),(936,153,108,124),(955,149,106,118),
            (974,143,103,111),(994,136,99,102),(1012,127,93,94),
            (1028,117,86,86),(1039,110,80,81),(1047,105,77,77),
            (1058,100,72,71),(1070,95,69,67),(1079,93,67,65),
            (1083,92,66,64)]
    fork_y = rise[0][0]

    def hip(a, y, lift=0):
        w, front, back = section(rise,y)
        u, v = sin(a), cos(a)
        x = w*u
        if v>0:
            # Two knife pleats fan out from under the leather.
            fold = 0
            for start, slant, depth in [(.45,.19,8),(.70,.16,5)]:
                delta = abs(u)-start-slant*(1048-y)/225
                fold += depth*(bell((delta+.078)/.09)-bell(delta/.065))
            z = front*v + fold*ease(v/.45)*ease((1050-y)/34)*ease((y-842)/101)
        else:
            # A single shallow centre seam divides the two broad planes
            # of the seat. Its depth fades away before the waistband.
            fullness = ease((1045-y)/104)*ease((y-766)/100)
            z = back*v*(1+.14*u*u*fullness)
            z += 3*bell(u/.18)*fullness
            # Take up the extra width at the back with two tapered darts.
            dart = (abs(u)-.55)/.077
            z += 3*bell(dart)*ease((y-994)/42)*ease((1052-y)/15)
        return x+lift*u, y+waist_tilt(a)*ease((y-872)/175), z+lift*v

    rise_points = [[hip(tau*i/64, y) for i in range(64)] for y,*_ in rise]
    fork = prev = loop(rise_points[0])
    for row in rise_points[1:]:
        curr = loop(row)
        stitch(prev, curr)
        prev = curr

    rear, front = rise_points[0][32], rise_points[0][0]
    gusset = []
    for i in range(1,16):
        t = i/16
        gusset.append((0,fork_y-54*sin(t*tau/2)**.65,
                       rear[2]+(front[2]-rear[2])*(.5-.5*cos(t*tau/2))))
    inseam = loop(gusset)

    # Fold the hem back on itself. The first four rings turn the upper
    # lip, the next five run down the exposed cuff, the rest are its
    # underside and the return into the leg. Follow the grain of the
    # actual folded cloth, including in silhouette from below.
    hem = [(145,52,64),(149,54,66),(151,57,69),(150,59,71),
           (147,60,72),(141,60,72),(122,58,70),(115,57,69),
           (112,55,67),(112,51,63),(115,47,58),(121,46,57),
           (137,46,57),(147,47,58),(155,48,60)]

    # Long straight grain from the upper leg to the rolled hem.
    # Each station sets the inside and outside edges separately, then
    # the front and back profile. The only break is over the shoe.
    leg = [(155,65,161,61,59),(163,60,171,72,64),(173,55,180,82,72),
           (186,53,182,88,77),(200,52,180,90,79),(219,51,178,91,81),
           (242,50,177,91,83),(278,48,176,92,86),(317,46,175,94,88),
           (359,44,174,97,88),(396,42,173,102,86),(424,40,173,107,83),
           (445,39,173,110,81),(462,38,173,112,81),(479,37,173,113,82),
           (501,35,172,113,85),(529,34,171,113,89),(566,32,170,113,93),
           (608,30,168,113,97),(648,27,166,113,102),(684,23,164,112,108),
           (714,20,162,111,113),(736,17,161,110,117),(759,14,160,109,120),
           (782,11,159,109,123),(802,9,158,109,125)]

    for s in (-1, 1):
        def roll(a):
            return (11+4*s)*sin(a)+(6-5*s)*cos(a)+2*sin(3*a-.65*s)

        def turn(a, y, w, d, lift=0):
            r = 1.7*cos(3*a+s*.65)+lift
            return s*(113+(w+r)*sin(a)), y+roll(a), 1+(d+r)*cos(a)

        def trouser(a, y, lift=0):
            inner, outer, front, back = section(leg, y)
            u, v = sin(a), cos(a)
            width = (outer-inner)*.5
            x = inner+width*(1+u)
            z = (front if v>0 else back)*v
            # One long press on the front. All secondary folds die away
            # inside the panel, leaving the outside seam uninterrupted.
            press = u-.22*(y-438)/260-.045*s
            r = (6*bell(press/.20)-3*bell((press+.24)/.15))*max(0,v)
            knee = y-451+49*u+14*s
            r += (4*bell((knee+21)/23)-6*bell(knee/15))*v*v
            r *= ease((y-160)/75)*ease((760-y)/80)
            # A single diagonal fold pitches into the cuff.
            tuck = y-197+17*cos(a+.9*s)
            r += (6*bell((tuck+15)/14)-7*bell(tuck/12))*ease((y-155)/20)
            hang = roll(a)*bell((y-155)/66)
            return s*(x+(r+lift)*u), y+hang, z+(r+lift)*v

        angles = [(i-4)*tau/48 for i in range(48)]
        rim = [[turn(a,*row) for a in angles] for row in hem]
        prev = loop(rim[0])
        for row in rim[1:]:
            curr = loop(row)
            stitch(prev, curr, s)
            prev = curr
        opening = [fork[i*s] for i in range(33)] + inseam
        join = [rise_points[0][i*s] for i in range(33)] + gusset
        for y,*_ in leg[1:]:
            row = [trouser(a,y) for a in angles]
            if y > 714:
                # Follow the changing inseam height up to the saddle.
                # The shorter inside edges need the same number of loops.
                t = (y-714)/(fork_y-714)
                row = [(x+(px-x)*ease(t), h+(py-fork_y)*t, z+(pz-z)*ease(t))
                       for (x,h,z),(px,py,pz) in zip(row,join)]
            curr = loop(row)
            stitch(prev, curr, s)
            prev = curr
        stitch(prev, opening, s)

        # Draw the top and bottom of the actual turned edge, keeping
        # line placement and skin weights identical to the underlying hem.
        for j,radius in [(4,1.17),(8,1.05)]:
            line(cloth,SEAM,rim[j]+rim[j][:1],[radius]*49)
        for a in (1.4,3.2):
            line(cloth,SEAM,[turn(a+.08*t,*hem[k],1) for t,k in enumerate((7,6,5,4))],1.15)

        def crease(path, r=1.15, color=SEAM):
            line(cloth,color,[trouser(a,y,1.2) for a,y in path],r)
        # Broken pen lines describe the tension in the cloth.
        crease([(.25,708),(.17,655),(.05,583),(-.04,522)],1.05)
        crease([(1.28,711),(1.28,653),(1.34,540),(1.41,465)],.85)
        if s>0:
            crease([(.9,447),(.58,462),(.25,470),(.41,464)],[.1,1.1,.92,.06])
            crease([(2.69,701),(2.5,677),(2.33,655)],.92)
        else:
            crease([(.04,695),(.19,673),(.22,661),(.08,679)],1.1)
            crease([(2.2,711),(2.49,659),(2.83,622),(2.98,625)],1.03)
        crease([(.29,431),(.12,414),(-.12,379),(-.29,342)],1.04)
        crease([(2.76,460),(2.98,448),(3.29,424),(3.52,401)],1.1)
        crease([(.74,222),(.50,200),(.37,187),(.59,194)],1.07)
        crease([(1.32,155),(1.47,173),(1.39,196)],1.12)
        crease([(3.7,166),(3.45,176),(3.58,181),(3.96,184)],1.04)

        # Cut the side opening as a rolled edge with a narrow return
        # into shadow. The back pockets are welted rather than patched.
        def facing(a,y,lift=0):
            # The valleys of the pleats are narrower than a grid cell.
            # Sample the sewn surface so the ink follows the mesh.
            u = a*64/tau
            i = int(u)
            j = next(j for j,row in enumerate(rise[1:]) if row[0]>=y)
            def point(j):
                row = rise_points[j]
                return blend(row[i*s],row[(i+1)*s],u-i)
            x,h,z = blend(point(j),point(j+1),(y-rise[j][0])/(rise[j+1][0]-rise[j][0]))
            return x+s*lift*sin(a),h,z+lift*cos(a)
        pocket = [(1.03,1037,1),(1.02,1012,1.5),(1.03,994,2),(1.05,974,2.8),
                  (1.09,955,3.5),(1.16,936,4),(1.24,917,3),
                  (1.34,900,1.6),(1.44,889,.9),(1.52,878,.35)]
        lips = [[facing(a+da,y,h*f) for da,f in [(-.102,-.1),(-.064,.5),(-.027,.91),(0,1)]]
                for a,y,h in pocket]
        inside = [[facing(a+da,y,h*f) for da,f in [(0,1),(.018,.85),(.042,.44),(.068,-.12)]]
                  for a,y,h in pocket]
        for color,sheet in [(LIGHT,lips),(SHADE,inside)]:
            rings(cloth,color,[row[::-s] for row in sheet],False)
        line(cloth,INK,[r[-1] for r in lips],[.2,1,1.4,1.5,1.7,1.85,1.9,1.5,1.1,.18])
        line(cloth,SEAM,[r[1] for r in lips][1:-1],.95)
        def hip_ink(path, width=1.2, color=SEAM):
            line(cloth,color,[facing(a,y,1.25) for a,y in path],width)
        # Trace the actual columns of the two knife pleats. A short
        # return at the hem of each opening shows the depth of the tuck.
        hip_ink([(.49,1044),(.492,1029),(.49,1015),(.5,993),(.555,971),
                 (.575,953),(.59,932),(.615,917)], [.1,.65,1.15,1.32,1.42,1.08,.64,.06])
        hip_ink([(.782,1044),(.78,1029),(.8,1015),(.875,993),(.883,971)],1.25)
        hip_ink([(1.50,884),(1.56,871),(1.57,851),(1.60,818)],[.25,1.1,.87,.06])
        if s == 1:
            hip_ink([(3.14,825),(3.04,836),(2.97,854),(2.91,868)],[.12,1.2,.87,.06])
        else:
            hip_ink([(3.12,842),(2.98,835),(2.87,835),(2.74,841)],[.12,.98,.73,.08])
            hip_ink([(3.03,855),(2.94,852),(2.81,854)],[.08,.68,.06])
        # A slim welt pressed into each back panel, with a dark slit
        # under the rolled edge and a dart running up to the waist.
        hip_ink([(2.55,1049),(2.55,1038),(2.55,1023),(2.55,1003)],[.14,.94,.73,.05])
        welt = [(2.88,1003),(2.79,1002),(2.70,1001),(2.61,1000),(2.52,999),
                (2.43,998),(2.34,996),(2.25,994)]
        band = [[facing(a,y+dy,h) for a,y in welt] for dy,h in [(2,0),(0,1.7),(-5,2),(-6,.6)]]
        rings(cloth,LIGHT,[row[::s] for row in band],False)
        line(cloth,INK,band[2],[.65,1.26,1.24,1.18,1.14,1.19,1.25,.66])
        line(cloth,SEAM,band[1],[.12,.64,.6,.52,.44,.43,.62,.1])
        for i in (0,-1):
            line(cloth,SEAM,[row[i] for row in band],[.15,.94,.82,.1])

    b.mesh(cloth, LINEN, vertices, faces)
    line(cloth,SEAM,[hip(0,y,1.3) for y,*_ in rise[5:-3]],1.05)
    line(cloth,SEAM,[hip(tau/2,y,1) for y,*_ in rise[1:-3]],
         [.08,.32,.45,.35,.18,.12,.21,.42,.74,.88,.94,.96,1,1,.16])
    line(cloth,SEAM,[hip(a,y,1.2) for a,y in [(.19,1045),(.18,1008),(.13,973),(.09,961),(0,954)]],.94)
    belt(b.torso, rings, oval, line, hip)


def belt(torso, rings, oval, line, hip):
    # Cut the leather and its keepers from the same contoured pattern
    # as the trousers. The lower edge travels farther around the hip.
    strap = [(1050,.25),(1050,2),(1052,3.4),(1058,3.4),(1070,3.4),
             (1076,3.4),(1078,2),(1078,.25)]
    rows = [[hip(tau*i/64,*row) for i in range(65)] for row in strap]
    rings(torso,LEATHER,rows,False)
    for row in (rows[1], rows[-2]):
        line(torso,INK,row,1.12)
    for a in (0,.84,1.53,2.45,-2.45,-1.53,-.84):
        steps = [(1041,.3),(1044,1.5),(1051,4.5),(1060,5),(1075,4.5),(1080,3),(1083,.35)]
        tabs = [[hip(tau/2+a+t+.025*(y-1060)/21,y,h) for t in (-.072,-.044,.044,.072)]
                for y,h in steps]
        rings(torso,LIGHT,tabs,False)
        for i in (0,-1):
            line(torso,SEAM,[r[i] for r in tabs],.96)
    buckle = [hip(x/100,y,7) for x,y in [(-17,1055),(-12,1050),(12,1050),(17,1055),
              (17,1073),(12,1078),(-12,1078),(-17,1073),(-17,1055)]]
    line(torso,INK,[(x,y,z-.8) for x,y,z in buckle],[3.6]*len(buckle))
    line(torso,GOLD,buckle,[2.8]*len(buckle))
    line(torso,'ink#fff9e7',[hip(a,1078,9.5) for a in (-.13,-.09,.07)],1.13)
    line(torso,INK,[hip(a,1064,10) for a in (.18,.09,.02)],1.6)
    for a in (.31,.47,.63):
        oval(torso,INK,hip(a,1064,3.8),(2,2,2),n=8)
