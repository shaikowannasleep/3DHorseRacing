"""Cầu gỗ giàn chống, rào nhảy, khúc gỗ, cột mốc, thùng, cối xay gió, tường đá khô, khán giả."""
import math
from kit import Kit
sin, cos, pi = math.sin, math.cos, math.pi
IRON, BEAM, GREY, WHITE, ASH = 'iron', 'wood_beam', 'wood_grey', 'paint_white', 'ashlar.w'
# ============================================================ CẦU: 1 nhịp 12 m (s cục bộ = -Y, 0..12), mặt ván ở z=0; buildings.js uốn theo đường
K = Kit(12); K.group('bridge'); L, W = 12.0, 11.62; n = 40; w = L / n
for i in range(n):
    y = -(i + .5) * w; c = (-3.9 + (i % 3) * 3.9 * .9); xs = [-W, c - 3.4 if c - 3.4 > -W + 2 else c, c + 3.6 if c + 3.6 < W - 2 else c + 1.5, W]; xs = sorted(set(round(x, 3) for x in xs))
    for a, b in zip(xs, xs[1:]): K.box(GREY, ((a + b) / 2, y + K.j(.006), -.05 + K.j(.005)), (b - a - .012, w - .018 - K.u(0, .012), .1), rz=K.j(.12), kind='deck')
for i in range(9): x = -10.8 + i * 2.7; K.beam(BEAM, (x, 0, -.36), (x, -L, -.36), .3, .5, ch=.03 if i in (0, 8) else 0, kind='stringer')
for y in (0, -L / 2): K.beam(BEAM, (-12.2, y, -.86), (12.2, y, -.86), .42, .46, ch=.035, kind='capbeam')
for i, x in enumerate((-10.6, -6.4, -2.2, 2.2, 6.4, 10.6)):                 # trụ giàn ở y=0
    b = 1.12; K.rod('bark', (x * b, 0, -17), (x, 0, -1.05), .27, 10, r1=.21, kind='pile')
    K.beam(BEAM, (x * 1.02, -.12, -3.4), (x * 1.0, -L / 2 + .1, -1.1), .2, .26, kind='strut'); K.beam(BEAM, (x * 1.02, .12, -3.4), (x, .3, -3.2), .18, .2) if 0 else None
    K.beam(BEAM, (x * 1.02, -L + .12, -3.4), (x * 1.0, -L / 2 - .1, -1.1), .2, .26, kind='strut')
for z in (-1.7, -6.4, -11.2):
    f = 1 + .12 * (-z - 1) / 16
    for y in (-.3, .3): K.beam(BEAM, (-10.9 * f, y, z), (10.9 * f, y, z), .13, .32, kind='girt')
for z0, z1 in ((-6.2, -1.9), (-11.0, -6.6)):
    for y, s in ((-.34, 1), (.34, -1)):
        for i in range(5): x0 = -10.6 + i * 4.24; K.beam(BEAM, (x0 * 1.05 if s > 0 else (x0 + 4.24) * 1.05, y, z0), ((x0 + 4.24) * 1.02 if s > 0 else x0 * 1.02, y, z1), .1, .24, kind='xbrace')
for x in (-11.0, 11.0):                                                      # giằng dọc giữa các trụ
    K.beam(BEAM, (x * 1.05, 0, -6.4), (x * 1.05, -L, -6.4), .16, .28, kind='waler')
    K.beam(BEAM, (x * 1.05, 0, -6.2), (x, -L, -1.8), .1, .22, kind='xbrace'); K.beam(BEAM, (x * 1.05, -L, -6.2), (x, 0, -1.8), .1, .22, kind='xbrace')
for s in (-1, 1):                                                            # lan can + giàn vua hai bên
    x = s * 11.75
    K.beam(BEAM, (s * 11.42, 0, .1), (s * 11.42, -L, .1), .26, .22, ch=.03, kind='kerb')
    for k in range(4): y = -k * 3.0; K.beam(BEAM, (x, y, -.7), (x, y, 1.42), .2, .2, ch=.02, yaw=0, kind='post'); K.box(GREY, (x, y, 1.45), (.27, .27, .05), kind='postcap'); K.beam(BEAM, (s * 12.15, y, -.8), (x + s * .05, y, .75), .11, .13, kind='outrigger')
    for z in (.5, .9): K.beam(GREY, (s * 11.62, 0, z), (s * 11.62, -L, z), .05, .19, kind='rail')
    K.beam(GREY, (x, 0, 1.36), (x, -L, 1.36), .22, .08, kind='handrail')
    xo = s * 12.05; K.beam(BEAM, (xo, -.25, -.55), (xo, -L / 2 + .1, 3.35), .26, .32, ch=.03, kind='kingrafter'); K.beam(BEAM, (xo, -L + .25, -.55), (xo, -L / 2 - .1, 3.35), .26, .32, ch=.03, kind='kingrafter')
    K.beam(BEAM, (xo, -L / 2, -.9), (xo, -L / 2, 3.75), .28, .28, ch=.03, yaw=0, kind='kingpost'); K.beam(BEAM, (xo, -L / 4 - .3, -.55), (xo, -L / 4 - .3, 1.15), .16, .16, yaw=0); K.beam(BEAM, (xo, -L * 3 / 4 + .3, -.55), (xo, -L * 3 / 4 + .3, 1.15), .16, .16, yaw=0)
    for z in (-.2, 3.2): K.box(IRON, (xo, -L / 2, z), (.32, .5, .1), kind='strap')
