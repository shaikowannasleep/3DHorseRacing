"""Trang trại: chuồng lớn 14x34 m (có lối giữa), kho yên cương, nhà đá, máng nước, rơm, xe kéo, hàng rào, cổng, đèn."""
import math
from kit import Kit
sin, cos, pi = math.sin, math.cos, math.pi

# ============================================================ CHUỒNG LỚN
K = Kit(7); K.group('barn')
W, H0, EAVE = 7.0, 17.0, 3.9; TAN = math.tan(math.radians(40)); BAY = 4.25; AX = 2.5; RIDGE = EAVE + W * TAN
roofz = lambda x: EAVE + (W - abs(x)) * TAN
GREY, BEAM, STONE, IRON, RED = 'wood_grey', 'wood_beam', 'stone', 'iron', 'paint_red'
bays = [-H0 + i * BAY for i in range(9)]
def stones(a, b, skip=(), h=.55, t=.46):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); dx, dy = (b[0] - a[0]) / L, (b[1] - a[1]) / L; yaw = math.degrees(math.atan2(dy, dx)); u = -t / 2
    while u < L + t / 2 - .05:
        v = min(L + t / 2, u + K.u(.5, 1.0)); v = L + t / 2 if L + t / 2 - v < .3 else v
        for q0, q1 in skip:
            if u < q0 < v: v = q0
            if q0 - .01 <= u < q1: u = q1; v = min(L + t / 2, u + K.u(.5, .9))
        m, l = (u + v) / 2, v - u - .012
        if l > .06:
            hh, tt = h + K.j(.03), t + K.j(.035); c = .035; x, z = l / 2, hh / 2
            K.raw(STONE + '.w', f'extrude2d([({-tt/2:.3f},0),({tt/2:.3f},0),({tt/2:.3f},{hh-c:.3f}),({tt/2-c:.3f},{hh:.3f}),({-tt/2+c:.3f},{hh:.3f}),({-tt/2:.3f},{hh-c:.3f})],{-x:.3f},{x:.3f}) | rot(90,0,90) | rot(0,0,{yaw + K.j(.6):.3f}) | move({a[0]+dx*m:.3f},{a[1]+dy*m:.3f},{-.02:.3f})', 'stone')
        u = v
DW = 2.2                                                     # nửa bề rộng cửa chính
SD = [(b + .55, b + 1.9) for b in bays[1:8]]; SW = [(b + 2.35, b + 3.75) for b in bays[1:8]]   # cửa ô + cửa sổ song sắt phía sân (-X)
stones((-W, -H0), (W, -H0), [(W - DW - .05, W + DW + .05)]); stones((W, -H0), (W, H0)); stones((W, H0), (-W, H0), [(W - DW - .05, W + DW + .05)])
stones((-W, H0), (-W, -H0), sorted((-(q1) + H0, -(q0) + H0) for q0, q1 in SD))
# dầm chân + khung cột
for x in (-W, W):
    for i in range(8):
        a, b = bays[i], bays[i + 1]
        if x < 0 and i > 0: K.beam(BEAM, (x, a, .62), (x, SD[i-1][0], .62), .2, .16); K.beam(BEAM, (x, SD[i-1][1], .62), (x, b, .62), .2, .16)
        else: K.beam(BEAM, (x, a, .62), (x, b, .62), .2, .16)
        K.beam(BEAM, (x, a + .01, EAVE - .1), (x, b - .01, EAVE - .1), .2, .22, ch=.02)
for i, y in enumerate(bays):
    for x in (-W + .12, W - .12): K.beam(BEAM, (x, y * .992, .5), (x, y * .992, EAVE - .1), .24, .24, ch=.025)
    for sg in (-1, 1):
        x = sg * AX; yy = y * .992
        K.beam(BEAM, (x, yy, 0), (x + K.j(.01), yy, roofz(AX) - .2), .26, .26, ch=.03, kind='post')
        K.rings(STONE + '.w', [(-.05, .27), (.16, .25), (.2, .2)], 8, (x, yy), 'padstone', 0)
        K.beam(BEAM, (sg * W, yy, 3.42), (sg * (AX - .12), yy, 3.42), .2, .26, ch=.025, kind='tie')
        K.beam(BEAM, (x + sg * .1, yy, 2.45), (sg * (AX + 1.0), yy, 3.32), .11, .14, kind='brace')
        # vì kèo
        K.beam(BEAM, (sg * (W + 1.15), yy, roofz(W + 1.15) - .2), (0, yy, RIDGE - .2), .16, .24, ch=.02, kind='rafter')
        K.beam(BEAM, (x - sg * .1, yy, 6.1), (sg * 1.1, yy, 7.32), .11, .14, kind='brace')
        K.beam(BEAM, (sg * .06, yy, 7.75), (sg * 1.25, yy, roofz(1.25) - .33), .1, .13, kind='strut')
        if i < 8:
            K.beam(BEAM, (x, y + .02, roofz(AX) - .22), (x, bays[i+1] - .02, roofz(AX) - .22), .18, .24, ch=.02, kind='purlin')
            K.beam(BEAM, (x, y + .02, 3.42), (x, bays[i+1] - .02, 3.42), .18, .24, ch=.02, kind='plate')
            for e in (0, 1): yy2 = y * .992 if not e else bays[i+1] * .992; K.beam(BEAM, (x, yy2 + (.1 if not e else -.1), 2.5), (x, yy2 + (.95 if not e else -.95), 3.32), .1, .13, kind='brace', det=True)
    K.beam(BEAM, (-AX, yy, 7.42), (AX, yy, 7.42), .18, .26, ch=.025, kind='collar')
    K.beam(BEAM, (0, yy, 7.5), (0, yy, RIDGE - .25), .18, .18, ch=.02, kind='king')
    if 0 < i < 8: K.beam(BEAM, (-AX, yy, 4.55), (AX, yy, 4.55), .18, .22, ch=.025, kind='tie')
K.beam(BEAM, (0, -H0 - 1.75, RIDGE - .28), (0, H0 + .9, RIDGE - .28), .16, .26, kind='ridge')
# rui nhỏ + đòn tay
for i in range(8):
    for k in range(1, 5):
        y = bays[i] + k * BAY / 5 + K.j(.02)
        for sg in (-1, 1): K.beam(BEAM, (sg * (W + 1.2), y, roofz(W + 1.2) - .15), (sg * .02, y, RIDGE - .16), .08, .14, kind='rafter')
