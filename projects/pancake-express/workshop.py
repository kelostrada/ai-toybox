"""Make miniature parts in Blender. Camera looks down a 3:4 slope.
One model unit equals 100 table units. Renders are cropped by pack.py."""
import bpy, math, sys, os, random, json
from math import sin, cos, pi, tau
from mathutils import Vector, Matrix, Euler
from contextlib import contextmanager
os.chdir(os.path.dirname(os.path.abspath(__file__)))
os.makedirs("build",exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
B=bpy
B.ops.wm.read_factory_settings(use_empty=True)
S=B.context.scene
S.render.engine="CYCLES"
S.cycles.samples=16
S.cycles.use_denoising=True
S.cycles.max_bounces=4
S.cycles.diffuse_bounces=2
S.cycles.glossy_bounces=2
S.cycles.sample_clamp_indirect=3
S.render.film_transparent=True
S.render.image_settings.file_format='PNG'
S.render.image_settings.color_mode='RGBA'
S.render.resolution_percentage=100
S.view_settings.view_transform="AgX"
S.view_settings.look="AgX - Medium High Contrast"
S.view_settings.exposure=-.25
S.render.filter_size=1.1
S.world=B.data.worlds.new("Bakery")
S.world.color=(.68,.64,.65)
if os.environ.get('METAL'):
    prefs=B.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='METAL'
    prefs.get_devices()
    for dev in prefs.devices: dev.use=dev.type=='METAL'
    S.cycles.device='GPU'

def light(name,position,color,power,size):
    source=B.data.lights.new(name,'AREA')
    source.shape='DISK'
    source.size=size
    source.color=color
    source.energy=power
    obj=B.data.objects.new(name,source)
    S.collection.objects.link(obj)
    obj.location=position
    obj.rotation_euler=(-Vector(position)+Vector((0,0,.4))).to_track_quat('-Z','Y').to_euler()
light('sunshine',(-3,1.3,5),(1,.81,.56),440,2.4)
light('skylight',(-2.8,-3.3,3.8),(1,.94,.87),180,3)
light('window',(2.5,2.2,3.5),(.86,.95,1),305,2.4)
light('bounce',(1,-2,-1),(1,.56,.27),22,3)
C=B.data.cameras.new("Camera")
C.type="ORTHO"
Cam=B.data.objects.new("Camera",C)
S.collection.objects.link(Cam)
S.camera=Cam
Cam.rotation_euler[0]=math.atan2(.8,.6)
def rgb(h):
    if type(h)!=str:return h
    return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in [0,2,4])+(1,)
def material(base,rough=.39,metal=0,grain=.115,spots=0,glow=0):
    m=B.data.materials.new(str(base))
    m.use_nodes=True
    nodes=m.node_tree.nodes
    link=m.node_tree.links.new
    def input(n,s,value):
        if type(value)==B.types.NodeSocketColor or isinstance(value,B.types.NodeSocket):
            link(value,n.inputs[s])
        else: n.inputs[s].default_value=value
    def op(name,**kwargs):
        node=nodes.new("ShaderNode"+name)
        for k,v in kwargs.items():input(node,k,v)
        return node
    color=rgb(base)
    bs=nodes.get("Principled BSDF")
    input(bs,"Roughness",rough)
    input(bs,"Metallic",metal)
    if glow:
        input(bs,'Emission Color',color)
        input(bs,'Emission Strength',glow)
    if grain:
        coord=op("TexCoord").outputs['Object']
        vec=op("VectorMath")
        vec.operation='MULTIPLY'
        input(vec,0,coord); input(vec,1,(1,1,1) if spots else (1,5,7))
        noise=op("TexNoise",Vector=vec.outputs[0],Scale=spots or 4.5,Detail=3,Distortion=.2).outputs[0]
        def shade(f):return tuple(c*f for c in color[:3])+(1,)
        ramp=op("ValToRGB",Fac=noise).color_ramp
        ramp.elements[0].position=.25
        ramp.elements[0].color=shade(1-2*grain)
        ramp.elements[1].position=.74
        ramp.elements[1].color=shade(1+grain)
        input(bs,"Base Color",nodes[-1].outputs[0])
        bump=op('Bump',Height=noise,Strength=min(.38,grain*1.35),Distance=.028 if spots else .012)
        input(bs,"Normal",bump.outputs[0])
    else:input(bs,"Base Color",color)
    return m