bridge = K
K = Kit(13); K.group('abutment'); 
for k in range(9):
    z = -9.0 + k * 1.0 - (.0 if k < 8 else .0); q = 3.2 - .12 * k
    K.raw(ASH, f'loft([({z:.2f},[(-13.2,{-.4-.0:.2f}),(13.2,{-.4:.2f}),(13.2,{q:.2f}),(-13.2,{q:.2f})]),({z+.96:.2f},[(-13.1,-.4),(13.1,-.4),(13.1,{q-.06:.2f}),(-13.1,{q-.06:.2f})])],exact=true)', 'coursing') if k < 8 else None
K.box(ASH, (0, 1.4, -.98), (26.8, 3.9, .28), kind='bedstone')
for s in (-1, 1): K.box(ASH, (s * 12.7, 1.6, -.1), (1.3, 1.6, 2.0), kind='pier'); K.raw(ASH, f'loft([(.9,[({s*12.7-.8:.2f},.65),({s*12.7+.8:.2f},.65),({s*12.7+.8:.2f},2.55),({s*12.7-.8:.2f},2.55)]),(1.05,[({s*12.7-.8:.2f},.65),({s*12.7+.8:.2f},.65),({s*12.7+.8:.2f},2.55),({s*12.7-.8:.2f},2.55)]),(1.45,[({s*12.7-.2:.2f},1.4),({s*12.7+.2:.2f},1.4),({s*12.7+.2:.2f},1.8),({s*12.7-.2:.2f},1.8)])],exact=true)', 'piercap')
# ============================================================ RÀO NHẢY 2 m, KHÚC GỖ 4 m, CỘT MỐC, THÙNG, TƯỜNG
K.group('hurdle')
for x in (-.96, .96): K.beam(BEAM, (x, 0, -.1), (x, 0, .92), .1, .34, yaw=90, kind='upright')
K.raw('brush.w', 'extrude2d([(-.26,.03),(.26,.03),(.21,.8),(.14,1.02),(-.1,1.02),(-.19,.8)],-.99,.99) | rot(90,0,90)', 'brushcore')
for y, z in ((-.29, .42), (.27, .42)): K.beam(WHITE, (-1, y, z), (1, y, z), .05, .16, ch=.012, kind='board')
K.beam(BEAM, (-1, -.31, .08), (1, -.31, .08), .1, .16); K.beam(BEAM, (-1, .31, .08), (1, .31, .08), .1, .16)
for i in range(62): x = K.u(-.98, .98); y = K.u(-.14, .16); K.rod('brush.g', (x, y * 1.2, .72), (x + K.j(.09), y * 1.5 + K.j(.05), K.u(1.06, 1.24)), .008, 3, r1=.003, kind='twig', det=True)
K.group('log')
rr = [(0, .30), (.12, .335), (.7, .32), (1.5, .345), (2.3, .315), (3.2, .33), (3.86, .32), (4, .285)]
def logrings(R0, L, seed, y, z, rot):
    S = []
    for q, r in rr: S.append(f'({q/4*L:.3f},[' + ','.join(f'({r*R0*(1+.05*sin(3*a+q*2+seed)+.03*sin(5*a-q))*cos(a):.3f},{r*R0*(1+.05*sin(3*a+q*2+seed)+.03*sin(5*a-q))*sin(a):.3f})' for a in [2 * pi * i / 14 for i in range(14)]) + '])')
    K.raw('bark', f'loft([{",".join(S)}],exact=true) | rot(0,90,0) | rot(0,0,{rot}) | move({-L/2*cos(math.radians(rot)):.3f},{y-L/2*sin(math.radians(rot)):.3f},{z})', 'log', 50)
    for e in (0, 1): x = (-L / 2 - .004 if e == 0 else L / 2 + .004) * cos(math.radians(rot)); K.rod('plaster.w:9' if 0 else GREY, (x, y + (x * math.tan(math.radians(rot))), z), (x + (.01 if e else -.01), y + x * math.tan(math.radians(rot)), z), .27 * R0, 12, kind='cut', det=False)
