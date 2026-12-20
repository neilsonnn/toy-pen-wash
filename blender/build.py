"""Build an editable armature and a skinned glTF from either study sheet.
Blender 4.4: blender -b --factory-startup -P blender/build.py -- woman man
Author points in metres, Y up, looking down +Z. Convert once to Blender.
"""
import sys
from pathlib import Path
from collections import defaultdict
from importlib import import_module
from math import pi, sin, cos, copysign
import bpy
from mathutils import Vector, Euler

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.dont_write_bytecode = True


def xyz(p):
    return Vector((p[0], -p[2], p[1]))


def weights(stops):
    def sample(p):
        y = p[1]
        for (a, lower), (b, upper) in zip(stops, stops[1:]):
            if y <= a or (y < b and lower == upper):
                return {lower: 1}
            if y < b:
                f = (y-a)/(b-a)
                f = f*f*(3-2*f)
                return {lower: 1-f, upper: f}
        return {stops[-1][1]: 1}
    return sample


class Builder:
    torso = staticmethod(weights([(.91, "Hips"), (1.115, "Spine"), (1.275, "Chest")]))

    def __init__(self):
        self.chunks = defaultdict(lambda: ([], [], []))
        self.joints = []
        self.pivots = {}
        self.correctives = {}
        self.compression = {}

    def joint(self, name, parent, p, q):
        """Register an accessory joint with a pinned root and a free tip."""
        self.joints.append((name, parent, p, q))

    def arm(self, s):
        side = "L" if s > 0 else "R"
        return weights([(.79, "Hand"+side), (.85, "Forearm"+side),
                        (.994, "Forearm"+side), (1.124, "Arm"+side),
                        (1.322, "Arm"+side), (1.425, "Chest")])

    def leg(self, s):
        side = "L" if s > 0 else "R"
        return weights([(.391, "Shin"+side), (.53, "Thigh"+side),
                        (.789, "Thigh"+side), (.928, "Hips")])

    def mesh(self, bone, color, verts, faces):
        batch, polys, skin = self.chunks[color]
        offset = len(batch)
        for p in verts:
            batch.append(xyz(p))
            skin.append(bone(p) if callable(bone) else bone)
        polys.extend(tuple(i+offset for i in poly) for poly in faces)

    def rings(self, bone, color, verts, n):
        last = len(verts)-n
        faces = [(i+j,i+(j+1)%n,i+n+(j+1)%n,i+n+j)
                 for i in range(0,last,n) for j in range(n)]
        faces += [tuple(reversed(range(n))),tuple(range(last,last+n))]
        self.mesh(bone, color, verts, faces)

    def loft(self, bone, color, rows, n=24):
        verts = []
        for y, x, z, w, d, *shape in rows:
            exponent = shape[0] if shape else 1
            def power(a):
                return copysign(abs(a)**exponent,a)
            for j in range(n):
                a = 2*pi*j/n
                verts.append((x+w*power(sin(a)),y,z+d*power(cos(a))))
        self.rings(bone,color,verts,n)

    def oval(self, bone, color, center, radii, rot=(0,0,0), n=20):
        verts = []
        matrix = Euler(rot).to_matrix()
        steps = max(6,n//2)
        for i in range(steps+1):
            v = (pi-.01)*(i/steps-.5)
            for j in range(n):
                u = 2*pi*j/n
                p = Vector((radii[0]*cos(v)*sin(u),radii[1]*sin(v),radii[2]*cos(v)*cos(u)))
                verts.append(Vector(center)+matrix @ p)
        self.rings(bone,color,verts,n)

    def line(self,bone,color,points,r=.0015):
        path = list(map(Vector,points))
        verts = []
        n = 6
        normal = None
        steps = max(2,min(6,round(28/len(path))))
        for j in range((len(path)-1)*steps+1):
            i = min(j//steps,len(path)-2)
            a,u = j/steps-i, j/(steps*(len(path)-1))
            p,q = path[i:i+2]
            h = (q-path[max(0,i-1)])*.5
            k = (path[min(len(path)-1,i+2)]-p)*.5
            c = p + (q-p)*(a*a*(3-2*a)) + h*(a*(1-a)**2) - k*(a*a*(1-a))
            tangent = (q-p)*(6*a*(1-a)) + h*(1-a)*(1-3*a) + k*a*(3*a-2)
            if tangent.length < 1e-9:
                tangent = q-p
            if tangent.length < 1e-9:
                continue
            tangent.normalize()
            if normal is None or abs(normal.dot(tangent))>.999:
                normal = tangent.orthogonal()
            side = tangent.cross(normal).normalized()
            normal = side.cross(tangent)
            radius = (r[i]*(1-a)+r[i+1]*a) if isinstance(r,(list,tuple)) else r*(.095+.905*sin(pi*u)**.38)
            for m in range(n):
                v = m*2*pi/n
                verts.append(c+max(.000017,radius)*(normal*cos(v)+side*sin(v)))
        if verts:
            self.rings(bone,color,verts,n)

    def bind(self, rig):
        for color,(points,faces,skin) in self.chunks.items():
            geo = bpy.data.meshes.new(color)
            geo.from_pydata(points,[],faces)
            geo.validate()
            geo.update()
            geo.polygons.foreach_set("use_smooth",[True]*len(geo.polygons))
            mesh = bpy.data.objects.new(color,geo)
            bpy.context.collection.objects.link(mesh)
            mat = bpy.data.materials.new(color)
            def linear(value):
                a = int(value,16)/255
                return ((a+.055)/1.055)**2.4 if a>.04045 else a/12.92
            hexcode = color[-6:]
            mat.diffuse_color = (*(linear(hexcode[i:i+2]) for i in (0,2,4)),1)
            mat.roughness = .94
            geo.materials.append(mat)
            mesh.parent = rig
            mesh.modifiers.new("Skin","ARMATURE").object = rig
            groups = {}
            for i,w in enumerate(skin):
                for name,weight in ({w:1} if isinstance(w,str) else w).items():
                    if name not in groups:
                        assert name in rig.data.bones,name
                        groups[name] = mesh.vertex_groups.new(name=name)
                    groups[name].add([i],weight,'REPLACE')


def armature(name, body):
    data = bpy.data.armatures.new(name)
    rig = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    data.display_type = 'STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    def joint(name,parent,p,q):
        p,q = body.pivots.get(name,(p,q))
        b = data.edit_bones.new(name)
        b.head,b.tail = xyz(p),xyz(q)
        if parent:
            b.parent = data.edit_bones[parent]
    joint('Hips',None,(0,.88,0),(0,1.02,0))
    joint('Spine','Hips',(0,1.02,0),(0,1.2,0))
    joint('Chest','Spine',(0,1.2,0),(0,1.405,0))
    joint('Neck','Chest',(0,1.405,0),(0,1.465,0))
    joint('Head','Neck',(0,1.465,0),(0,1.69,0))
    for s,side in [(1,'L'),(-1,'R')]:
        joint('Thigh'+side,'Hips',(s*.101,.87,0),(s*.112,.46,.019))
        joint('Shin'+side,'Thigh'+side,(s*.112,.46,.019),(s*.114,.085,0))
        joint('Foot'+side,'Shin'+side,(s*.114,.085,0),(s*.114,.033,.14))
        joint('Toe'+side,'Foot'+side,(s*.114,.033,.14),(s*.114,.033,.188))
        joint('Arm'+side,'Chest',(s*.181,1.355,0),(s*.245,1.065,-.028))
        joint('Forearm'+side,'Arm'+side,(s*.245,1.065,-.028),(s*.24,.817,.045))
        joint('Hand'+side,'Forearm'+side,(s*.24,.817,.045),(s*.235,.666,.072))
    for spec in body.joints:
        joint(*spec)
    for helper, target in body.correctives.items():
        source = data.edit_bones[target]
        bone = data.edit_bones.new(helper)
        bone.parent = source.parent
        bone.head, bone.tail, bone.roll = source.head, source.tail, source.roll
    for name,(parent,_,_) in body.compression.items():
        source = data.edit_bones[parent]
        bone = data.edit_bones.new(name)
        bone.parent = source
        bone.head, bone.tail, bone.roll = source.head, source.tail, source.roll
    bpy.ops.object.mode_set(mode='OBJECT')
    # Each helper has precisely the source's rest transform. The same half
    # rotation is evaluated after IK in the real-time rig.
    for helper, target in body.correctives.items():
        c = rig.pose.bones[helper].constraints.new('COPY_ROTATION')
        c.target, c.subtarget = rig, target
        c.owner_space = c.target_space = 'LOCAL'
        c.influence = .5
    for name,(parent,knee,travel) in body.compression.items():
        # Squeeze the backs of the trousers only in deep flexion.
        bone = rig.pose.bones[name]
        direction = bone.bone.matrix_local.to_quaternion().inverted() @ xyz((0,0,travel))
        for axis, amount in enumerate(direction):
            if abs(amount) < 1e-6:
                continue
            driver = bone.driver_add('location',axis).driver
            angle = driver.variables.new()
            angle.name, angle.type = 'angle', 'ROTATION_DIFF'
            for ref, joint in zip(angle.targets,(knee,rig.pose.bones[knee].parent.name)):
                ref.id, ref.bone_target = rig, joint
            driver.expression = f'{amount}*smoothstep(1.76,2.41,angle)'
    return rig


def build(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    body = Builder()
    import_module(name).model(body)
    rig = armature(name.capitalize(), body)
    body.bind(rig)
    from cycles_walk import animate
    animate(rig,name)
    bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE/(name+'.blend')))
    folder = HERE.parent/'src'/'walkers'
    folder.mkdir(exist_ok=True)
    # Keep the posing studies in Blender. Only the bind pose and skinned
    # geometry travel to the player, where GASP owns all clip playback.
    bpy.ops.export_scene.gltf(filepath=str(folder/(name+'.glb')),export_format='GLB',
        export_animations=False,export_rest_position_armature=True,
        export_skins=True,export_yup=True,export_materials='EXPORT')


for actor in sys.argv[sys.argv.index('--')+1:]:
    build(actor)