for sg in (-1, 1):
    for q in (-1.1, .6, 2.1, 3.3, 5.6): x = W - q; K.beam(BEAM, (sg * x, -H0 - .8, roofz(x) - .055), (sg * x, H0 + .8, roofz(x) - .055), .1, .06, roll=0, kind='purlin')
    K.roof('shingle.e', sg * (W + 1.28), roofz(W + 1.28), sg * .02, RIDGE + .03, -H0 - .95, H0 + .95, ex=.44, seg=8.5)
    for y in (-H0 - .97, H0 + .97): K.beam(GREY, (sg * (W + 1.3), y, roofz(W + 1.3) - .07), (0, y, RIDGE - .05), .04, .24, kind='barge')
    K.beam(GREY, (sg * .11, -H0 - 1, RIDGE + .06), (sg * .11, H0 + 1, RIDGE + .06), .26, .03, roll=sg * 40, kind='ridgecap')
for y in (-H0 - 1.72,): K.roof('shingle.e', -.9, RIDGE - .7, 0, RIDGE + .05, y, -H0 - .9, seg=2); K.roof('shingle.e', .9, RIDGE - .7, 0, RIDGE + .05, y, -H0 - .9, seg=2)
# ván tường
fl = lambda _: EAVE - .02
gable = lambda u: roofz(u - W) - .1
K.boards(GREY, (-W, -H0 - .05), (W, -H0 - .05), gable, [(W - DW, W + DW, -1, 3.95), (W - .85, W + .85, 5.0, 6.95)], bot=.56)
K.boards(GREY, (W + .05, -H0), (W + .05, H0), fl, [(b + H0 + 1.6, b + H0 + 2.6, 1.7, 2.5) for b in bays[0:8:1]], bot=.56)
K.boards(GREY, (W, H0 + .05), (-W, H0 + .05), gable, [(W - DW, W + DW, -1, 3.95)], bot=.56, gap=.012)
K.boards(GREY, (-W - .05, H0), (-W - .05, -H0), fl, [(-q1 + H0, -q0 + H0, -1, 2.35) for q0, q1 in SD] + [(-q1 + H0, -q0 + H0, 1.35, 2.35) for q0, q1 in SW], bot=.56)
def grille(a, b, z0, z1, n, det=False, r=.012, frame=True):
    if frame:
        for z in (z0, z1): K.beam(IRON, (*a, z), (*b, z), .035, .035, det=det)
    for i in range(n): q = (i + .5) / n; x, y = a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q; K.rod(IRON, (x, y, z0), (x, y, z1), r, 4, det=True)
def zdoor(mat, o, yaw, w, z0, z1, t=.035, trim=BEAM, z=True, n=5, face=1):
    """Cánh ván: n ván đứng + đố ngang + chéo. o = góc bản lề (x,y), rộng w theo yaw."""
    c, s = cos(math.radians(yaw)), sin(math.radians(yaw)); P = lambda u, k: (o[0] + c * u + s * k * face, o[1] + s * u - c * k * face)
    for i in range(n): K.panel(mat, [(i * w / n + .003, z0 + K.j(.006)), ((i + 1) * w / n - .003, z0 + K.j(.006)), ((i + 1) * w / n - .003, z1), (i * w / n + .003, z1)], t, (*o, 0), yaw, 'leaf')
    q = t / 2 + .015; rr = [z0 + .14, z1 - .14] + ([(z0 + z1) / 2] if z1 - z0 > 3 else [])
    for r in rr: K.beam(trim, (*P(.02, q), r), (*P(w - .02, q), r), .03, .13, kind='rail')
    rr.sort()
    if z:
        for a, b in zip(rr, rr[1:]): K.beam(trim, (*P(.1, q), a + .06), (*P(w - .1, q), b - .06), .028, .11, kind='zbrace')
# cửa ô phía sân: nửa dưới đóng, nửa trên mở áp tường
for k, (q0, q1) in enumerate(SD):
    x = -W - .06
    for y in (q0 - .06, q1 + .06): K.beam(BEAM, (x, y, 0), (x, y, 2.45), .14, .14, kind='jamb')
    K.beam(BEAM, (x, q0 - .2, 2.45), (x, q1 + .2, 2.45), .15, .17, kind='lintel')
    zdoor(RED, (x, q1), -90 + (K.u(3, 9) if k in (2, 5) else 0), q1 - q0 - .01, .06, 1.28, face=1)
    a = -90 + 165 + K.j(8); zdoor(RED, (x - .08, q1 + .02), 90 + K.u(4, 16), q1 - q0, 1.33, 2.33, face=-1)
    for z in (.25, 1.1): K.beam(IRON, (x - .055, q1 - .02, z), (x - .055, q1 - .55, z), .012, .05, det=True, kind='strap')
for q0, q1 in SW:
    x = -W - .07; grille((x, q0), (x, q1), 1.37, 2.33, 8)
    for y in (q0 - .05, q1 + .05): K.beam(BEAM, (x, y, 1.28), (x, y, 2.42), .1, .1, kind='jamb')
    for z in (1.31, 2.4): K.beam(BEAM, (x - .02, q0 - .12, z), (x - .02, q1 + .12, z), .15, .08, kind='sill')
for b in bays[:8]:                                           # cửa sổ kính phía +X
    y0, y1, x = b + 1.6, b + 2.6, W + .06
    for y in (y0, y1, (y0 + y1) / 2): K.beam(BEAM, (x, y, 1.66), (x, y, 2.54), .07, .07 if y != (y0 + y1) / 2 else .035)
    for z in (1.68, 2.1, 2.52): K.beam(BEAM, (x, y0 - .05, z), (x, y1 + .05, z), .08, .07 if z != 2.1 else .035)
    K.box('glass', (W + .04, (y0 + y1) / 2, 2.1), (.008, 1, .84))