logrings(1.05, 4, 0, 0, .33, 0); logrings(.72, 3.7, 2, .52, .21, 1.5)
for x, a, l in ((-1.1, 40, .55), (.55, -25, .7), (1.35, 60, .4)): K.rod('bark', (x, 0, .5), (x + .15, l * sin(math.radians(a)), .55 + l * cos(math.radians(a))), .07, 6, r1=.03, kind='stub')
K.group('milestone'); K.raw(ASH, 'extrude2d([(-.2,-.2),(.2,-.2),(.19,.78),(.14,.92),(.05,.98),(-.05,.98),(-.14,.92),(-.19,.78)],-.11,.11) | rot(90,0,0)', 'stone')
K.group('crate')
for z in range(4): 
    for s in (-1, 1): K.box(GREY, (0, s * .38, .12 + z * .2), (.8, .022, .185)); K.box(GREY, (s * .39, 0, .12 + z * .2), (.022, .74, .185))
for x in (-.36, .36):
    for y in (-.36, .36): K.beam(BEAM, (x, y, 0), (x, y, .82), .06, .06, yaw=0)
for i in range(4): K.box(GREY, (-.3 + i * .2, 0, .82), (.19, .8, .022))
for s in (-1, 1): K.beam(BEAM, (-.36, s * .4, .1), (.36, s * .4, .74), .02, .08)
K.group('barrel'); K.rings(BEAM, [(0, .27), (.05, .285), (.25, .33), (.45, .345), (.65, .33), (.85, .285), (.9, .27)], 14, sm=40, kind='staves')
for z, r in ((.08, .297), (.26, .338), (.64, .338), (.82, .297)): K.rings(IRON, [(z - .025, r), (z + .025, r)], 14, kind='hoop', sm=40)
K.box(BEAM, (0, 0, .9), (.36, .36, .012))
K.group('drywall')                                                           # tường đá khô 3 m
for r in range(4):
    x = -1.5 + (r % 2) * -.12; t = .56 - r * .06; z = r * .25 - .06
    while x < 1.5:
        l = K.u(.26, .56); e = min(1.52, x + l); hh = .25 + K.j(.02)
        if e - x > .12: K.raw('stone.w', f'loft([(0,[({x+.01:.3f},{-t/2+K.j(.03):.3f}),({e-.01:.3f},{-t/2+K.j(.03):.3f}),({e-.02:.3f},{t/2+K.j(.03):.3f}),({x+.01:.3f},{t/2+K.j(.03):.3f})]),({hh*.75:.3f},[({x:.3f},{-t/2+K.j(.02):.3f}),({e-.005:.3f},{-t/2+K.j(.02):.3f}),({e-.005:.3f},{t/2+K.j(.02):.3f}),({x+.005:.3f},{t/2+K.j(.02):.3f})]),({hh:.3f},[({x+.03:.3f},{-t/2+.05:.3f}),({e-.035:.3f},{-t/2+.05:.3f}),({e-.035:.3f},{t/2-.05:.3f}),({x+.03:.3f},{t/2-.05:.3f})])],exact=true) | move(0,0,{z:.3f})', 'stone')
        x = e
x = -1.48
while x < 1.45: l = K.u(.12, .2); K.box('stone.w', (x + l / 2, K.j(.02), 1.07), (l - .015, .36 + K.j(.05), .27 + K.j(.05)), ry=9 + K.j(6), kind='coping'); x += l
props = K
# ============================================================ CỐI XAY GIÓ (tháp đá + thân gỗ bát giác, mặt trước -Y)
K = Kit(14); K.group('mill'); oct_ = lambda z, r: (z, r)
K.rings('stone.w', [(-1.5, 4.3), (0, 4.2), (3.4, 3.75), (3.6, 3.75)], 8, sm=0, kind='base', rot=0); K.rings(ASH, [(3.5, 3.9), (3.75, 3.95), (3.85, 3.8)], 8, sm=0, kind='string')
r0, r1, z0, z1 = 3.6, 2.35, 3.8, 11.4; rr = lambda z: r0 + (r1 - r0) * (z - z0) / (z1 - z0)
for k in range(8):                                                           # thân ốp ván chồng mí
    a0, a1 = 2 * pi * (k + .5) / 8, 2 * pi * (k + 1.5) / 8; am = (a0 + a1) / 2; m = 19
    for i in range(m):
        za, zb = z0 + (z1 - z0) * i / m, z0 + (z1 - z0) * (i + 1) / m + .03; ra, rb = rr(za), rr(zb); ha, hb = ra * sin(pi / 8), rb * sin(pi / 8); da, db = ra * cos(pi / 8), rb * cos(pi / 8)
        K.raw(GREY, f'loft([({za:.3f},[({-ha:.3f},{-da-.05:.3f}),({ha:.3f},{-da-.05:.3f}),({ha:.3f},{-da+.03:.3f}),({-ha:.3f},{-da+.03:.3f})]),({zb:.3f},[({-hb:.3f},{-db-.015:.3f}),({hb:.3f},{-db-.015:.3f}),({hb:.3f},{-db+.03:.3f}),({-hb:.3f},{-db+.03:.3f})])],exact=true) | rot(0,0,{math.degrees(am)+90:.2f})', 'weatherboard')
    K.beam(BEAM, (r0 * 1.015 * cos(a0), r0 * 1.015 * sin(a0), z0), (r1 * 1.015 * cos(a0), r1 * 1.015 * sin(a0), z1), .2, .2, kind='corner')