red=material("DF241B")
coral=material("FA4D32")
darkred=material("91201B")
blue=material('146492')
navy=material("153752")
turq=material('0AA7A2')
teal=material("006878")
aqua=material("6EDAD2")
yellow=material("FFB21B")
gold=material("FCA738",.24,.61,.06)
silver=material('B6D3DD',.23,.62,.045)
tin=material("3E4853",.39,.4)
milk=material('FFF0CE',.3)
white=material('FFFBED',.26,0,.035)
green=material("76B63F")
leaf=material("238156")
pink=material("FF8883")
lilac=material('A192E6')
brown=material('6E321D')
wood=material('D57D38',.39,0,.28)
ebony=material('301D26')
eye=material("180E18",.15,0,0)
fur=material("AC6945",.65,0,.25,35)
belly=material('FFE2AD',.61,0,.16,39)
bulb=material('FFDE73',.23,0,0,2)
black=material("151725",.55)
parts=[]
M=Matrix.Identity(4)
@contextmanager
def group(p=(0,0,0),r=(0,0,0),s=1):
    global M
    save=M.copy()
    M=M@Matrix.LocRotScale(Vector(p),Euler(r),Vector((s,)*3 if isinstance(s,(float,int)) else s))
    yield
    M=save
def keep(o,p,m,r):
    o.data.materials.append(m)
    o.matrix_world=M@Matrix.LocRotScale(Vector(p),Euler(r),Vector((1,1,1)))
    for f in getattr(o.data,'polygons',[]):f.use_smooth=True
    parts.append(o)
    return o
def mesh(p,m,v,f,r=(0,0,0),bevel=0):
    data=B.data.meshes.new("carving")
    data.from_pydata(v,[],f)
    o=B.data.objects.new('piece',data)
    S.collection.objects.link(o)
    if bevel:
        mod=o.modifiers.new('Sand','BEVEL')
        mod.width=bevel;mod.segments=4;mod.harden_normals=True
        o.modifiers.new('Polish','WEIGHTED_NORMAL')
    return keep(o,p,m,r)
def lathe(p,m,profile,r=(0,0,0),n=48,bevel=0,jitter=0):
    v=[]; f=[]
    for i,(radius,z) in enumerate(profile):
        for j in range(n):
            t=tau*j/n
            a=radius*(1+jitter*(sin(4*t+i*.1)+cos(7*t)+.3*sin(13*t)))
            v.append((a*cos(t),a*sin(t),z))
            if i:
                a=(i-1)*n+j; b=(i-1)*n+(j+1)%n
                f.append((a,b,b+n,a+n))
    if abs(profile[0][0]-profile[-1][0])+abs(profile[0][1]-profile[-1][1])>.00001:f+=[tuple(reversed(range(n))),tuple(range(len(v)-n,len(v)))]
    return mesh(p,m,v,f,r,bevel)
def cyl(p,rad,h,m,d=.015,r=(0,0,0),n=40):
    return lathe(p,m,[(rad,-.5*h),(rad,.5*h)],r,n,d)
def box(p,size,m,b=.035,r=(0,0,0)):
    x,y,z=[i/2 for i in size]
    v=[(a,b,c) for c in (-z,z) for a,b in [(-x,-y),(x,-y),(x,y),(-x,y)]]
    return mesh(p,m,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],r,b)
