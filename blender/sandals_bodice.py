"""The sleeveless top, shoulder girdle and arm patterns, in millimetres."""
from math import sin, cos, pi, exp, tau
from sandals_linen import waist_tilt

skin, knit = '#ffdfba', '#fcfaf7'
sepia, stitch, rim = 'ink#8d5350', 'ink#534854', '#fffdf6'


def ease(t):
    t = max(0,min(1,t))
    return t*t*(3-2*t)


def mix(a,b,t):
    return a+(b-a)*t


def bend(a,helper,b,t):
    # Smooth the handoff between bones while retaining volume on the
    # outside of the elbow. Each vertex has at most three influences.
    t = max(0,min(1,t))
    return {a:(1-t)**2, helper:2*t*(1-t), b:t*t}


def wrist_weight(side):
    return lambda p: bend('Forearm'+side,'Wrist'+side,'Hand'+side,ease((.841-p[1])/.043))


def model_bodice(b,rings,line,panel_point):
    def tube(weights,color,rows,s=1):
        rings(weights,color,[r[::s]+[r[::s][0]] for r in rows],False)

    def throat(p):
        y = p[1]
        if y < 1.445:
            a = ease((y-1.391)/.052)*(1-ease((abs(p[0])-.043)/.03))
            return {'Chest':1-a,'Neck':a}
        a = ease((y-1.449)/.062)
        return {'Neck':1-a,'Head':a}

    # The neck has a continuous opening in the shoulder surface. The
    # clavicles lead out from the suprasternal notch into each deltoid.
    neck = []
    for y,w,d,z,slope in [(1406,43,47,-8,16),(1413,39,43,-8,12),
                           (1423,35,39,-7,8),(1436,31,36,-6,3),
                           (1451,30,35,-5,1),(1464,31,37,-4,0),
                           (1479,34,40,-3,0),(1495,38,46,-5,0),(1512,41,50,-6,0)]:
        neck.append([(w*sin(a),y-slope*cos(a),z+d*cos(a))
                     for a in [i*tau/20 for i in range(20)]])
    tube(throat,skin,neck)
    for s, side in ((1,'L'),(-1,'R')):
        attachment = []
        for face in (1,-1):
            panel = []
            for j in range(13):
                t = j/12
                row = []
                for i in range(13):
                    u = i/12
                    a = u*pi/2
                    if i <= 5:
                        x,y,z = neck[0][(i if face>0 else 10-i)]
                    else:
                        x = 43+(i-5)*7.5
                        y = 1406-28*((i-5)/7)**.86
                        z = -8
                    # Roll the last column right around the arm socket.
                    high = u**4
                    h = mix(sin(t*pi/2),.5-.5*cos(t*pi),high)
                    x = mix(93*sin(a),x,ease(t))
                    y = mix(1226+26*u*u,y,h)
                    z = mix(-8+face*(107 if face>0 else 68)*cos(a),z,1-cos(t*pi/2))
                    z += face*(44 if face>0 else 41)*sin(t*pi)*high
                    if face>0 and j<12:
                        z += 3.6*exp(-((y-1366-12*u)/6)**2)*sin(pi*u)
                    row.append((s*x,y,z))
                panel.append(row)
            rings(throat,skin,[row[::s*face] for row in panel],False)
            attachment.append([row[-1] for row in panel])
            if face>0:
                line(throat,sepia,[panel[j][i] for i,j in [(1,7),(2,7),(3,7),(4,7),(5,7)]],
                     [.12,.86,1.05,.7,.08])

        front,back=attachment
        socket = front[6::-1]+back[1:]+front[11:6:-1]
        arm=[socket]
        # Twenty-four longitudinal strips turn out of the armhole and
        # around the deltoid, then continue all the way to the hand.
        for x,y,z,rx,ry,rz in [
                (104,1314,-8,4,60,44),(112,1313,-7,8,58,43),
                (120,1311,-6,12,57,42),(127,1307,-5,16,55,40),
                (133,1301,-4,20,50,38),(137,1294,-4,23,44,36),
                (140,1286,-4,25,36,35),(142,1275,-5,26,26,34),
                (144,1260,-6,26,17,33),(147,1242,-8,26,11,32),
                (151,1219,-11,25,7,31),(156,1195,-15,25,6,31),
                (162,1170,-18,25,5,31),(169,1144,-21,24,5,29),
                (175,1120,-23,22,4,27),(180,1098,-25,21,4,26),
                (183,1083,-27,21,3,25),(185,1073,-28,21,2,24),
                (186,1065,-29,21,1,24),(187,1056,-27,21,0,24),
                (188,1047,-25,21,0,25),(190,1034,-20,22,0,26),
                (193,1018,-16,23,0,28),(196,1000,-10,24,0,29),
                (199,982,-5,24,0,29),(202,960,3,23,0,28),
                (204,931,13,21,0,27),(205,902,23,19,0,25),
                (206,874,31,17,0,23),(207,851,37,16,0,22),
                (207,833,41,16,0,23),(207,817,45,17,0,23)]:
            ring=[]
            for i in range(24):
                a = tau*i/24
                # A broader olecranon at the back, softer elbow pit at
                # the front. Roll the inner elbow crease along the bend.
                crease = exp(-((y-1065)/15)**2)
                pit = max(0,cos(a))**3
                ring.append((s*(x-rx*sin(a)), y-ry*sin(a)+crease*(3*sin(a)-4*pit),
                             z+rz*cos(a)-crease*(3*pit+5*max(0,-cos(a))**4)))
            arm.append(ring)

        def arm_weights(p):
            x,y,z = p
            if y>1.16:
                top = ease((abs(x)-.096)/.092)
                under = ease((1.276-y)/.116)
                t = 1-(1-top)*(1-under)
                return bend('Chest','Deltoid'+side,'Arm'+side,t)
            if y<.88:
                return wrist_weight(side)(p)
            # More support loops on the compressed inside of the joint.
            spread = .12+.048*ease((-z+.003)/.059)
            return bend('Arm'+side,'Elbow'+side,'Forearm'+side,ease(.5+(1.065-y)/spread))

        tube(arm_weights,skin,arm,s)
        line(arm_weights,sepia,[(s*x,y,z) for x,y,z in [(174,1068,-7),(183,1064,-5),
                                                        (190,1063,-5),(197,1061,-8)]],
             [.08,.84,.65,.1])
        line(arm_weights,sepia,[(s*x,y,z) for x,y,z in [(181,1079,-51),(186,1067,-57),
                                                        (192,1059,-51)]],[.1,.88,.1])

    tank(rings,line,panel_point,tube,b.torso)