K.box(BEAM, (0, -3.9, 1.15), (1.3, .5, 2.4), kind='doorway'); K.beam(GREY, (-.55, -4.18, 1.1), (.55, -4.18, 1.1), .05, 2.1, kind='door'); K.box(ASH, (0, -4.0, 2.45), (1.8, .6, .3))
for z in (5.6, 8.2):
    for a in (-90, 0, 90, 180): t = math.radians(a); d = rr(z) * cos(pi / 8); K.box('glass', (d * cos(t), d * sin(t), z), (.1, .7, .9), rz=a); [K.box(WHITE, (d * cos(t), d * sin(t), z + h), (.18, .95, .1), rz=a) for h in (-.5, .5, 0)]
for k in range(16):                                                          # sàn công tác quanh thân
    a = 2 * pi * k / 16; K.box(GREY, (4.35 * cos(a), 4.35 * sin(a), 3.95), (1.5, 1.95, .07), rz=math.degrees(a), kind='stage'); K.beam(BEAM, (3.75 * cos(a), 3.75 * sin(a), 2.6), (4.95 * cos(a), 4.95 * sin(a), 3.88), .1, .12); K.beam(WHITE, (5.0 * cos(a), 5.0 * sin(a), 3.95), (5.0 * cos(a), 5.0 * sin(a), 4.95), .08, .08, yaw=0)
    b = 2 * pi * (k + 1) / 16
    for z in (4.45, 4.92): K.beam(WHITE, (5.0 * cos(a), 5.0 * sin(a), z), (5.0 * cos(b), 5.0 * sin(b), z), .05, .07)
K.rings(BEAM, [(11.3, 2.5), (11.65, 2.6), (11.75, 2.45)], 16, kind='curb')
G = []                                                                       # mũ mái cong lợp ngói
K.raw('shingle.w', 'loft([(11.7,[' + ','.join(f'({2.45*cos(a):.3f},{2.75*sin(a):.3f})' for a in [2 * pi * i / 16 for i in range(16)]) + ']),(12.4,[' + ','.join(f'({2.35*cos(a):.3f},{2.7*sin(a):.3f})' for a in [2 * pi * i / 16 for i in range(16)]) + ']),(13.3,[' + ','.join(f'({1.75*cos(a):.3f},{2.4*sin(a):.3f})' for a in [2 * pi * i / 16 for i in range(16)]) + ']),(14.0,[' + ','.join(f'({.95*cos(a):.3f},{1.95*sin(a):.3f})' for a in [2 * pi * i / 16 for i in range(16)]) + ']),(14.35,[' + ','.join(f'({.15*cos(a):.3f},{1.4*sin(a):.3f})' for a in [2 * pi * i / 16 for i in range(16)]) + '])],exact=true)', 'cap', 30)
K.box(BEAM, (0, -2.6, 12.45), (1.1, .5, 1.0)); K.beam(BEAM, (0, 2.2, 12.6), (0, 6.2, 4.6), .16, .18, kind='tailpole')
for s in (-1, 1): K.beam(BEAM, (s * 1.6, 1.8, 12.0), (0, 6.0, 5.0), .11, .13, kind='tailbrace')
K.group('rotor'); BL = 7.2                                                   # trục quay = Y, tâm (0,-3.3,12.5) — xem MILL_HUB trong buildings.js
K.rod(BEAM, (0, .9, 0), (0, -.45, 0), .24, 10, kind='shaft'); K.rod(IRON, (0, -.5, 0), (0, -.38, 0), .36, 12, kind='poll'); 
for q in range(4):
    T = f' | rot(0,{q*90 + 22},0)'
    def P_(expr, mat, kind, det=False): K.raw(mat, expr + T + f' | move(0,{-.12 - .16*(q%2):.2f},0)', kind, 0, det)
    P_(f'loft([(0,[(-.13,-.13),(.13,-.13),(.13,.13),(-.13,.13)]),({BL},[(-.06,-.05),(.06,-.05),(.06,.05),(-.06,.05)])],exact=true)', BEAM, 'stock')
    for i in range(13): z = 1.5 + i * (BL - 1.7) / 12; P_(f'box(1.95,.05,.05) | rot(0,0,{-16 + i*.9:.2f}) | move(.86,-.09,{z:.3f})', GREY, 'bar')
    for x in (-.08, .6, 1.2, 1.8): P_(f'box(.04,.04,{BL-1.6:.2f}) | move({x},{-.13 + x*.22:.3f},{(BL+1.4)/2:.3f})', GREY, 'hemlath')
    P_(f'loft([(1.6,[(.02,-.10),(1.75,.36),(1.75,.375),(.02,-.085)]),({BL-.3},[(.02,-.13),(1.7,.02),(1.7,.035),(.02,-.115)])],exact=true)', 'cloth:8', 'sailcloth') if q % 2 == 0 else P_(f'loft([({BL*.55},[(.02,-.10),(1.75,.26),(1.75,.275),(.02,-.085)]),({BL-.3},[(.02,-.13),(1.7,.02),(1.7,.035),(.02,-.115)])],exact=true)', 'cloth:8', 'sailcloth')
