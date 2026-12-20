"""The sandal walker. Dimensions below are millimetres in the standing pose."""
from math import sin, cos, pi

TAU = 2*pi
gold = '#efb753'


def metres(p):
    return tuple(x*.001 for x in p)


def model(b):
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

    from sandals_head import model_head
    from sandals_linen import model_linen
    from sandals_bodice import model_bodice, wrist_weight
    from sandals_extremities import model_extremities

    model_head(b, rings, oval, line, hoop)
    model_linen(b, rings, oval, line)
    model_bodice(b, rings, line, panel_point)
    for s, side in ((1,'L'), (-1,'R')):
        shoulder, elbow = (s*128,1337,-5), (s*186,1065,-28)
        wrist, palm = (s*207,817,45), (s*202,666,72)
        for joint, a, z in [('Arm',shoulder,elbow), ('Forearm',elbow,wrist), ('Hand',wrist,palm)]:
            b.pivots[joint+side] = (metres(a),metres(z))
        for helper, target in [('Deltoid','Arm'), ('Elbow','Forearm'), ('Wrist','Hand'),
                               ('HipFold','Thigh'), ('Knee','Shin')]:
            b.correctives[helper+side] = target+side

        b.compression['Hamstring'+side] = ('Thigh'+side, 'Shin'+side, .036)
        b.compression['Calf'+side] = ('Shin'+side, 'Shin'+side, .024)
        edge = [(s*(207-17*sin(i*TAU/24)),817,45+23*cos(i*TAU/24)) for i in range(24)]
        model_extremities(b, oval, line, s, edge, wrist_weight(side))

    # The patterns share the same seam coordinates. Reuse their indices
    # too so the exported normals and the weights cannot split at a join.
    for color in ('#ffdfba','#fcfaf7'):
        vertices, faces, weights = b.chunks[color]
        lookup, indices, points, skin = {}, [], [], []
        for v, w in zip(vertices,weights):
            key = tuple(round(c,7) for c in v)
            if key not in lookup:
                lookup[key] = len(points)
                points.append(v)
                skin.append(w)
            indices.append(lookup[key])
        b.chunks[color] = points, [tuple(indices[i] for i in f) for f in faces], skin
