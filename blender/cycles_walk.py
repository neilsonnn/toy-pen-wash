"""Blender-only posing studies for checking deformations during modeling."""
from math import sin, cos, pi, sqrt, acos, atan2
import bpy
from mathutils import Quaternion, Euler, Vector

TAU = pi*2


def turn(pitch=0, yaw=0, lean=0):
    # Pose axes in Blender space, facing -Y.
    return Euler((pitch, -lean, yaw), 'XYZ').to_quaternion()


def steps(t, fast):
    # Ankle in the sagittal plane. During contact subtract the exact
    # distance travelled. In swing, curl the heel before reaching out.
    stride, contact = (2.16, .33) if fast else (1.44, .51)
    reach = stride*contact/2
    push = .63 if fast else .39
    if t < contact:
        q = t/contact
        z = reach-stride*t
        pitch = push*max(0,(q-.69)/.31)**2-.13*max(0,1-q/.18)**2
        return z, max(-.067*pitch,.152*sin(pitch)), pitch
    q = (t-contact)/(1-contact)
    swing = sin(pi*q)
    z = -reach*cos(pi*q)-(.155 if fast else .092)*sin(TAU*q)
    pitch = push*(1-q)-.13*q+(.59 if fast else .24)*sin(TAU*q)*swing
    lift = max(0,.152*sin(pitch),-.067*pitch) + (.193 if fast else .085)*swing**2*(1+.48*cos(pi*q))
    return z,lift,pitch


def leg(drop, t, fast):
    z, lift, pitch = steps(t,fast)
    dy = .785-drop-lift
    a,b = sqrt(.41**2+.019**2), sqrt(.375**2+.019**2)
    d = min(a+b-.0001,sqrt(dy**2+z**2))
    phi = atan2(z,dy)
    thigh = phi+acos((a*a+d*d-b*b)/(2*a*d))-atan2(.019,.41)
    shin = phi-acos((b*b+d*d-a*a)/(2*b*d))+atan2(.019,.375)
    return -thigh,-shin,pitch


def drawing(clip, t, woman):
    walk,fast = clip!='Idle',clip=='Run'
    phase = TAU*t
    swing = cos(phase)
    sway = sin(phase)
    if walk:
        drop = (.056+.044*cos(2*phase-1.88)) if fast else (.061+.031*cos(2*phase))
        shift = (.017 if fast else .031)*sway
        twist = -.116*swing
        tilt = -.055*sway
        breath = 0
    else:
        drop = -.002+.002*sway
        shift = (.023 if woman else -.018)+.004*sway
        twist = .067 if woman else -.036
        tilt = (.035 if woman else -.029)+.004*sway
        breath = .013*sway
    bend = (.19 if fast else .048) if walk else (-.106 if woman else -.063)
    result = {
        'Hips': turn(0,twist,tilt),
        'Spine': turn(bend*.45,0,-tilt*.25),
        'Chest': turn(bend+breath,-twist*.87,-tilt*.56),
        'Neck': turn(.46*bend,0,-tilt*.33),
        'Head': turn(.034 if woman else .082,(-twist*.31 if walk else .085*sway+(.13 if not woman else -.12)),.33*tilt)
    }
    for s,side in [(1,'L'),(-1,'R')]:
        if walk:
            thigh,shin,foot = leg(drop,(t+(.5 if s<0 else 0))%1,fast)
            arm = (.72 if fast else .36)*s*cos(phase-.22)+(.32 if fast else .015)
            lower = arm-(1.18 if fast else .19)-.095*s*sway
        else:
            thigh,shin,foot = -.02+s*.053,.021+s*.053,0
            arm = .06+.018*sway
            lower = arm-.18+.02*s*sway
        for name,rotation in [('Thigh',turn(thigh)),('Shin',turn(shin)),
                              ('Foot',turn(foot,s*.045)),('Toe',turn(min(.04,foot),s*.045)),
                              ('Arm',turn(arm,-twist,.038*s)),('Forearm',turn(lower,0,.043*s)),
                              ('Hand',turn(lower+.05,.07*s,.065*s))]:
            result[name+side] = rotation
    return Vector((shift,0,-drop)),result


def animate(rig,name):
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = 121
    rig.animation_data_create()
    rest = {b.name:b.matrix_local.to_quaternion() for b in rig.data.bones}
    for clip,length in [('Walk',22),('Run',16),('Idle',120)]:
        action = bpy.data.actions.new(clip)
        action.use_fake_user = True
        rig.animation_data.action = action
        for i in range(0,length+1,4 if clip=='Idle' else 1):
            shift,angles = drawing(clip,i/length,name=='woman')
            for b in rig.pose.bones:
                if b.name not in angles:
                    continue
                parent = angles[b.parent.name] if b.parent else Quaternion()
                basis = rest[b.name]
                b.rotation_quaternion = basis.inverted() @ parent.inverted() @ angles[b.name] @ basis
                b.keyframe_insert(data_path='rotation_quaternion',frame=i+1,group=b.name)
                if not b.parent:
                    b.location = basis.inverted() @ shift
                    b.keyframe_insert(data_path='location',frame=i+1,group=b.name)