mill = K
# ============================================================ KHÁN GIẢ: mã màu = vùng (1 áo 2 quần 3 da 4 mũ/tóc 5 giày 6 tay áo trái 7 tay áo phải 8/9 bàn tay)
K = Kit(15)
def person(name, hat, skirt, arms, h=1.0):
    K.group(name); c = lambda n: f'cloth.s:{n}'
    K.rings(c(1), [(.88, .165, .115), (1.02, .15, .105), (1.25, .185, .12, 0, .005), (1.42, .195, .105), (1.5, .09, .07)], 6, kind='torso', sm=130)
    if skirt: K.rings(c(2), [(.32, .25, .22), (.62, .2, .18), (.92, .155, .12)], 6, kind='skirt', sm=70)
    else: K.rings(c(2), [(.78, .172, .125), (.95, .16, .118)], 6, kind='hips', sm=70)
    for s in (-1, 1): K.rings(c(2 if not skirt else 3), [(.06, .055, .06, s * .11, 0), (.84, .085, .095, s * .085, 0)], 4, kind='leg', sm=70); K.box(c(5), (s * .11, -.05, .045), (.095, .26, .09), kind='shoe')
    K.rings(c(3), [(1.47, .055, .057), (1.58, .08, .09, 0, -.01), (1.68, .095, .11, 0, -.01), (1.77, .075, .09)], 6, kind='head', sm=130)
    if hat == 0: K.rings(c(4), [(1.70, .17, .18), (1.72, .16, .17), (1.725, .1, .11), (1.82, .092, .1)], 6, kind='hat', sm=30)
    elif hat == 1: K.rings(c(4), [(1.60, .1, .085, 0, .04), (1.7, .115, .12, 0, .02), (1.8, .08, .09, 0, .01)], 6, kind='hair', sm=80)
    else: K.rings(c(4), [(1.70, .105, .125, 0, -.01), (1.8, .085, .095)], 6, kind='cap', sm=40); K.box(c(4), (0, -.15, 1.71), (.15, .12, .02), kind='peak')
    for s, a in zip((-1, 1), arms):
        r = math.radians(a); sh = (s * .2, 0, 1.42); el = (sh[0] + s * .27 * cos(r), -.05, 1.42 + .27 * sin(r)); ha = (el[0] + s * .08 * cos(r), -.12, el[2] + .27 * (1 if a > -20 else .45)); k = 6 if s < 0 else 7
        K.sweep(c(k), [sh, el, ha], .046, 4, kind='arm', up=(0, 1, 0), scales=[1.15, .95, .7]); K.box(c(k + 2), (ha[0], ha[1], ha[2] + .05), (.055, .035, .1), kind='hand')
person('person0', 0, False, (35, 50)); person('person1', 1, True, (20, -40)); person('person2', 2, False, (-50, 60))
people = K
if __name__ == '__main__': bridge.save('bridge'); props.save('props'); mill.save('mill'); people.save('people')