# cửa trượt chính (mở) + ray sắt; cửa sau khép hờ
for sg in (-1, 1): zdoor(RED, (sg * (DW + .06) + (0 if sg > 0 else -2.32), -H0 - .2), 0, 2.32, .08, 4.05, t=.045, n=8)
K.beam(IRON, (-4.75, -H0 - .2, 4.2), (4.75, -H0 - .2, 4.2), .03, .09, kind='track'); K.beam(BEAM, (-4.85, -H0 - .11, 4.22), (4.85, -H0 - .11, 4.22), .1, .2, kind='trackboard')
for x in (-4.3, -2.5, 2.5, 4.3): K.beam(IRON, (x, -H0 - .24, 3.75), (x, -H0 - .24, 4.3), .012, .06, yaw=0, det=True); K.rod(IRON, (x, -H0 - .25, 4.26), (x, -H0 - .15, 4.26), .06, 8, det=True)
K.beam(GREY, (-4.95, -H0 - .33, 4.42), (4.95, -H0 - .33, 4.42), .42, .03, roll=-24, kind='hood')
for sg in (-1, 1): zdoor(GREY, (sg * .07 + (0 if sg > 0 else -2.2), H0 + .14), 0, 2.2, .06, 4.02, t=.04, n=8, face=-1)
for x in (-DW - .08, DW + .08):
    for y in (-H0 - .02, H0 + .02): K.beam(BEAM, (x, y, 0), (x, y, 4.05), .2, .2, ch=.02, kind='jamb')
for y in (-H0 - .02, H0 + .02): K.beam(BEAM, (-DW - .3, y, 4.05), (DW + .3, y, 4.05), .22, .24, ch=.02, kind='lintel')
# cửa gác rơm + cần trục
for x in (-.9, .9): K.beam(BEAM, (x, -H0 - .1, 4.95), (x, -H0 - .1, 7.05), .12, .12)
for z in (4.95, 7.05): K.beam(BEAM, (-1.05, -H0 - .1, z), (1.05, -H0 - .1, z), .16, .13)
zdoor(RED, (-.93, -H0 - .14), 180 + 24, .84, 5.05, 6.95, n=4, face=-1); zdoor(RED, (.93, -H0 - .14), -31, .84, 5.05, 6.95, n=4)
K.beam(BEAM, (0, -H0 - 1.95, 8.35), (0, -H0 + 2.5, 8.35), .18, .24, ch=.02, kind='hoist'); K.beam(BEAM, (0, -H0 - .1, 7.3), (0, -H0 - 1.2, 8.24), .1, .12, kind='brace')
K.rod(IRON, (-.05, -H0 - 1.7, 8.0), (.05, -H0 - 1.7, 8.0), .13, 12, kind='pulley'); K.beam(IRON, (0, -H0 - 1.7, 7.95), (0, -H0 - 1.7, 8.25), .13, .03, yaw=0)
K.rod('rope', (.12, -H0 - 1.7, 8.0), (.12, -H0 - 1.7, 4.4), .016, 5, kind='rope'); K.rod('rope', (-.12, -H0 - 1.7, 8.0), (-.55, -H0 - .35, 1.3), .014, 5, kind='rope')
K.sweep(IRON, [(.12, -H0 - 1.7, 4.42), (.12, -H0 - 1.7, 4.28), (.17, -H0 - 1.7, 4.17), (.25, -H0 - 1.7, 4.17), (.29, -H0 - 1.7, 4.26)], .016, 5, kind='hook')
# tháp thông gió + chong chóng gió hình ngựa
for x in (-.55, .55):
    for y in (-.55, .55): K.beam(GREY, (x, y, RIDGE - .5), (x, y, RIDGE + 1.05), .1, .1)
for sg in (-1, 1):
    for k in range(5):
        z = RIDGE + .22 + k * .17; K.box(GREY, (0, sg * .55, z), (1.0, .15, .018), rx=sg * -38); K.box(GREY, (sg * .55, 0, z), (.15, 1.0, .018), ry=sg * 38)
K.box('wood_beam', (0, 0, RIDGE + .55), (.9, .9, 1.0)); K.raw('tin.w', f'loft([({RIDGE+1.02:.3f},[(-.85,-.85),(.85,-.85),(.85,.85),(-.85,.85)]),({RIDGE+1.08:.3f},[(-.85,-.85),(.85,-.85),(.85,.85),(-.85,.85)]),({RIDGE+1.75:.3f},[(-.06,-.06),(.06,-.06),(.06,.06),(-.06,.06)])],exact=true)', 'caproof')
K.rod(IRON, (0, 0, RIDGE + 1.7), (0, 0, RIDGE + 3.1), .018, 6); K.beam(IRON, (0, -.55, RIDGE + 2.35), (0, .55, RIDGE + 2.35), .02, .02); K.beam(IRON, (-.4, 0, RIDGE + 2.15), (.4, 0, RIDGE + 2.15), .02, .02)
HS = [(-.62, .30), (-.55, .20), (-.42, .27), (-.30, .16), (-.52, .02), (-.44, -.02), (-.22, .10), (.10, .10), (.34, -.04), (.55, .0), (.52, .04), (.36, .04), (.22, .20), (.24, .34), (.48, .30), (.62, .16), (.60, .32), (.40, .42), (.20, .42), (-.12, .42), (-.32, .60), (-.40, .60), (-.48, .52)]
K.panel(IRON, [(x, z + RIDGE + 2.5) for x, z in reversed(HS)] if sum((HS[i][0]*HS[(i+1) % len(HS)][1]-HS[(i+1) % len(HS)][0]*HS[i][1]) for i in range(len(HS))) < 0 else [(x, z + RIDGE + 2.5) for x, z in HS], .015, (0, 0, 0), 90, 'vane')