def tank(rings,line,panel_point,tube,cloth):

    def cut(y, width, front, back):
        # Carry the fabric from the chest to the waistband in a long arc.
        # Short oblique folds gather at the tuck, tapering into the side.
        row=[]
        for i in range(64):
            a=tau*i/64
            u,k=sin(a),cos(a)
            tuck=1-ease((y-1092)/70)
            hem=exp(-((y-1095)/22)**2)
            v=y+tuck*waist_tilt(a)+hem*(5*sin(3*a-.62)-3*u)
            # A single high tuck and two soft diagonals at the belt.
            fold=hem*(4*sin(3*a+.4)-3*cos(5*a-.64))
            for h, slope, center, face, amplitude in [
                    (1103,34,-.23,1,6),(1135,-39,.74,1,5),(1106,28,.24,-1,5)]:
                d=y-h-slope*u
                arch=exp(-((d-6)/12)**2)-.7*exp(-((d+5)/8)**2)
                fold+=amplitude*max(0,face*k)*exp(-((u-center)/.55)**2)*arch
            # Keep the centre of the knit off the body. Let the two sides
            # roll toward the armholes without a crease across the front.
            roll=exp(-((y-1234)/58)**2)*max(0,k)
            depth=front if k>0 else back
            row.append(((width+fold)*u,v,(depth+fold)*k+roll*8*sin(2*a)**2))
        return row

    rows=[cut(*r) for r in [
        (1062,84,59,56),(1074,89,62,60),(1080,97,69,68),
        (1085,105,78,75),(1089,108,83,79),(1093,108,85,80),
        (1097,105,87,79),(1101,100,87,77),(1105,96,86,75),
        (1109,93,85,73),(1113,91,85,72),(1117,90,85,71),
        (1121,89,86,69),(1125,88,87,68),(1130,87,88,68),
        (1136,87,90,68),(1143,88,92,69),(1152,89,95,70),
        (1163,92,100,73),(1175,96,106,76),(1188,100,112,79),
        (1200,103,118,81),(1212,105,121,82),(1224,106,122.5,82.8)]]
    tube(cloth,knit,rows)

    def crease(path,width,color=stitch):
        line(cloth,color,[panel_point(rows,i,j,.85) for i,j in path],width)
    crease([(-10,3.8),(-7,4.2),(-4,5.5),(-1,6.9),(2,9.2)],
           [.05,.65,1,.85,.06])
    crease([(5,12.2),(7.5,10),(10,8.6),(11,8.9)],[.08,.96,.78,.07])
    crease([(-12,15.1),(-10,13),(-8,10.6)],[.08,.84,.08])
    crease([(7,18.1),(9.5,18.8),(11.5,19.6),(13.5,20.7)],[.04,.6,.54,.05])
    crease([(24,4.6),(27,6.4),(31,7.8),(34,9.3)],[.1,.81,.93,.06])
    crease([(39,5),(42,6.8),(43,9.6)],[.06,.96,.07])
    crease([(-6,7.2),(-2,9.1),(1,11.3)],[.08,2.8,.06],rim)

    # The shoulder seam sits just above the sloping clavicle. Both yokes
    # share it, as well as the low point of the arm opening.
    opening = [(0,1324,94),(10,1325,94),(20,1328,92),(30,1333,89),
        (39,1339,85),(46,1347,79),(51,1356,72),(54,1365,65),
        (61,1362,62),(68,1359,60),(75,1354,58),(82,1347,56),
        (88,1337,54),(93,1298,53),(100,1266,46),(105,1253,24),(107,1244,-4)]
    back = [(0,1355,-78),(10,1355,-78),(20,1357,-77),(29,1359,-75),
        (37,1362,-73),(44,1366,-70),(50,1369,-68),(55,1373,-66),
        (62,1369,-65),(69,1365,-64),(76,1359,-63),(82,1352,-62),
        (88,1342,-61),(94,1300,-62),(101,1269,-55),(105,1254,-32),(107,1244,-4)]
    for s in (-1,1):
        for face in (1,-1):
            first = [rows[-1][(i*s if face>0 else 32-i*s)%64] for i in range(17)]
            last = [(s*x,y,z) for x,y,z in (opening if face>0 else back)]
            panel = []
            for j in range(11):
                t = j/10
                row = []
                for i,((x,y,z),(X,Y,Z)) in enumerate(zip(first,last)):
                    # Match the changing slope at the last unbroken row.
                    c=cos(pi*i/32)
                    tangent=(Y-y)*(.08 if face>0 else -.06)*c
                    lift=t*(1-t)*(tangent-(Z-z))*(1-ease((i-8)/6))
                    row.append((mix(x,X,t)+s*(2.7*sin(i*pi/16)+6*ease((i-9)/5))*t*(1-t),
                                mix(y,Y,t),mix(z,Z,t)+lift))
                panel.append(row[::s*face])
            rings(cloth,knit,panel,False)
            strip = [last[7:13]]
            for j in range(1,9):
                angle = .5*pi*j/8
                row = []
                for i,(x,y,z) in enumerate(strip[0]):
                    u = i/5
                    row.append((mix(x,s*(55+35*u),sin(angle)),
                                mix(y,1402-20*u,sin(angle)),
                                mix(-8,z,cos(angle))))
                strip.append(row)
            rings(cloth,knit,[r[::s*face] for r in strip],False)
            for path in [last[:7]+[r[0] for r in strip],
                         last[16:12:-1]+[r[-1] for r in strip]]:
                line(cloth,stitch,path,[.81]*len(path))
                line(cloth,knit,[(x,y-1.6,z+face*.4) for x,y,z in path],[1.28]*len(path))
            if face==1:
                line(cloth,rim,last[2:8],[.11,.7,1.9,2.2,1.5,.05])