def ball(p,size,m,r=(0,0,0),n=28):
    x,y,z=(size,)*3 if isinstance(size,(float,int)) else size
    profile=[(max(.0001,x*sin(pi*i/(n//2))),-z*cos(pi*i/(n//2))) for i in range(1+n//2)]
    o=lathe(p,m,profile,r,n)
    for v in o.data.vertices:v.co.y*=y/x
    return o
def ring(p,radius,thick,m,r=(0,0,0),n=48):
    return lathe(p,m,[(radius+thick*cos(i*pi/8),thick*sin(i*pi/8)) for i in range(17)],r,n)
def pipe(pts,rad,m,ends=False):
    data=B.data.curves.new('line','CURVE')
    data.dimensions='3D';data.bevel_depth=rad;data.bevel_resolution=4;data.resolution_u=10;data.use_fill_caps=True
    line=data.splines.new('BEZIER')
    line.bezier_points.add(len(pts)-1)
    for i,pt in enumerate(line.bezier_points):
        pt.co=pts[i][:3]
        pt.handle_left_type=pt.handle_right_type='AUTO'
        if len(pts[i])>3:pt.radius=pts[i][3]
    obj=B.data.objects.new("line",data)
    S.collection.objects.link(obj)
    keep(obj,(0,0,0),m,(0,0,0))
    if ends:
        for i in (0,-1):ball(pts[i][:3],rad,m,n=16)
def cutout(p,points,h,m,b=.02,r=(0,0,0)):
    n=len(points)
    v=[(x,y,z) for z in (-h/2,h/2) for x,y in points]
    f=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    f+=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    return mesh(p,m,v,f,r,b)
def star(p,a,m,r=(0,0,0),h=.04):
    cutout(p,[(-sin(i*pi/5)*a*(.54 if i%2 else 1),cos(i*pi/5)*a*(.54 if i%2 else 1)) for i in range(10)],h,m,h*.29,r)
front=(pi/2,0,0)
side=(0,pi/2,0)
def shoot(name,width=3,up=.54,density=200,samples=16):
    S.cycles.samples=samples
    C.ortho_scale=width
    Cam.location=(0,-8+.6*up,6+.8*up)
    S.render.resolution_x=S.render.resolution_y=round(width*density)
    S.render.filepath=os.path.abspath('build/'+name+'.png')
    B.ops.render.render(write_still=True)
    with open('build/'+name+'.json','w') as fout:
        json.dump([width,up],fout)
    B.data.batch_remove(ids=parts[:])
    parts.clear()
def doing(name):return not args or name in args

def eyes(x,y,z,sz=.05,cheeks=True):
    for d in (-1,1):
        ball((x*d,y,z),(sz,sz*.72,sz*1.2),eye)
        ball((x*d-.23*sz,y-.66*sz,z+.43*sz),sz*.24,white,n=12)
        if cheeks:ball(((x+.055)*d,y+.009,z-.085),(.063,.022,.037),pink)
def mouse(costume=blue,hat=True,t=.0,ears=fur):
    pipe([(.14,.11,.21),(.31,.36,.15),(.55,.28,.05),(.58,.14,.12,.55)],.026,pink)
    ball((0,0,.19),(.254,.22,.316),costume)
    for d in (-1,1):
        ball((d*.14,-.095,.018),(.112,.152,.065),ears)
    for z in [.13,.24]:ball((0,-.224,z),.026,gold)
    ring((0,0,.392),.204,.058,red if hat else milk)
    with group((0,-.015,.681),(-.21+t*.09,t*.11,0)):
        for d in [-1,1]:
            with group((d*.334,.035,.191),(0,0,d*.28)):
                ball((0,0,0),(.214,.113,.228),ears)
                ball((0,-.058,0),(.163,.077,.171),pink)
        ball((0,0,0),(.386,.327,.352),ears)
        ball((0,-.233,-.06),(.266,.232,.182),belly)
        for d in (-1,1):
            ball((d*.221,-.267,-.066),(.077,.025,.048),pink)
            ball((d*.157,-.31,.073),(.046,.044,.061),eye)
            ball((d*.157-.014,-.347,.099),.012,white,n=12)
            for i in range(2):
                pipe([(d*.16,-.388,-.098),(d*.42,-.393,-.115+i*.085,.28)],.008,ebony)
        ball((0,-.45,.002),(.087,.073,.064),ebony)
        pipe([(-.063,-.449,-.064),(0,-.467,-.097),(.067,-.449,-.062)],.011,brown)
        if hat:
            cyl((0,0,.314),.26,.084,navy)
            ball((0,-.18,.295),(.261,.233,.032),navy)
            ball((0,0,.377),(.296,.274,.097),costume)
            ring((0,0,.35),.254,.016,gold)
            cyl((0,-.269,.367),.067,.03,yellow,.01,front)
            star((0,-.292,.368),.044,milk,front,.015)
        else:
            for d in [-1,1]:ball((-.156+d*.09,-.19,.326),(.119,.067,.088),red,(.2,d*.4,0))
            ball((-.156,-.24,.326),.064,coral)
    for d in (-1,1):
        end=(d*.285,-.294,.328+t*.153*d)
        pipe([(d*.19,-.01,.285),(d*.271,-.143,.277),end],.068,costume)
        ball(end,.084,belly)
def wheel(x,y,z,a,spin):
    with group((x,y,z),(pi/2,spin,0)):
        cyl((0,0,0),a,.116,navy,.028)
        cyl((0,0,.058),a*.86,.062,red,.02)
        ring((0,0,.081),a*.76,.018,yellow)
        for i in range(3):box((0,0,.092),(.038,a*1.34,.018),coral,.008,(0,0,i*pi/3))
        cyl((0,0,.115),a*.31,.07,gold)
def chassis(long,paint,t,engine=False):
    box((0,0,.234),(long,.575,.144),darkred)
    box((0,0,.328),(long,.652,.146),paint,.056)
    box((0,0,.402),(long-.02,.632,.039),yellow,.018)
    for d in (-1,1):
        with group((0,0,0),(0,0,pi if d==1 else 0)):
            for x in ([-.51,0,.51] if engine else [-.286,.286]):
                wheel(x,-.3,.215,.215,t)
            cyl((long/2+.033,0,.272),.094,.109,navy,.025,side)
            if engine:
                box((.09*sin(t),-.433,.203+.09*cos(t)),(1.126,.04,.05),gold,.02)
                for x in [-.51,0,.51]:ball((x+.09*sin(t),-.46,.203+.09*cos(t)),.041,silver,n=16)
def key(angle):
    cyl((0,0,.128),.036,.27,gold)
    with group((0,0,.31),(0,0,angle)):
        for d in [-1,1]:ring((.103*d,0,0),.107,.038,gold,front)
def engine(angle=0,phase=0):
    t=phase*tau/6
    with group(r=(0,0,angle)):
        chassis(1.592,turq,t,True)
        box((-.467,0,.549),(.665,.64,.319),red,.067)
        box((-.467,0,.691),(.702,.662,.071),darkred)
        for d in [-1,1]:
            star((-.46,.33*d,.56),.109,yellow,front)
        with group((-.48,0,.647),(0,.018*sin(t),pi/2-.97*math.cos(angle)),.92):mouse(t=sin(t))
        cyl((.233,0,.679),.317,.929,red,.059,side)
        for x in (-.11,.276,.625):cyl((x,0,.679),.329,.045,gold,.013,side)
        cyl((.7,0,.679),.322,.145,navy,.052,side)
        cyl((.774,0,.679),.231,.04,turq,.017,side)
        cyl((.816,0,.692),.146,.10,gold,.02,side)
        ball((.874,0,.692),(.05,.111,.111),bulb)
        box((.8,0,.331),(.121,.703,.147),red)
        for d in (-1,1):cyl((.879,d*.226,.342),.078,.10,navy,.015,side)
        lathe((.474,0,.947),navy,[(.155,0),(.155,.06),(.112,.088),(.12,.23),(.181,.394),(.181,.431),(.135,.429),(.1,.245)],bevel=.014)
        cyl((.474,0,1.04),.134,.05,red)
        ring((.474,0,1.361),.17,.028,gold)
        with group((.054,0,.996),s=1.18):key(t/2)
        for d in (-1,1):
            box((.119,.303*d,.674),(.383,.035,.182),navy)
            for i in range(3):ball((.008+.105*i,.33*d,.674),.031,yellow,n=12)
def trainframes():
    for i in range(48):
        t=i*tau/48
        if doing('engine'):
            engine(t,i%6)
            shoot('loco%02d'%i,3,.57,182,12)
        if i%2==0 and doing('truck'):
            for j,m in enumerate([blue,yellow]):
                with group(r=(0,0,t)):
                    chassis(.974,m,i*tau/12)
                    box((0,0,.448),(.99,.74,.132),m,.055)
                    if j:
                        box((0,0,.521),(.96,.694,.091),coral,.044)
                    else:
                        cyl((0,0,.52),.45,.08,milk,.036)
                        ring((0,0,.553),.417,.014,turq)
                shoot(('car' if j else 'tub')+'%02d'%(i//2),1.92,.214,166,10)
    if doing('engine'):
        for i in range(1,6):
            engine(0,i)
            shoot('loco%02d'%(47+i),3,.57,182,12)
if doing('demo'):
    engine(0)
    shoot('demo',2.52,.62,260,20)
if doing('engine') or doing('truck'):trainframes()


# Food
batter=material('FFC064',.64,0,.27,20)
toast=material('CA6723',.48,0,.41,7)
syrup=material('CB5706',.18,0,.12,3)
honey=material('E8840D',.2,0,.1,3)
berry=material("3D508D",.39,0,.19,8)
blush=material("F32632",.28,0,.15,26)
buttermilk=material('FFDB50',.37,0,.15,15)
def pancake():
    lathe((0,0,0),batter,[(.81,0),(.936,.012),(.976,.042),(.993,.09),(.99,.158),(.957,.20),(.88,.229),(.02,.24)],n=86,jitter=.013)
    lathe((0,0,0),toast,[(.936,.182),(.949,.21),(.90,.248),(.76,.264),(.23,.268),(.01,.265)],n=86,jitter=.014)
def berryball():
    ball((0,0,.15),(.16,.167,.153),berry)
    with group((0,0,.15),(.54,0,0)):
        star((0,0,.146),.061,navy,h=.019)
        ring((0,0,.149),.033,.013,blue)
def strawberry():
    lathe((0,0,0),blush,[(.015,.002),(.075,.036),(.121,.09),(.196,.212),(.237,.31),(.232,.38),(.187,.451),(.115,.47),(.01,.45)],n=48,bevel=.02)
    for i,(r,z) in enumerate([(.103,.078),(.165,.16),(.212,.251),(.239,.34),(.21,.41)]):
        for j in range(7+i*2):
            a=tau*(j+.45*i)/(7+i*2)
            ball((r*cos(a),r*sin(a),z),(.011,.013,.019),milk,(.23,-.33,a),12)
    for i in range(6):
        a=tau*i/6
        ball((.097*cos(a),.097*sin(a),.466),(.127,.047,.02),leaf if i%2 else green,(.1,.13,a))
    pipe([(0,0,.44),(.02,.025,.59,.35)],.033,leaf)
def china(dots=red,line=turq):
    lathe((0,0,0),milk,[(.55,0),(.57,.019),(.575,.042),(.786,.077),(.94,.148),(1,.221),(.99,.25),(.963,.264),(.88,.207),(.76,.156),(.651,.137),(.001,.137)],n=100)
    ring((0,0,.243),.979,.024,line,n=96)
    ring((0,0,.164),.767,.009,line,n=96)
    for j in range(44):
        a=tau*j/44
        ball((.887*sin(a),.887*cos(a),.214),(.023,.024,.01),dots if j%2 else line,n=12)
def stack(count=5):
    for i in range(count):
        with group((.033*cos(i*3),.018*sin(i*2),i*.239),(.01*sin(i),.013*cos(i),i*1.65),1-i*.012):pancake()
    top=count*.23
    with group((0,0,top)):
        lathe((0,0,.055),syrup,[(.5,-.047),(.818,-.037),(.84,-.015),(.801,.014),(.52,.026),(.001,.028)],n=80,jitter=.076)
        for a,z in [(-2.51,.196),(-1.92,.526),(-1.31,.216),(-.32,.68),(.62,.27),(-.78,.086),(2.81,.255)]:
            with group(r=(0,0,a)):
                z=min(.20*count,z)
                pipe([(.53,0,-.045,.39),(.825,0,-.032,1.49),(.945,0,-.045,1.24),(.969,0,-.074),(1,0,-z,.93)],.052,syrup)
                ball((1,0,-z),(.059,.062,.086),syrup)
if doing('food'):
    with group(s=1.89):china()
    with group((0,0,.27),s=1.243):stack()
    for x,y,z,k,a in [(-1.38,-.2,.317,1.27,.55),(-1.14,-.78,.319,.86,-.75),(.904,-1.03,.333,1.16,.5),(1.262,-.55,.309,.95,0),(.376,-1.35,.351,.8,-1.4)]:
        with group((x,y,z),(0,0,a),k):berryball()
    for x,y,a in [(-.72,-1.267,.84),(1.44,.23,-.89)]:
        with group((x,y,.353),(.12,a,.33),1.25):strawberry()
    shoot('feast',4.15,.297,217,26)
    stack(3)
    shoot('little',2.4,.285,110,12)
    strawberry()
    shoot('strawberry',.92,.236,356)
    berryball()
    shoot('berry',.55,.132,368)
    pancake()
    shoot('cake',2.33,.124,144)
    with group(s=1.23):china(turq,red)
    shoot('plate',2.72,.1,166)
    for i in range(2):
        with group((0,0,.15),(-.32,.075-.13*i,-.3+.1*i)):
            box((0,0,0),(.57,.47,.30),buttermilk,.086)
            eyes(.118,-.232,.008,.035,False)
            for d in [-1,1]:
                ball((.283*d,-.06,.04),(.09,.043,.052),yellow,(.3,d*(.7-i),0))
            if i:ball((0,-.241,-.036),.035,brown)
            else:pipe([(-.046,-.242,-.021),(0,-.244,-.048),(.046,-.242,-.021)],.012,brown)
        for d in [-1,1]:
            ball((d*.162,-.045+.08*d*(1-2*i),-.049),(.081,.123,.052),darkred)
        shoot('pat'+str(i),1,.135,294)


def daisy(x,y,z,rot=(0,0,0),sz=1,petal=white):
    with group((x,y,z),rot,sz):
        for i in range(7):
            a=i*tau/7
            ball((.105*cos(a),.105*sin(a),0),(.084,.049,.022),petal,(0,0,a),16)
        ball((0,0,.026),(.073,.073,.043),yellow)
def punch(o,cutter):
    boolean=o.modifiers.new('Bore','BOOLEAN')
    boolean.operation='DIFFERENCE'
    boolean.object=cutter
    cutter.hide_render=True
    cutter.hide_set(True)
def teapot():
    # Tunnel through all the way to the far opening.
    cutter=cutout((0,0,0),[(.446,-.27)]+[(.446*cos(pi*i/32),.359+.472*sin(pi*i/32)) for i in range(33)]+[(-.446,-.27)],3,navy,0,front)
    punch(ball((0,0,.68),(1,.889,.85),turq,n=72),cutter)
    punch(cyl((0,0,.12),.728,.165,teal,.052),cutter)
    punch(cyl((0,0,.05),.726,.07,gold,.03),cutter)
    arch=[(-.455,-.577,.093),(-.455,-.741,.411),(-.336,-.79,.742),(0,-.872,.89),(.336,-.79,.742),(.455,-.741,.411),(.455,-.577,.093)]
    pipe(arch,.072,navy)
    pipe([(x,y-.049,z+.035) for x,y,z in arch],.046,gold)
    for d in (-1,1):
        for a in range(3):
            ball((d*.467,-.653-.077*a,.124+.174*a),.035,bulb)
        daisy(.704*d,-.609,.74,(1.27,0,d*.77),.959)
        for a in range(5):ball((d*(.603+a*.061),-.554,.924-a*.073),.035,white)
    pipe([(-.704,0,.426),(-1.156,0,.719),(-1.199,0,1.235),(-.7,0,1.125)],.118,teal)
    pipe([(.761,0,.644,1.85),(1.069,0,.84),(1.198,0,1.24,.759),(1.393,0,1.53,.975)],.196,turq)
    ring((1.393,0,1.534),.183,.035,gold,(0,.59,0))
    cyl((1.393,0,1.531),.168,.021,navy,.009,(0,.59,0))
    ring((0,0,1.367),.6,.038,gold)
    cyl((0,0,1.391),.56,.024,navy)
    for i in range(28):
        t=i*tau/28
        ball((.797*sin(t),.714*cos(t),1.175),.043,milk,n=16)
def bread(m=toast):
    points=[(-.4,-.413),(.4,-.413),(.4,.13)]
    points+=[(.493*cos(i*pi/20),.245+.32*sin(i*pi/20)) for i in range(-2,23)]
    points+=[(-.4,.13)]
    cutout((0,0,0),points,.225,m,.058,front)
    with group((0,-.104,0),s=.852):cutout((0,0,0),points,.08,batter,.035,front)
    eyes(.163,-.153,.103,.049)
    pipe([(-.065,-.151,.035),(0,-.151,-.009),(.065,-.151,.035)],.014,brown,True)
def toaster():
    for x in (-.68,.68):
        for y in (-.316,.316):
            cyl((x,y,.082),.107,.145,navy)
    box((0,0,.429),(1.897,1.015,.695),coral,.229)
    box((0,0,.169),(1.893,1.024,.15),gold,.074)
    box((0,0,.112),(1.879,1.02,.087),navy,.04)
    box((0,0,.772),(1.736,.861,.095),silver,.046)
    for d in [-1,1]:
        box((0,.169*d,.813),(1.532,.259,.072),navy,.035)
        box((0,.169*d,.841),(1.37,.136,.04),darkred,.017)
    cyl((.519,-.507,.423),.157,.101,gold,.03,front)
    cyl((.519,-.568,.423),.118,.052,milk,.025,front)
    box((.524,-.602,.465),(.025,.02,.094),red,.009,(0,.34,0))
    for j in range(3):box((-.45,-.515,.363+j*.091),(.4,.061,.045),darkred,.019)
    star((.037,-.516,.455),.126,milk,front,.035)
    box((.962,0,.47),(.074,.071,.588),navy)
    ball((1.026,0,.611),(.133,.194,.096),turq)
def catapult():
    # Rocker sits across the track. The cup and the counterweight are one handle.
    for i in [-1,1]:
        cyl((0,.164*i,.217),.236,.151,teal,.036,front)
        cyl((0,.226*i,.217),.179,.092,aqua,.027,front)
        star((0,.283*i,.217),.121,yellow,front)
    box((0,0,.078),(.883,.557,.14),blue,.064)
    shoot('rocker',1.25,.134,201)
    pipe([(-.732,0,0,1.61),(-.562,0,-.015,1.15),(.139,0,0,.71),(.585,0,.037,.97)],.084,silver)
    with group((-.681,0,.01)):
        box((0,0,0),(.517,.34,.157),red,.072)
        star((0,0,.088),.115,milk,h=.021)
    with group((.719,0,.034),(.15,.077,0),(1.4,1,1)):
        lathe((0,0,0),silver,[(.01,-.169),(.18,-.147),(.284,-.088),(.36,.019),(.354,.052),(.325,.039),(.269,-.014),(.159,-.095),(.01,-.12)],bevel=.014)
if doing('machines'):
    teapot()
    shoot('pot',3.45,.64,187,22)
    lathe((0,0,0),turq,[(.624,0),(.605,.063),(.487,.164),(.297,.215),(.01,.263)],bevel=.018)
    ring((0,0,.046),.594,.025,milk)
    ball((0,0,.297),(.182,.182,.143),gold)
    shoot('lid',1.61,.101,214)
    toaster()
    shoot('toaster',2.45,.39,188,22)
    with group((0,0,.42),(-.27,0,0)):bread()
    shoot('toast',1.25,.404,211)
    catapult()
    shoot('spoon',2.67,.04,195)


def chick(t=0):
    ball((0,0,.25),(.351,.309,.32),yellow)
    for d in (-1,1):
        ball((.327*d,0,.218+.099*t),(.134,.116,.232),buttermilk,(.37,t*d,0))
        ball((.149*d,-.051,.026),(.104,.173,.051),coral)
    with group((0,0,.541),(-.32,t*.12,.07)):
        ball((0,0,0),(.386,.327,.352),buttermilk)
        eyes(.161,-.303,.042,.042)
        ball((0,-.339,-.024),(.115,.101,.063),coral)
        ball((0,-.317,-.069-.043*t),(.093,.066,.044),red)
        for i in range(-1,2):ball((i*.078,0,.361-.03*abs(i)),(.058,.094,.116),yellow,(.313,i*.5,0))
def rabbit(t=0):
    ball((0,0,.205),(.291,.24,.31),aqua)
    ring((0,0,.339),.239,.049,pink)
    for d in [-1,1]:
        ball((d*.162,-.089,.004),(.115,.149,.061),milk)
        ball((d*.26,-.136,.186+.121*d*t),(.092,.099,.156),milk,(.45+t*d,0,0))
    with group((0,0,.62),(-.3,-.17+t*.09,0)):
        for d in [-1,1]:
            with group((d*.151,.039,.355),(.18,d*(.24+.17*t),0)):
                ball((0,0,.11),(.123,.107,.337),milk)
                ball((0,-.067,.109),(.071,.058,.259),pink)
        ball((0,0,0),(.356,.301,.321),milk)
        eyes(.153,-.277,.037,.04)
        for d in [-1,1]:ball((d*.057,-.292,-.044),(.081,.046,.069),white)
        ball((0,-.347,-.016),(.042,.027,.031),pink)
def shell():
    lathe((0,0,0),milk,[(.24,0),(.314,.058),(.42,.23),(.451,.377),(.419,.385),(.354,.167),(.08,.069)],bevel=.014)
    for i in range(10):
        a=tau*i/10
        with group((.412*sin(a),-.412*cos(a),.348),(0,0,a)):
            cutout((0,0,0),[(-.154,0),(.154,0),(.06,.172+.064*cos(a*3))],.063,milk,.015,front)
def eggcup():
    lathe((0,0,0),blue,[(.382,0),(.438,.049),(.416,.103),(.237,.138),(.163,.19),(.17,.267),(.368,.343),(.493,.491),(.56,.723),(.527,.761),(.465,.715),(.43,.58),(.014,.416)],bevel=.025)
    ring((0,0,.731),.533,.036,white)
    ring((0,0,.069),.413,.027,turq)
    for i in range(14):
        a=i*tau/14
        ball((.511*sin(a),.511*cos(a),.584),.048,milk)
    with group((0,0,.413),s=1.1):shell()
def egg():
    lathe((0,0,0),white,[(.16,.007),(.492,.026),(.534,.061),(.493,.099),(.21,.116),(.01,.109)],n=72,jitter=.134)
    ball((0,0,.144),(.248,.231,.158),yellow)
def jamjar():
    lathe((0,0,0),darkred,[(.432,0),(.586,.051),(.6,.129),(.599,.739),(.578,.831),(.485,.901),(.5,.947)],bevel=.034)
    ring((0,0,.076),.544,.047,red)
    cyl((0,0,.419),.605,.491,milk,.02)
    ring((0,0,.627),.607,.015,coral)
    ring((0,0,.199),.607,.015,coral)
    for j in [-1,1]:
        for i in range(6):
            a=.57+i*.351
            ball((j*.607*sin(a),-.607*cos(a),.418),.038,pink)
    with group((0,-.62,.206),(.01,-.21,.031),(.822,.43,.822)):strawberry()
    lathe((0,0,0),red,[(.532,.846),(.599,.911),(.616,.971),(.55,1.10),(.01,1.115)],n=100,jitter=.039)
    ring((0,0,.998),.59,.015,milk)
    cyl((0,0,1.083),.557,.09,coral,.041)
    for i in range(-3,4):
        for j in range(-3,4):
            if i*i+j*j<=9.4 and (i%2 or j%2):
                box((i*.146,j*.146,1.131),(.147,.147,.012),white if i%2 and j%2 else pink,.003)
    ring((0,0,1.128),.517,.024,red)
def butterdish():
    box((0,0,.092),(1.38,.872,.189),turq,.09)
    box((0,0,.143),(1.47,.949,.129),milk,.064)
    box((0,0,.18),(1.43,.918,.081),teal,.04)
    box((0,0,.211),(1.336,.849,.09),white,.043)
    box((0,0,.381),(.986,.628,.301),yellow,.07)
    for i in [-1,0,1]:box((.26*i,0,.527),(.02,.561,.017),honey,.008)
    for d in [-1,1]:ball((.722*d,0,.104),(.127,.157,.068),coral)
if doing('friends'):
    for i in (0,1):
        with group(r=(0,0,.21)):chick(i)
        shoot('pip'+str(i),1.52,.332,196)
        with group(r=(0,0,-.39)):rabbit(i)
        shoot('bun'+str(i),1.71,.533,202)
        with group(r=(0,0,.37)):mouse(turq,False,i)
        shoot('sis'+str(i),1.6,.404,183)
    eggcup()
    shoot('cup',1.6,.383,207)
    with group(r=(pi,0,0)):shell()
    shoot('shell',1.42,-.19,184)
    egg()
    shoot('egg',1.59,.076,174)
    with group(r=(0,0,.124)):jamjar()
    shoot('jam',1.84,.435,184)
    with group(r=(0,0,-.245)):butterdish()
    shoot('dish',1.981,.196,177)