# ---- bên trong: ô ngựa hai bên lối đi
for sg in (-1, 1):
    x = sg * AX
    for i in range(1, 8):
        a, b = bays[i] + .14, bays[i + 1] - .14; d0, d1 = a + .35, a + 1.75      # cửa trượt vào ô
        for z in range(5): K.beam(BEAM, (x + K.j(.004), d1, .16 + z * .27), (x, b, .16 + z * .27), .045, .262, kind='stallboard')
        for z in range(5): K.beam(BEAM, (x + K.j(.004), a, .16 + z * .27), (x, d0, .16 + z * .27), .045, .262, kind='stallboard')
        K.beam(BEAM, (x, a, 1.42), (x, b, 1.42), .1, .07, kind='cap'); K.beam(BEAM, (x, a, 2.36), (x, b, 2.36), .1, .1, kind='cap')
        grille((x, d1), (x, b), 1.45, 2.32, 12, frame=False)
        op = 1.2 if (i * 2 + (sg > 0)) in (4, 9) else 0                    # vài cửa hé mở
        xx = x - sg * .09; zz = [(d0 - .06 + op, d1 + .06 + op)][0]
        for k in range(5): y0 = zz[0] + k * (zz[1] - zz[0]) / 5; K.box(RED, (xx, y0 + .15, .75), (.035, (zz[1] - zz[0]) / 5 - .006, 1.32), kind='leaf')
        for z in (.2, 1.3, 2.28): K.beam(BEAM, (xx - sg * .03, *([zz[0]]), z), (xx - sg * .03, zz[1], z), .035, .13, kind='rail')
        for y in (zz[0] + .04, zz[1] - .04): K.beam(BEAM, (xx, y, 1.38), (xx, y, 2.3), .05, .08, yaw=0)
        grille((xx, zz[0] + .08), (xx, zz[1] - .08), 1.42, 2.26, 8, frame=False)
        K.beam(IRON, (xx - sg * .06, zz[0] + .1, .95), (xx - sg * .06, zz[0] + .1, 1.2), .02, .035, yaw=0, det=True, kind='latch')
        K.beam(IRON, (xx, a, 2.47), (xx, b, 2.47), .03, .05, kind='track')
        if K.r.random() < .75: K.box('wood_grey', (x - sg * .055, d1 + .5, 1.42), (.02, .3, .13), kind='nameplate', det=True)
    for i in range(1, 9):                                                    # vách ngăn
        y = bays[i] * .992
        for z in range(7): K.beam(BEAM, (sg * (AX + .13), y + K.j(.004), .16 + z * .27), (sg * (W - .24), y, .16 + z * .27), .045, .262, kind='partition')
        K.beam(BEAM, (sg * (AX + .13), y, 2.02), (sg * (W - .24), y, 2.02), .1, .07, kind='cap')
    n = 11
    for i in range(n):                                                       # sàn gác
        xa = AX + .1 + i * (W - AX - .3) / n
        for y0, y1 in ((-H0 + .1, -4.3 + (i % 3) * 4.25), (-4.29 + (i % 3) * 4.25, H0 - .1)): K.box(BEAM, (sg * (xa + .19), (y0 + y1) / 2, 3.58 + K.j(.004)), ((W - AX - .3) / n - .008, y1 - y0, .035), kind='loft')
# nền: gạch đá cuội lối giữa, đất trong ô
def ground(mat, x0, x1, y0, y1, nx, ny, amp, z=.03, edge=.0, kind='floor'):
    G = [[(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * k / ny, z + amp * (sin(i * 2.3 + k * 1.7) * .5 + sin(k * 3.1 - i) * .5)) for i in range(nx + 1)] for k in range(ny + 1)]; K.sheet(mat, G, .12, kind)
ground('cobble.w', -2.38, 2.38, -H0 - .25, H0 + .1, 6, 34, .012, .0)
for sg in (-1, 1): ground('straw.w', *(sorted((sg * 2.44, sg * 6.8))), -H0 + .25, H0 - .25, 7, 40, .05, .05)
def mound(cx, cy, z, rx, ry, h, nx=7, ny=7, mat='straw.w', kind='heap', yaw=0, jit=.18):
    G = []; c, s = cos(yaw), sin(yaw)
    for k in range(ny + 1):
        r = []
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, k / ny * 2 - 1; q = max(0, 1 - u * u) * max(0, 1 - v * v); x, y = u * rx * math.sqrt(1 - v * v * .45), v * ry * math.sqrt(1 - u * u * .45)
            r.append((cx + c * x - s * y, cy + s * x + c * y, z + h * q ** .7 * (1 + K.j(jit)) - .02))
        G.append(r)
    K.sheet(mat, G, .03, kind, sm=60)
for sg in (-1, 1):                                                           # rơm vương mép lối đi
    for i in range(9): mound(sg * K.u(1.75, 2.1), -H0 + 1.5 + i * 3.9 + K.j(.8), .0, K.u(.35, .6), K.u(.9, 1.9), K.u(.05, .12), 5, 6)
mound(4.7, -14.9, .05, 1.9, 1.7, .9, 9, 9)
def bale(o, c, yaw=0, l=1.05, w=.48, h=.4, tilt=0):
    e = lambda b, ch: f'extrude2d([({-w/2+ch:.3f},{-h/2:.3f}),({w/2-ch:.3f},{-h/2:.3f}),({w/2:.3f},{-h/2+ch:.3f}),({w/2:.3f},{h/2-ch:.3f}),({w/2-ch:.3f},{h/2:.3f}),({-w/2+ch:.3f},{h/2:.3f}),({-w/2:.3f},{h/2-ch:.3f}),({-w/2:.3f},{-h/2+ch:.3f})],{-b/2:.3f},{b/2:.3f}) | rot(90,0,90)'
    T = f' | rot({tilt:.2f},0,0) | rot(0,0,{yaw:.2f}) | move({c[0]:.3f},{c[1]:.3f},{c[2]:.3f})'
    o.raw('bale.b', e(l, .035) + T, 'bale')
for sg in (-1, 1):                                                           # kiện rơm trên gác + ô đầu
    for b in range(1, 8):
        for r in range(2 if (b + (sg > 0)) % 3 else 3):
            for q in range(3): bale(K, (sg * (3.1 + K.j(.04)), bays[b] + .75 + q * 1.1 + K.j(.03) + r * .1, 3.6 + .2 + r * .4), 90 + K.j(3))
    mound(sg * 4.9, -8 + sg * 3, 3.6, 1.3, 4.5, 1.3, 6, 10)
for r in range(4):
    for q in range(3 - (r > 2)): bale(K, (3.2 + q * 1.08 + r * .06, -13.2, .26 + r * .4), K.j(3)); 
    if r < 3:
        for q in range(3): bale(K, (3.2 + q * 1.08, -13.7, .26 + r * .4), K.j(3))
bale(K, (2.0, -10.2, .22), 78); bale(K, (1.95, -9.05, .22), 93); bale(K, (1.98, -9.6, .62), 86); bale(K, (-2.0, 3.6, .22), 95)
# đồ treo: dây cương, vòng cổ, thừng, yên, móng sắt, xô, chĩa
def loop(mat, c, rx, rz, r, n=9, drop=0, ax='y', kind='strap', flat=.35):
    P = [(rx * sin(2 * pi * i / n) * (1 - drop * max(0, cos(2 * pi * i / n))), -rz + rz * cos(2 * pi * i / n)) for i in range(n)]
    path = [((c[0] + K.j(.006), c[1] + u, c[2] + v) if ax == 'y' else (c[0] + u, c[1] + K.j(.006), c[2] + v)) for u, v in P]
    K.sweep(mat, path + [path[0]] if False else path, r, 4, kind, closed=True, flat=flat)
for i in range(1, 8):
    for sg in (-1, 1):
        if (i + (sg > 0)) % 2 == 0: continue
        x, y, z = sg * (AX - .16), bays[i] * .992, 2.05
        K.rod(IRON, (sg * (AX - .12), y, z), (sg * (AX - .3), y, z + .03), .012, 4)
        loop('leather', (x - sg * .04, y, z), .10, .33, .016, 9); loop('leather', (x - sg * .07, y + .01, z), .07, .52, .011, 9, drop=.5); loop('leather', (x - sg * .02, y - .02, z), .13, .20, .014, 8)
        K.torus(IRON, (x - sg * .05, y + .06, z - .62), .035, .006, 'x', 8, 4, det=True)
    if i % 3 == 1:
        for sg in (-1, 1):
            for q in range(2): K.torus('rope', (sg * (AX - .2) , bays[i] * .992 + K.j(.02), 1.5 - q * .03), .17 + q * .012, .018, 'x', 11, 4, kind='coil')
def saddle(cx, cy, cz, sg, yaw=0):
    G = []
    for k in range(9):
        t = k / 8 * 2 - 1; r = []                                             # dọc lưng ngựa (theo y)
        for i in range(9):
            a = (i / 8 * 2 - 1); drop = abs(a) ** 1.7; r.append((cx + a * .27, cy + t * .24 * (1 + .1 * drop), cz + .07 * t * t + (.06 if t > .6 else 0) - drop * (.42 - .12 * abs(t))))
        G.append(r)
    K.sheet('leather', G, .025, 'saddle', 60)
    for s2 in (-1, 1): K.beam('leather', (cx + s2 * .30, cy - .02, cz - .3), (cx + s2 * .31, cy - .02, cz - .72), .03, .006, yaw=0); K.torus(IRON, (cx + s2 * .31, cy - .02, cz - .79), .06, .008, 'x', 8, 4)
for k in range(3):
    for z in (1.15, 2.05):
        y = -16.1 + k * 1.05; K.beam(BEAM, (-6.85, y, z), (-6.1, y, z), .12, .14, ch=.03, kind='saddlerack'); K.beam(BEAM, (-6.85, y, z - .4), (-6.3, y, z - .06), .06, .07)
        saddle(-6.4, y, z + .13, 1) if (k, z) != (1, 2.05) else None
for k in range(5): loop('leather', (-6.8, -16.6 + k * .8, 2.9), .1, .38, .014, 9)
def bucket(c, r=.16, h=.3, mat='wood_grey'):
    K.rings(mat, [(c[2], r * .85), (c[2] + h, r)], 12, c[:2], 'bucket', 40); K.rings('water', [(c[2] + h, r * .9), (c[2] + h + .004, r * .9)], 12, c[:2], 'fill', 0)
    for z in (.06, .22): K.torus(IRON, (c[0], c[1], c[2] + z), r * (.86 + z * .5) + .002, .008, 'z', 12, 4)
    K.sweep(IRON, [(c[0] - r, c[1], c[2] + h - .02), (c[0] - r * .8, c[1], c[2] + h + .13), (c[0], c[1], c[2] + h + .19), (c[0] + r * .8, c[1], c[2] + h + .13), (c[0] + r, c[1], c[2] + h - .02)], .006, 4)
bucket((1.9, -5.2, 0)); bucket((2.05, -4.75, 0)); bucket((-1.95, -12.0, 0)); bucket((-2.0, 8.8, 0)); bucket((3.6, -17.9, 0))
def fork(a, b, tines=3):
    K.rod('wood_beam', a, b, .017, 5, kind='handle'); L, p, y = K._dir(a, b); d = [(a[i] - b[i]) / L for i in range(3)]
    for k in range(tines): q = (k - (tines - 1) / 2) * .07; K.rod(IRON, (a[0], a[1] + q * .4, a[2]), (a[0] + d[0] * .3, a[1] + q + d[1] * .3, a[2] + d[2] * .3), .006, 4)
fork((2.0, -12.1, .36), (2.36, -12.35, 1.75)); fork((-2.0, -4.4, .36), (-2.33, -4.6, 1.8)); fork((-2.0, 7.9, .36), (-2.34, 7.7, 1.7), 4)
# đèn bão treo dưới xà (vị trí ngọn lửa: LAMPS trong buildings.js)
def lantern(k, x, y, z, hang=0):
    if hang: k.rod(IRON, (x, y, z + .42), (x, y, z + hang), .006, 4)
    k.rings(IRON, [(z, .085), (z + .035, .085), (z + .05, .06), (z + .06, .06)], 10, (x, y), 'lampbase', 30); k.rings('lampglass', [(z + .06, .05), (z + .12, .072), (z + .2, .06), (z + .25, .042)], 10, (x, y), 'lampglass', 60)
    k.rings(IRON, [(z + .25, .05), (z + .27, .075), (z + .31, .04), (z + .34, .045), (z + .36, .02)], 10, (x, y), 'lampcap', 30)
    for a in range(4): q = a * pi / 2 + .4; k.rod(IRON, (x + .08 * cos(q), y + .08 * sin(q), z + .03), (x + .062 * cos(q), y + .062 * sin(q), z + .27), .004, 4)
    k.sweep(IRON, [(x - .08, y, z + .2), (x - .085, y, z + .34), (x, y, z + .43), (x + .085, y, z + .34), (x + .08, y, z + .2)], .005, 4)
for i in (1, 3, 5, 7): lantern(K, 0, bays[i] * .992, 3.55, .95)
for sg in (-1, 1): K.sweep(IRON, [(sg * 2.75, -H0 - .1, 3.3), (sg * 2.75, -H0 - .55, 3.42), (sg * 2.75, -H0 - .7, 3.32)], .016, 5); lantern(K, sg * 2.75, -H0 - .68, 2.86)
barn = K

# ============================================================ KHO YÊN CƯƠNG 6x9
K = Kit(21); K.group('tackbarn'); W2, L2, E2 = 3.0, 4.5, 2.7; T2 = math.tan(math.radians(34)); rz = lambda x: E2 + (W2 - abs(x)) * T2
stn = stones
for a, b, s_ in (((-W2, -L2), (W2, -L2), [(W2 - .75, W2 + .75)]), ((W2, -L2), (W2, L2), []), ((W2, L2), (-W2, L2), []), ((-W2, L2), (-W2, -L2), [])): stones(a, b, s_, .4, .36)
g2 = lambda u: rz(u - W2) - .06
K.boards(RED, (-W2, -L2 - .04), (W2, -L2 - .04), g2, [(W2 - .7, W2 + .7, -1, 2.2)], bot=.4); K.boards(RED, (W2, L2 + .04), (-W2, L2 + .04), g2, bot=.4)
K.boards(RED, (W2 + .04, -L2), (W2 + .04, L2), lambda _: E2, [(3.6, 4.8, 1.2, 2.0)], bot=.4); K.boards(RED, (-W2 - .04, L2), (-W2 - .04, -L2), lambda _: E2, [(1.6, 2.8, 1.2, 2.0), (6, 7.2, 1.2, 2.0)], bot=.4)
for x in (-W2, W2):
    for y in (-L2, L2): K.beam('paint_white', (x * 1.03, y * 1.02, .4), (x * 1.03, y * 1.02, E2), .16, .16)
    K.beam(BEAM, (x, -L2, E2 - .05), (x, L2, E2 - .05), .14, .16)
for i in range(8):
    y = -L2 - .3 + i * (2 * L2 + .6) / 7
    for sg in (-1, 1): K.beam(BEAM, (sg * (W2 + .5), y, rz(W2 + .5) - .09), (0, y, rz(0) - .09), .07, .12)
for sg in (-1, 1):
    L = (W2 + .6) / cos(math.radians(34))
    for k in range(5): y = -L2 - .5 + (k + .5) * (2 * L2 + 1) / 5; x = (W2 + .6) / 2; K.box('tin', (sg * x, y, rz(x) + .02 + K.j(.006)), (L, (2 * L2 + 1) / 5 + .05, .02), ry=sg * 34 + K.j(.25), rz=K.j(.3), kind='tinsheet')
    for y in (-L2 - .5, L2 + .5): K.beam('paint_white', (sg * (W2 + .6), y, rz(W2 + .6) - .07), (0, y, rz(0) - .05), .035, .18)
K.beam('tin', (0, -L2 - .52, rz(0) + .05), (0, L2 + .52, rz(0) + .05), .3, .03)
zdoor(BEAM, (-.7, -L2 - .06), -68, 1.4, .05, 2.15, n=6, trim=GREY)
for x in (-.76, .76): K.beam('paint_white', (x, -L2 - .06, 0), (x, -L2 - .06, 2.3), .12, .08)
K.beam('paint_white', (-.95, -L2 - .06, 2.28), (.95, -L2 - .06, 2.28), .1, .15)
def window(x, y, w, z0, z1, yaw, trim='paint_white', shutters=None, d=.05):
    c, s = cos(math.radians(yaw)), sin(math.radians(yaw)); P = lambda u, k: (x + c * u + s * k, y + s * u - c * k)
    for u in (-w / 2, w / 2, 0): K.beam(trim, (*P(u, d), z0), (*P(u, d), z1), .1 if u else .04, .08, yaw=yaw + 90)
    for z in (z0, z1, (z0 + z1) / 2): K.beam(trim, (*P(-w / 2 - .07, d), z), (*P(w / 2 + .07, d), z), .08, .1 if z in (z0, z1) else .04)
    K.box(trim, (*P(0, d + .06), z0 - .07), (w + .3, .16, .05), rz=yaw); K.box('glass', (*P(0, d - .04), (z0 + z1) / 2), (w, .01, z1 - z0), rz=yaw)
    if shutters:
        for sg in (-1, 1):
            for q in range(3): K.box(shutters, (*P(sg * (w / 2 + .12 + w / 12 + q * w / 6), d + .02), (z0 + z1) / 2), (w / 6 - .008, .03, z1 - z0), rz=yaw)
            for z in (z0 + .15, z1 - .15): K.box(shutters, (*P(sg * (w / 2 + .12 + w / 4), d + .05), z), (w / 2 - .05, .025, .09), rz=yaw)
window(W2 + .04, -L2 + 4.2, 1.2, 1.2, 2.0, 90); window(-W2 - .04, L2 - 2.2, 1.2, 1.2, 2.0, -90); window(-W2 - .04, L2 - 6.6, 1.2, 1.2, 2.0, -90)
for k in range(4): K.torus(IRON, (-W2 - .1, -L2 + 4.1 + k * .28, 1.65), .06, .012, 'x', 8, 4)
tack = K

# ============================================================ NHÀ ĐÁ
K = Kit(33); K.group('house'); X, Y, E3 = 5.6, 4.2, 5.2; T3 = math.tan(math.radians(44)); hz = lambda y: E3 + (Y - abs(y)) * T3   # nóc theo trục X
def wall(a, b, z0, z1, holes, t=.5, mat='stone.w'):
    """Tường đá có lỗ cửa: ghép từ các khối quanh lỗ."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); yaw = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); hs = [[(h[0], h[2]), (h[1], h[2]), (h[1], h[3]), (h[0], h[3])] for h in holes]
    K.panel(mat, [(0, z0), (L, z0), (L, z1), (0, z1)], t, (*a, 0), yaw, 'wall', holes=hs or None)
wf = [(1.2, 2.4, 1.0, 2.3), (4.9, 6.1, .02, 2.25), (8.6, 9.8, 1.0, 2.3), (1.2, 2.4, 3.6, 4.7), (5.0, 6.0, 3.6, 4.7), (8.6, 9.8, 3.6, 4.7)]
wall((-X, -Y + .25), (X, -Y + .25), -.4, E3, wf); wb = [(2.2, 3.4, 1.0, 2.3), (7.6, 8.8, 1.0, 2.3), (4.9, 6.1, 3.6, 4.7)]; wall((X, Y - .25), (-X, Y - .25), -.4, E3, wb)
ws = [(1.4, 2.6, 1.0, 2.3), (5.0, 6.2, 1.0, 2.3), (3.2, 4.4, 3.6, 4.7)]
for sg in (1, -1):
    a, b = ((X - .25, -Y + .5), (X - .25, Y - .5)) if sg > 0 else ((-X + .25, Y - .5), (-X + .25, -Y + .5)); wall(a, b, -.4, E3, [(h[0] - .1, h[1] - .1, h[2], h[3]) for h in ws])
    o = (sg * (X - .04), -Y if sg > 0 else Y); e = (sg * (X - .04), Y if sg > 0 else -Y); K.boards(GREY, o, e, lambda u: hz(u - Y) - .06, bot=E3 - .1, w=(.2, .28), t=.04)
    for h in ws: m = (h[0] + h[1]) / 2 - .1 - Y + .5; window(sg * (X - .02), sg * m, 1.05, h[2] + .06, h[3] - .06, 90 * sg, shutters='paint_green')
    K.beam(BEAM, (sg * (X - .02), -Y, E3), (sg * (X - .02), Y, E3), .16, .24)
for q, h in enumerate(wf):
    m = (h[0] + h[1]) / 2 - X
    if q != 1: window(m, -Y + .02, h[1] - h[0] - .12, h[2] + .06, h[3] - .06, 0, shutters='paint_green'); K.box('ashlar.w', (m, -Y + .03, h[3] + .13), (h[1] - h[0] + .4, .12, .24))
for h in wb: m = X - (h[0] + h[1]) / 2; window(m, Y - .02, 1.08, h[2] + .06, h[3] - .06, 180, shutters='paint_green')
zdoor('paint_green', (-.6, -Y + .1), 0, 1.2, .1, 2.2, n=6, trim='paint_green', z=False); K.box('ashlar.w', (0, -Y - .35, .02), (1.9, .9, .16)); K.box('ashlar.w', (0, -Y - .75, -.06), (2.5, .9, .14))
for x in (-X, X):
    for y in (-Y, Y):
        for k in range(12): lx, ly = (.62, .36) if k % 2 else (.36, .62); K.box('ashlar.w', (x - math.copysign(lx / 2 - .035, x), y - math.copysign(ly / 2 - .035, y), .2 + k * .43), (lx, ly, .42), kind='quoin')
for sg in (-1, 1): K.roof('shingle.e', 0, 0, 1, 1, 0, .1) if False else None
def roofx(y0, z0, y1, z1, x0, x1, **k):                                       # mái có nóc theo trục X: dựng theo Y rồi xoay 90 độ
    n0 = len(K.out); K.roof('shingle.e', y0, z0, y1, z1, x0, x1, **k)
    for i in range(n0, len(K.out)): K.out[i] = K.out[i].replace(' | flat()', ' | rot(0,0,-90) | flat()')
for sg in (-1, 1):
    roofx(sg * (Y + .6), hz(Y + .6), 0, hz(0) + .02, -X - .5, X + .5, seg=4)
    for i in range(12): x = -X - .4 + i * (2 * X + .8) / 11; K.beam(BEAM, (x, sg * (Y + .52), hz(Y + .52) - .11), (x, 0, hz(0) - .11), .08, .13)
    for x in (-X - .5, X + .5): K.beam('paint_white', (x, sg * (Y + .6), hz(Y + .6) - .08), (x, 0, hz(0) - .06), .04, .2)
    K.beam('shingle', (-X - .5, sg * .1, hz(0) + .05), (X + .5, sg * .1, hz(0) + .05), .24, .03, roll=sg * 44)
for x, y in ((X - 1.2, .5), (-X + 1.1, -.4)):
    K.box('stone.w', (x, y, hz(0) - .3), (1.0, .8, 3.4)); K.box('ashlar.w', (x, y, hz(0) + 1.42), (1.2, 1.0, .16))
    for d in (-.22, .22): K.rings('plaster', [(hz(0) + 1.5, .15), (hz(0) + 1.95, .12)], 8, (x + d, y), 'pot', 40)
# hiên gỗ trước nhà
for i in range(6): x = -4.6 + i * 9.2 / 5; K.beam('paint_white', (x, -Y - 2.2, .1), (x, -Y - 2.2, 2.6), .14, .14, ch=.02); K.beam(BEAM, (x, -Y - 2.55, 2.62), (x, -Y, 3.25), .08, .14); [K.beam('paint_white', (x, -Y - 2.2, 2.2), (x + s * .4, -Y - 2.2, 2.56), .06, .08) for s in (-1, 1) if abs(x + s * .4) < 4.7]
K.beam('paint_white', (-4.75, -Y - 2.2, 2.6), (4.75, -Y - 2.2, 2.6), .14, .16); roofx(-Y - 2.75, 2.62, -Y + .02, 3.36, -4.95, 4.95, seg=4)
for i in range(16): K.box(GREY, (0, -Y - 2.2 + i * .145, .1 + K.j(.003)), (9.5, .138, .04), kind='deck')
for x in (-4.6, 0, 4.6): K.box('stone.w', (x, -Y - 1.2, -.05), (.4, 2.2, .26))
for i in range(5):
    if i == 2: continue
    x0 = -4.6 + i * 9.2 / 5
    for z in (.45, .95): K.beam('paint_white', (x0, -Y - 2.2, z), (x0 + 1.84, -Y - 2.2, z), .05, .08)
    for q in range(8): x = x0 + (q + .5) * 1.84 / 8; K.beam('paint_white', (x, -Y - 2.2, .45), (x, -Y - 2.2, .95), .035, .035, yaw=0, det=True)
lantern(K, .95, -Y - .35, 2.0, 1.0)
house = K

# ============================================================ ĐỒ RỜI
P = Kit(5); K = P
K.group('trough')
for y in (-.36, .36): K.beam('ashlar.w', (-1.3, y, .32), (1.3, y, .32), .14, .5, ch=.03)
for x in (-1.24, 1.24): K.beam('ashlar.w', (x, -.3, .32), (x, .3, .32), .14, .5, ch=.03)
K.box('ashlar.w', (0, 0, .12), (2.4, .62, .1)); K.box('water', (0, 0, .5), (2.36, .6, .01))
for x in (-.9, .9): K.box('ashlar.w', (x, 0, .03), (.35, .95, .16))
K.beam(IRON, (1.55, 0, 0), (1.55, 0, 1.15), .09, .09, ch=.02, yaw=0); K.rings(IRON, [(1.1, .08), (1.2, .1), (1.28, .05)], 8, (1.55, 0)); K.sweep(IRON, [(1.55, 0, .95), (1.3, 0, .97), (1.15, 0, .9), (1.12, 0, .8)], .03, 6); K.sweep(IRON, [(1.6, 0, 1.15), (1.85, 0, 1.2), (1.95, 0, 1.0), (1.97, 0, .6)], .015, 5)
K.group('bale'); bale(K, (0, 0, .2))
K.group('roundbale'); R = .75
K.raw('bale.r', f'loft([({-.6},{ "["+",".join(f"({(R-.05)*cos(2*pi*i/20):.3f},{(R-.05)*sin(2*pi*i/20):.3f})" for i in range(20))+"]" }),(-.55,{ "["+",".join(f"({R*cos(2*pi*i/20):.3f},{R*sin(2*pi*i/20)*(.98):.3f})" for i in range(20))+"]" }),(.55,{ "["+",".join(f"({R*cos(2*pi*i/20):.3f},{R*sin(2*pi*i/20)*(.98):.3f})" for i in range(20))+"]" }),(.6,{ "["+",".join(f"({(R-.05)*cos(2*pi*i/20):.3f},{(R-.05)*sin(2*pi*i/20):.3f})" for i in range(20))+"]" })],exact=true) | rot(0,90,0) | move(0,0,.72)', 'bale', 60)
for q in (-.4, -.13, .13, .4): K.torus('rope', (q, 0, .72), R - .004, .012, 'x', 20, 4, det=True)
K.group('cart')                                                               # xe kéo hai bánh, càng chống đất
def wheel(cx, y, z, R, n=10):
    K.torus('wood_beam', (cx, y, z), R - .045, .05, 'x', 24, 4); K.rod(IRON, (cx - .035, y, z), (cx + .035, y, z), R + .006, 28) if False else K.torus(IRON, (cx, y, z), R, .022, 'x', 24, 4)
    K.rod('wood_beam', (cx - .14, y, z), (cx + .14, y, z), .1, 10); K.rod(IRON, (cx - .16, y, z), (cx + .16, y, z), .035, 8)
    for i in range(n): a = 2 * pi * i / n + .1; K.beam('wood_beam', (cx, y + .08 * cos(a), z + .08 * sin(a)), (cx, y + (R - .06) * cos(a), z + (R - .06) * sin(a)), .035, .055, kind='spoke')
for x in (-.88, .88): wheel(x, .1, .68, .68, 12)
K.rod(IRON, (-1.0, .1, .68), (1.0, .1, .68), .03, 6)
for i in range(7): K.box(GREY, (-.6 + i * .2, .1, .8), (.192, 2.4, .035), kind='bed')
for x in (-.6, .6): K.beam('wood_beam', (x, 1.25, .74), (x, -3.3, .62), .08, .1, kind='shaft')
for x in (-.72, .72):
    for z in (.95, 1.14, 1.33): K.beam(GREY, (x, -1.08, z), (x, 1.28, z), .03, .17)
    for y in (-1.0, .1, 1.2): K.beam('wood_beam', (x + math.copysign(.035, x), y, .72), (x + math.copysign(.06, x), y, 1.5), .06, .06, yaw=0)
for z in (.95, 1.14, 1.33): K.beam(GREY, (-.7, -1.08, z), (.7, -1.08, z), .03, .17)
K.beam('wood_beam', (0, -1.3, .74), (0, -1.45, 0), .07, .07, yaw=0); mound(0, .1, .78, .69, 1.12, .8, 8, 10, jit=.05)
K.group('fence')                                                              # đoạn rào 3 m dọc trục X, cột ở x=0
K.raw(GREY + '.g', f'loft([(-.3,[(-.075,-.07),(.07,-.075),(.075,.07),(-.07,.075)]),(1.32,[(-.07,-.065),(.065,-.07),(.07,.065),(-.065,.07)]),(1.38,[(-.03,-.03),(.03,-.03),(.03,.03),(-.03,.03)])],exact=true)', 'post')
for z, d in ((.42, .02), (.82, -.015), (1.2, .01)): K.beam(GREY, (-.06, .085, z), (3.06, .085, z + d), .045, .15, ch=.012, roll=K.j(3))
K.beam(GREY, (1.5, .13, .1), (1.5, .13, 1.27), .04, .1, yaw=90)
K.group('fgate')                                                              # cổng nông trại 3.6 m, mở hé
for x in (0, 3.7): K.beam(BEAM, (x, 0, -.3), (x, 0, 1.65), .2, .2, ch=.03); K.rings(BEAM, [(1.65, .15), (1.75, .02)], 4, (x, 0), sm=0, rot=0)
for z in (.25, .47, .7, .95, 1.25): K.beam(GREY, (.14, 0, z), (3.55, 0, z), .04, .1)
for x in (.18, 3.5, 1.84): K.beam(GREY, (x, -.035, .18), (x, -.035, 1.32), .03, .1, yaw=90)
K.beam(GREY, (.2, .035, .25), (3.45, .035, 1.22), .03, .1)
for z in (.35, 1.2): K.beam(IRON, (.08, -.06, z), (.8, -.06, z), .012, .05)
K.group('lamppost')
K.beam(BEAM, (0, 0, -.3), (0, 0, 2.75), .15, .15, ch=.025); K.beam(BEAM, (-.1, 0, 2.6), (.75, 0, 2.6), .09, .11); K.beam(BEAM, (.05, 0, 2.15), (.5, 0, 2.55), .06, .07); K.rings('stone.w', [(-.1, .3), (.14, .26), (.2, .16)], 8, sm=0)
K.rod(IRON, (.62, 0, 2.56), (.62, 0, 2.4), .008, 4); lantern(K, .62, 0, 1.98)
props = K
if __name__ == '__main__':
    barn.save('barn'); tack.save('tackbarn'); house.save('house'); props.save('farm')
