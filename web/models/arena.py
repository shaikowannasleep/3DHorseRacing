"""Trường đua: cổng xuất phát 12 ô, lan can trắng, 3 cổng bão, vòm đích, khán đài 40 m, tháp trọng tài, cột cờ, Tháp Lửa."""
import math
from kit import Kit
sin, cos, pi = math.sin, math.cos, math.pi
IRON, STEEL, BEAM, GREY, WHITE, GREEN, ASH = 'iron', 'steel', 'wood_beam', 'wood_grey', 'paint_white', 'paint_green', 'ashlar.w'

# ============================================================ CỔNG XUẤT PHÁT (hướng chạy = -Y)
K = Kit(3); K.group('gate'); F, Bk = -2.0, 2.4                                # mép trước / sau
for j in range(13):
    x = 10.2 - 1.7 * j; big = j in (0, 12)
    for y in (F, .2, Bk): K.beam(STEEL + ':4', (x, y, 0.02), (x, y, 3.25), .1, .1, ch=.015, yaw=0, kind='post')
    for y in (F, Bk): K.box(IRON, (x, y, .02), (.26, .3, .03), kind='foot', det=True)
    for z in (.42, 2.22): K.beam(STEEL + ':4', (x, F, z), (x, Bk, z), .07, .07, kind='bar')
    for q in range(3):                                                       # nệm da nhồi, 3 tấm mỗi vách
        y0 = F + .07 + q * 1.44; P = [(y0, .5), (y0 + 1.4, .5), (y0 + 1.4, 2.14), (y0, 2.14)]
        for sg in (-1, 1):
            c = .035; K.raw('leather' + (':4' if 0 else ''), f'loft([(0,[({y0:.3f},.5),({y0+1.4:.3f},.5),({y0+1.4:.3f},2.14),({y0:.3f},2.14)]),(.05,[({y0:.3f},.5),({y0+1.4:.3f},.5),({y0+1.4:.3f},2.14),({y0:.3f},2.14)]),(.085,[({y0+.05:.3f},.55),({y0+1.35:.3f},.55),({y0+1.35:.3f},2.09),({y0+.05:.3f},2.09)])],exact=true) | rot(90,0,90)' + (' | rot(0,0,180) | move(0,%.3f,0)' % (2 * y0 + 1.4) if sg < 0 else '') + f' | move({x + sg*.005:.3f},0,0)', 'pad')
    K.box(GREY, (x, .3, .78), (.42, 1.6, .035), kind='step', det=True)
    K.beam(STEEL + ':4', (x, F, 3.2), (x, Bk, 3.2), .08, .1, kind='bar')
    K.beam(STEEL + ':4', (x, F, 2.75), (x, F + .5, 3.18), .05, .05, det=True)
for y in (F, Bk):
    for z in (2.72, 3.42): K.beam(STEEL, (-10.35, y, z), (10.35, y, z), .1, .1, kind='chord')
    for i in range(24): x = -10.2 + i * .85; K.beam(STEEL, (x, y, 2.75 if i % 2 else 3.4), (x + .85, y, 3.4 if i % 2 else 2.75), .045, .045, kind='web')
for i in range(12):                                                          # số ô, hai mặt
    x = 9.35 - 1.7 * i
    for y, r in ((F - .07, 0), (Bk + .07, 180)):
        K.box(WHITE, (x, y, 3.07), (.62, .03, .56), kind='plate')
for sg in (-1, 1):                                                           # bánh xe kéo + càng
    x = sg * 10.75
    for y in (-1.1, 1.5):
        K.rod('leather', (x - .13, y, .42), (x + .13, y, .42), .42, 18, kind='tyre'); K.rod(STEEL + ':5', (x - .14, y, .42), (x + .14, y, .42), .22, 10, kind='hub'); K.beam(STEEL + ':4', (sg * 10.2, y, .42), (x, y, .42), .09, .09)
    K.beam(STEEL + ':4', (x, -1.6, .95), (x, 2.0, .95), .9, .05, kind='guard')
    K.beam(STEEL + ':4', (sg * 10.2, Bk, .45), (sg * 10.2, Bk + 1.9, .4), .1, .12)
K.beam(STEEL + ':4', (10.2, Bk + 1.9, .4), (-10.2, Bk + 1.9, .4), .1, .1)
for n, s in (('doorL', -1), ('doorR', 1)):                                    # cánh cửa trước: gốc bản lề, vươn về giữa ô
    K.group(n); W = .775; bx = lambda u: s * u
    for u in (.03, W - .03): K.beam(STEEL, (bx(u), 0, .5), (bx(u), 0, 2.3), .05, .05, yaw=0)
    for z in (.52, 1.62, 2.28): K.beam(STEEL, (bx(.03), 0, z), (bx(W - .03), 0, z), .05, .05)
    K.box('leather', (bx(W / 2), .0, 1.07), (W - .1, .09, 1.02), kind='pad'); K.box(WHITE, (bx(W / 2), -.05, 1.07), (W - .2, .012, .5), kind='plate')
    for i in range(5): u = .14 + i * (W - .28) / 4; K.rod(STEEL, (bx(u), 0, 1.62), (bx(u), 0, 2.28), .012, 4)
    for z in (.7, 2.1): K.rod(IRON, (0, 0, z), (0, 0, z + .14), .035, 6)
gate = K
# ============================================================ LAN CAN + KHÁN ĐÀI + CỔNG BÃO + VÒM ĐÍCH
K = Kit(9); K.group('rail')                                                   # 4 m dọc -Y; đường chạy ở phía +X
K.sweep(STEEL, [(0, 0, 1.08), (0, -4.0, 1.08)], .058, 8, kind='rail', up=(0, 0, 1)); K.sweep(STEEL, [(-.66, 0, -.3), (-.60, 0, .35), (-.42, 0, .82), (-.16, 0, 1.02), (.0, 0, 1.05)], .034, 6, kind='arm', up=(0, 1, 0)); K.box(IRON, (0, 0, 1.03), (.16, .1, .03), kind='clamp', det=True)
K.sweep(STEEL, [(-.52, 0, .62), (-.52, -4.0, .62)], .02, 4, kind='low', up=(0, 0, 1), det=True)
K.out[0] = K.out[0].replace('rail_rail', 'x_rail_rail'); K.out[1] = K.out[1].replace('rail_arm', 'x_rail_arm')
K.sweep(STEEL, [(0, 0, 1.08), (0, -4.0, 1.08)], .06, 4, kind='rail', up=(0, 0, 1), det=2); K.sweep(STEEL, [(-.64, 0, -.1), (-.3, 0, .9), (0, 0, 1.05)], .04, 3, kind='arm', up=(0, 1, 0), det=2)
# ---- khán đài: x dọc đường (-20..20), y=0 mép trước, bậc lùi về +y. ROWS/EX/RISE khớp buildings.js
K.group('stand'); N, D, RI, Z0 = 12, .95, .44, 1.35; BAY = 5.0; yb = N * D + .5; roof_f, roof_b, ez, rz, ry = -2.0, yb + .8, 9.3, 12.3, 5.4
P = [(0, 0), (yb, 0), (yb, Z0 + (N - 1) * RI)]; 
for i in range(N - 1, -1, -1): P += [(i * D, Z0 + i * RI)] + ([(i * D, Z0 + (i - 1) * RI)] if i else [])
K.raw(GREY, 'extrude2d([' + ','.join(f'({y:.3f},{z:.3f})' for y, z in P) + '],-20,20) | rot(90,0,90)', 'steps')
for i in range(N):
    y, z = i * D + .55, Z0 + i * RI; K.box(GREEN, (0, y, z + .43), (39.5, .34, .045), kind='bench', det=2)
    for b in range(4): K.box(GREEN, (-15 + b * 10, y, z + .43), (8.6, .34, .045), kind='bench', det=True); K.box(GREEN, (-15 + b * 10, y + .2, z + .72), (8.6, .035, .2), kind='back', det=True)
    for b in range(4):
        for q in range(4): x = -15 + b * 10 - 4 + q * 2.66; K.beam(IRON, (x, y, z), (x, y + .02, z + .42), .05, .28, yaw=90, det=True, kind='leg'); K.beam(IRON, (x, y + .17, z + .4), (x, y + .22, z + .8), .04, .03, yaw=90, det=True)
    for x in (-10, 0, 10, ): K.box(GREY, (x, i * D + .2, z - RI / 2 + .02), (1.2, .4, RI), kind='stair', det=True) if i else None
for b in range(8):                                                            # tường chân + lan can trước
    x = -17.5 + b * BAY
    K.box(WHITE, (x, -.04, .66), (4.7, .07, 1.2), kind='basepanel'); K.box(GREEN, (x, -.09, .66), (4.2, .05, .8), kind='inset')
    K.beam(WHITE, (x + 2.5, -.1, 0), (x + 2.5, -.1, 2.35), .2, .2, yaw=0, kind='newel')
    K.beam(WHITE, (x - 2.4, -.08, 2.25), (x + 2.4, -.08, 2.25), .12, .08, kind='handrail'); K.beam(WHITE, (x - 2.4, -.08, 1.5), (x + 2.4, -.08, 1.5), .08, .08, kind='handrail', det=True)
    for q in range(14): u = x - 2.3 + q * 4.6 / 13; K.rod(WHITE, (u, -.08, 1.52), (u, -.08, 2.23), .022, 4, det=True, kind='baluster')
def lerpz(y): return ez + (rz - ez) * (y - roof_f) / (ry - roof_f) if y < ry else ez + .6 + (rz - ez - .6) * (roof_b - y) / (roof_b - ry)
for b in range(8):
    x = -17.5 + b * BAY
    for y, r in ((2.4, .1), (yb - .1, .1)):
        z0 = Z0 + min(N - 1, int(y / D)) * RI if y < yb - .2 else 0; top = 8.95
        K.rings(IRON + ':4', [(z0, r * 1.9), (z0 + .35, r * 1.8), (z0 + .45, r), (top - .7, r * .82), (top - .6, r * 1.5), (top - .5, r * .9), (top, r * 1.9)], 8, (x, y), 'column', 40, det=True)
        K.rings(IRON + ':4', [(z0, r * 1.3), (top, r)], 5, (x, y), 'column', 80, det=2)
    for s in (-1, 1): K.sweep(IRON + ':4', [(x, 2.4, 7.9), (x + s * .35, 2.4, 8.3), (x + s * .75, 2.4, 8.62), (x + s * 1.5, 2.4, 8.85)], .04, 4, kind='bracket', up=(0, 1, 0), det=True); K.torus(IRON + ':4', (x + s * .42, 2.4, 8.66), .15, .02, 'y', 10, 3, det=True)
    K.sweep(IRON + ':4', [(x, 2.4, 7.9), (x, 1.9, 8.35), (x, .9, 8.75), (x, -1.0, 8.95)], .045, 4, kind='bracket', up=(1, 0, 0), det=True)
    K.beam(STEEL + ':4', (x, roof_f, 9.02), (x, roof_b, 9.02), .1, .14, kind='chord')           # vì kèo thép
    K.beam(STEEL + ':4', (x, roof_f, ez - .1), (x, ry, rz - .14), .1, .14, kind='chord'); K.beam(STEEL + ':4', (x, roof_b, ez + .5), (x, ry, rz - .14), .1, .14, kind='chord')
    ys = [.4, 2.4, 4.0, ry, 7.4, 9.4]
    for q, y in enumerate(ys):
        K.beam(STEEL + ':4', (x, y, 9.05), (x, y, lerpz(y) - .16), .06, .06, yaw=0, kind='web', det=q != 3)
        if q < len(ys) - 1: a, c = (y, ys[q + 1]); K.beam(STEEL + ':4', (x, a, 9.05 if q % 2 else lerpz(a) - .16), (x, c, lerpz(c) - .16 if q % 2 else 9.05), .05, .05, kind='web', det=q > 2)
    for s, (y0, z0, y1, z1) in enumerate(((roof_f - .25, ez - .06, ry, rz), (roof_b + .25, ez + .5, ry, rz))):
        L = math.hypot(y1 - y0, z1 - z0); a = math.degrees(math.atan2(z1 - z0, y1 - y0)); K.box('tin.t', (x, (y0 + y1) / 2, (z0 + z1) / 2 + .04 + K.j(.004)), (BAY + .02, L, .03), rx=a, kind='roofsheet')
    # diềm gỗ lượn sóng
    S = [(-2.5, ez + .02), (-2.5, ez - .55)]; 
    for q in range(5):
        for t in range(1, 5): u = -2.5 + q + t / 4; S.append((u, ez - .55 - .22 * sin(pi * t / 4)))
    S.append((2.5, ez + .02)); S2 = S[1:-1]; K.panel(WHITE, [S[0]] + S2 + [S[-1]], .035, (x, roof_f - .2, 0), 0, 'valance')
    K.beam(WHITE, (x - 2.5, roof_f - .23, ez + .03), (x + 2.5, roof_f - .23, ez + .03), .1, .12, kind='cornice'); K.beam(WHITE, (x - 2.5, roof_f - .225, ez - .45), (x + 2.5, roof_f - .225, ez - .45), .06, .05, det=True, kind='mould')
    K.box(GREEN, (x, yb + .06, 5.2), (BAY - .02, .05, 8.6), kind='backwall'); K.beam(WHITE, (x + 2.5, yb + .02, 0), (x + 2.5, yb + .02, 9.4), .14, .1, yaw=0)
    for z in (Z0 + N * RI + 1.1, 8.9): K.beam(WHITE, (x - 2.5, yb, z), (x + 2.5, yb, z), .1, .12)
    K.rings(IRON, [(rz, .05), (rz + .35, .05), (rz + .45, .11), (rz + .56, .02)], 6, (x, ry), 'finial', 40, det=True)
for q in (.02, .25, .5, .75, .97):
    y0, z0 = roof_f + (ry - roof_f) * q, ez + (rz - ez) * q; K.beam(BEAM, (-20, y0, z0 - .06), (20, y0, z0 - .06), .08, .12, kind='purlin', det=True)
    y0, z0 = roof_b + (ry - roof_b) * q, ez + .56 + (rz - ez - .56) * q; K.beam(BEAM, (-20, y0, z0 - .06), (20, y0, z0 - .06), .08, .12, kind='purlin', det=True) if q < .9 else None
K.beam(IRON, (-20, ry, rz + .06), (20, ry, rz + .06), .3, .08, kind='ridge')
yf = roof_f - .32; K.panel(WHITE, [(-3.2, ez - .1), (3.2, ez - .1), (3.2, ez + .5), (0, ez + 2.7), (-3.2, ez + .5)], .1, (0, yf, 0), 0, 'pediment')   # đầu hồi trang trí giữa
for s in (-1, 1):
    K.beam(GREEN, (s * 3.45, yf - .05, ez + .42), (0, yf - .05, ez + 2.82), .22, .14, kind='rake'); K.box('tin.t', (s * 1.72, (yf + 2.2) / 2, ez + 1.66), (4.15, 2.2 - yf + .1, .03), ry=s * 34.8, kind='roofsheet')
K.rod(IRON, (0, yf - .05, ez + 1.0), (0, yf - .1, ez + 1.0), .72, 20, kind='clockrim'); K.rod(WHITE, (0, yf - .1, ez + 1.0), (0, yf - .115, ez + 1.0), .64, 20, kind='clockface')
for a, l in ((60, .5), (-50, .36)): K.beam(IRON, (0, yf - .125, ez + 1.0), (l * sin(math.radians(a)), yf - .125, ez + 1.0 + l * cos(math.radians(a))), .015, .05)
for a in range(12): K.box(IRON, (.55 * sin(a * pi / 6), yf - .12, ez + 1.0 + .55 * cos(a * pi / 6)), (.03, .012, .1), ry=a * 30, det=True)
# ---- cột cờ
K.group('pole'); K.rod(WHITE + '.r', (0, 0, 0), (0, 0, 9), .065, 8, r1=.035, kind='mast'); K.rings('bronze.s', [(9, .03), (9.06, .1), (9.15, .12), (9.24, .08), (9.28, .02)], 8, kind='ball'); K.rings(ASH, [(-.2, .42), (.25, .42), (.32, .34), (.5, .2)], 8, kind='foot', sm=0)
# ---- tháp trọng tài 9 m
K.group('judge'); A = 1.7
for x in (-A, A):
    for y in (-A, A): K.beam(WHITE, (x * 1.12, y * 1.12, -.2), (x, y, 7.6), .2, .2, ch=.02, yaw=0); K.box(ASH, (x * 1.12, y * 1.12, .05), (.5, .5, .3))
for z in (2.0, 4.0): 
    for s in (-1, 1): K.beam(WHITE, (-A * 1.08, s * A * 1.08, z), (A * 1.08, s * A * 1.08, z), .12, .14); K.beam(WHITE, (s * A * 1.08, -A * 1.08, z), (s * A * 1.08, A * 1.08, z), .12, .14)
for z0, z1 in ((.1, 2.0), (2.0, 4.0)):
    for s in (-1, 1):
        for q in (-1, 1): K.beam(WHITE, (q * A * 1.1, s * A * 1.1, z0), (-q * A * 1.07, s * A * 1.07, z1), .05, .1); K.beam(WHITE, (s * A * 1.1, q * A * 1.1, z0), (s * A * 1.07, -q * A * 1.07, z1), .05, .1)
K.box(GREY, (0, 0, 4.15), (5.4, 5.4, .12), kind='floor2')
for s in (-1, 1):
    for z in (4.6, 5.15): K.beam(WHITE, (-2.62, s * 2.62, z), (2.62, s * 2.62, z), .07, .08); K.beam(WHITE, (s * 2.62, -2.62, z), (s * 2.62, 2.62, z), .07, .08)
    for i in range(12): u = -2.62 + i * 5.24 / 11; K.beam(WHITE, (u, s * 2.62, 4.2), (u, s * 2.62, 5.15), .05, .05, yaw=0); K.beam(WHITE, (s * 2.62, u, 4.2), (s * 2.62, u, 5.15), .05, .05, yaw=0)
for (a, b) in (((-A, -A), (A, -A)), ((A, -A), (A, A)), ((A, A), (-A, A)), ((-A, A), (-A, -A))):
    K.boards(GREEN, a, b, lambda _: 7.5, [(.35, 3.05, 5.3, 6.75)], bot=4.2, w=(.3, .4), jt=.0, lean=0)
    m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); h = a[1] == b[1]; K.box('glass', (*m, 6.02), (2.7 if h else .012, .012 if h else 2.7, 1.45))
    for u in (-1.38, -.46, .46, 1.38): K.beam(WHITE, ((m[0] + u if h else m[0]), (m[1] if h else m[1] + u), 5.25), ((m[0] + u if h else m[0]), (m[1] if h else m[1] + u), 6.8), .07, .09, yaw=0)
    for z in (5.27, 6.05, 6.78): K.beam(WHITE, (a[0] * .85, a[1] * (.85 if not h else 1), z) if h else (a[0], a[1] * .85, z), (b[0] * .85, b[1], z) if h else (b[0], b[1] * .85, z), .1, .07)
rf = lambda z, r: f'({z},[({-r},{-r}),({r},{-r}),({r},{r}),({-r},{r})])'
K.raw('tin.w', f'loft([{rf(7.5, 2.5)},{rf(7.58, 2.5)},{rf(8.5, 1.1)},{rf(9.9, .08)}],exact=true)', 'roof'); K.rod(WHITE, (0, 0, 9.8), (0, 0, 13.2), .035, 6); K.rings('bronze.s', [(13.2, .02), (13.27, .08), (13.34, .02)], 6)
for i in range(18): K.beam(GREY, (-2.9, 2.6 - i * .02 + .4 + (17 - i) * .24, .23 + i * .23), (-2.0, 2.6 + .4 - i * .02 + (17 - i) * .24, .23 + i * .23), .26, .04, kind='tread')
for x in (-2.92, -1.98): K.beam(WHITE, (x, 7.2, .05), (x, 2.75, 4.2), .05, .24); K.beam(WHITE, (x, 7.2, 1.0), (x, 2.75, 5.15), .05, .07)
# ---- cổng bão: hai tháp đá, dầm gỗ, xích, giỏ lửa, cột thu lôi (lối chạy 22 m thông thuỷ, phía ngựa tới = +Y)
K.group('stormgate'); X, H = 13.7, 13.6
def pylon(sx):
    cx = sx * X; r = lambda z: 1.75 - .42 * z / H
    K.raw(ASH, 'loft([' + ','.join(f'({z:.2f},[({cx-q:.3f},{-q:.3f}),({cx+q:.3f},{-q:.3f}),({cx+q:.3f},{q:.3f}),({cx-q:.3f},{q:.3f})])' for z, q in ((-6.0, 2.6), (-1.0, 2.25), (.7, 2.2), (.9, 2.0), (1.0, r(1) + .02), (H, r(H)))) + '],exact=true)', 'shaft')
    n = 22
    for k in range(n):
        z = 1.05 + k * (H - 1.1) / n; h = (H - 1.1) / n
        for ax in (-1, 1):
            for ay in (-1, 1):
                a, b = (.95, .55) if (k + (ax * ay > 0)) % 2 else (.55, .95); q = r(z + h / 2) + .05 + K.j(.015)
                K.box(ASH, (cx + ax * (q - a / 2), ay * (q - b / 2), z + h / 2), (a, b, h - .02), rz=K.j(.7), kind='quoin')
    for z, o in ((4.6, .14), (9.6, .14), (H, .3)): q = r(z) + o; K.raw(ASH, f'loft([({z-.22:.2f},{sq(cx, q-.12)}),({z-.06:.2f},{sq(cx, q)}),({z+.12:.2f},{sq(cx, q)}),({z+.2:.2f},{sq(cx, q-.1)})],exact=true)', 'cornice')
    for s in (-1, 1):
        K.box('glass', (cx, s * (r(7) + .0), 7.2), (.26, .06, 1.5), kind='slit'); K.box(ASH, (cx, s * (r(7) + .05), 8.08), (.9, .14, .3), kind='lintel')
    # chòi gỗ + mái ngói + thu lôi
    z = H + .2
    for a in range(-2, 3):
        for s in (-1, 1): K.beam(BEAM, (cx + a * .6, s * .9, z + .12), (cx + a * .6, s * 1.95, z + .12), .14, .18, kind='jetty', det=a % 2 != 0)
    K.box(GREY, (cx, 0, z + .25), (3.6, 3.7, .08))
    c = 1.6
    for (p, q) in (((cx - c, -c), (cx + c, -c)), ((cx + c, -c), (cx + c, c)), ((cx + c, c), (cx - c, c)), ((cx - c, c), (cx - c, -c))): K.boards(GREY, p, q, lambda _: z + 2.3, [(.9, 2.3, z + 1.25, z + 1.95)], bot=z + .3, w=(.26, .36), jt=0); K.beam(BEAM, (*p, z + .3), (*p, z + 2.4), .2, .2, yaw=0)
    q4 = lambda q, d=0: f'[({cx-q:.3f},{-q:.3f}),({cx+q:.3f},{-q:.3f}),({cx+q:.3f},{q:.3f}),({cx-q:.3f},{q:.3f})]'
    for i in range(6):                                                       # mái chóp: 6 tầng ngói chồng mí
        w0 = 2.3 * (1 - i / 6) + .05; w1 = max(.05, 2.3 * (1 - (i + 1.1) / 6)); z0 = z + 2.2 + i * .42
        K.raw('shingle.w', f'loft([({z0:.3f},{q4(w0)}),({z0+.045:.3f},{q4(w0+.012)}),({z0+.42*1.1+.03:.3f},{q4(w1)})],exact=true) | rot(0,0,0)', 'roofcourse')
    K.rod(IRON, (cx, 0, z + 4.6), (cx, 0, z + 8.6), .045, 6, r1=.012, kind='lightningrod'); K.torus('bronze.s', (cx, 0, z + 5.6), .16, .035, 'z', 10, 4); K.rings('bronze.s', [(z + 4.6, .16), (z + 4.75, .22), (z + 4.95, .1), (z + 5.0, .05)], 8, (cx, 0), 'boss')
    for a in range(3): q = a * 2 * pi / 3; K.sweep(IRON, [(cx, 0, z + 6.6), (cx + .3 * cos(q), .3 * sin(q), z + 6.95), (cx + .42 * cos(q), .42 * sin(q), z + 7.5)], .018, 4, scales=[1, 1, .3], det=True)
    K.sweep(IRON, [(cx + sx * (r(H) + .3), .5, z + .2), (cx + sx * (r(H) + .16), .5, H - .6), (cx + sx * (r(6) + .1), .5, 6), (cx + sx * (r(1) + .3), .5, .2)], .02, 4, det=True, kind='earthwire')
    # ray trượt + giỏ lửa hai mặt
    K.beam(IRON, (sx * 11.95, 0, 0), (sx * 11.95, 0, 13.8), .16, .3, yaw=0, kind='guide')
    for s in (-1, 1):
        bx, by, bz = sx * 12.7, s * 2.75, 5.6
        K.sweep(IRON, [(cx, s * 1.5, 4.3), (bx, s * 2.3, 4.6), (bx, by, 5.0), (bx, by, bz)], .05, 5, kind='bracket'); K.beam(IRON, (cx - sx * .6, s * 1.45, 5.45), (bx, by, 5.35), .04, .07)
        basket(bx, by, bz)
def sq(cx, q): return f'[({cx-q:.3f},{-q:.3f}),({cx+q:.3f},{-q:.3f}),({cx+q:.3f},{q:.3f}),({cx-q:.3f},{q:.3f})]'
def basket(x, y, z, r=.42, h=.75, n=10):
    for i in range(n): a = 2 * pi * i / n; K.sweep(IRON, [(x + .06 * cos(a), y + .06 * sin(a), z), (x + r * .72 * cos(a), y + r * .72 * sin(a), z + h * .22), (x + r * cos(a), y + r * sin(a), z + h), (x + r * 1.18 * cos(a), y + r * 1.18 * sin(a), z + h * 1.2)], .016, 4, kind='rib', det=i % 2 == 1)
    for q, rr in ((.24, .74), (.62, .92), (1.0, 1.01)): K.torus(IRON, (x, y, z + h * q), r * rr, .018, 'z', 14, 4)
    K.rings('ember', [(z + .1, .12), (z + h * .3, r * .7), (z + h * .7, r * .8), (z + h * .85, r * .4)], 8, (x, y), 'coals', 0)
for s in (-1, 1): pylon(s)
for z, hh in ((8.75, .5), (13.95, .5)):
    for y in (-.62, .62): K.beam(BEAM, (-12.9, y, z), (12.9, y, z), .32, hh, ch=.04, kind='girder')
    for i in range(9): x = -11.2 + i * 2.8; K.beam(BEAM, (x, -.85, z + hh * .5 + .06), (x, .85, z + hh * .5 + .06), .2, .14, det=True)
for y in (-.62, .62):
    for i in range(8): x0 = -11.4 + i * 2.85; K.beam(BEAM, (x0, y, 9.0 if i % 2 else 13.7), (x0 + 2.85, y, 13.7 if i % 2 else 9.0), .16, .2, kind='truss')
    for s in (-1, 1): K.beam(BEAM, (s * 12.0, y, 6.4), (s * 9.6, y, 8.6), .22, .26, kind='knee')
for x in (-7.5, 7.5):
    K.rod(IRON, (x, -.45, 14.75), (x, .45, 14.75), .3, 12, kind='sheave'); K.beam(BEAM, (x, -.6, 14.2), (x, -.6, 15.0), .2, .2, yaw=0); K.beam(BEAM, (x, .6, 14.2), (x, .6, 15.0), .2, .2, yaw=0)
for s in (-1, 1):                                                             # xích võng trang trí giữa hai tháp
    for i in range(46):
        t = i / 45; x = -11.9 + 23.8 * t; z = 8.35 - 1.5 * (1 - (2 * t - 1) ** 2); sl = math.degrees(math.atan(1.5 * 4 * (2 * t - 1) / 23.8)); K.raw(IRON, f'torus(.2,.035,segs=6,rings=3) | scale(1.5,.75,1) | rot({90 if i % 2 else 0},0,0) | rot(0,{-sl:.2f},0) | move({x:.3f},{s*.95},{z:.3f})', 'link', 60, i % 2 == 1)
K.group('portcullis'); Hp = 5.0                                               # khung sắt sập xuống, đáy ở z=0
for i in range(33): x = -11.6 + i * 23.2 / 32; K.beam(IRON, (x, 0, .3), (x, 0, Hp), .085, .085, yaw=45 if i % 4 else 0, kind='bar'); K.raw(IRON, f'cone(.09,.005,.42,segs=4,z0=0) | rot(180,0,45) | move({x:.3f},0,.4)', 'spike', 0)
for z in (.75, 1.75, 2.75, 3.75): K.beam(IRON, (-11.75, -.065, z), (11.75, -.065, z), .03, .14, kind='strap'); K.beam(IRON, (-11.75, .065, z), (11.75, .065, z), .03, .14, kind='strap')
K.beam(BEAM, (-11.8, 0, Hp), (11.8, 0, Hp), .34, .4, ch=.03, kind='head')
for x in (-7.5, 7.5):
    for i in range(57): K.box(IRON, (x, 0, Hp + .25 + i * .17), (.13 if i % 2 else .035, .035 if i % 2 else .13, .22), kind='chain', det=True)
# ---- vòm đích: hai trụ dàn thép sơn + dàn ngang; biển chữ + cờ do buildings.js gắn
K.group('finish'); X = 13.1; a = .75; HT = 10.6; T = STEEL
for sx in (-1, 1):
    cx = sx * X; K.raw(ASH, 'loft([' + ','.join(f'({z},{sq(cx, q)})' for z, q in ((-.6, 1.35), (.9, 1.3), (1.05, 1.15), (1.2, 1.1))) + '],exact=true)', 'plinth')
    for ax in (-a, a):
        for ay in (-a, a): K.beam(T, (cx + ax, ay, 1.15), (cx + ax * .86, ay * .86, HT), .13, .13, yaw=0, ch=.015, kind='leg')
    for k in range(6):
        z0, z1 = 1.25 + k * 1.52, 1.25 + (k + 1) * 1.52; g = a * (1 - .14 * (k + .5) / 6)
        for s in (-1, 1):
            K.beam(T, (cx - g, s * g, z0), (cx + g, s * g, z1), .035, .07); K.beam(T, (cx + g, s * g, z0), (cx - g, s * g, z1), .035, .07); K.beam(T, (cx + s * g, -g, z0), (cx + s * g, g, z1), .035, .07); K.beam(T, (cx + s * g, g, z0), (cx + s * g, -g, z1), .035, .07)
            K.beam(T, (cx - g, s * g, z1), (cx + g, s * g, z1), .06, .08); K.beam(T, (cx + s * g, -g, z1), (cx + s * g, g, z1), .06, .08)
    K.box(T, (cx, 0, HT + .05), (1.9, 1.9, .14)); K.raw('tin.w', f'loft([({HT+.12:.2f},{sq(cx, 1.0)}),({HT+.2:.2f},{sq(cx, 1.0)}),({HT+.8:.2f},{sq(cx, .5)}),({HT+2.0:.2f},{sq(cx, .05)})],exact=true)', 'cap'); K.rings('bronze.s', [(HT + 1.9, .06), (HT + 2.05, .2), (HT + 2.2, .24), (HT + 2.38, .15), (HT + 2.45, .03)], 10, (cx, 0), 'orb')
    for s in (-1, 1): K.sweep(T, [(cx - sx * .7, s * .6, 6.0), (cx - sx * 1.2, s * .6, 7.1), (cx - sx * 2.2, s * .6, 7.9), (cx - sx * 3.6, s * .6, 8.25)], .06, 5, kind='archbracket')
arc = lambda x: .9 * (1 - (x / X) ** 2)
for s in (-1, 1):
    n = 18
    for i in range(n):
        x0, x1 = -12.4 + i * 24.8 / n, -12.4 + (i + 1) * 24.8 / n; y = s * .6
        K.beam(T, (x0, y, 8.3), (x1, y, 8.3), .1, .12); K.beam(T, (x0, y, 9.8 + arc(x0)), (x1, y, 9.8 + arc(x1)), .1, .12)
        K.beam(T, (x0, y, 8.3 if i % 2 else 9.8 + arc(x0)), (x1, y, 9.8 + arc(x1) if i % 2 else 8.3), .05, .08); K.beam(T, (x1, y, 8.3), (x1, y, 9.8 + arc(x1)), .05, .05, yaw=0)
        if s > 0 and i % 2 == 0: K.beam(T, (x0, -.6, 8.3), (x0, .6, 8.3), .06, .06); K.beam(T, (x0, -.6, 9.8 + arc(x0)), (x0, .6, 9.8 + arc(x0)), .06, .06)
K.box(GREEN, (0, .72, 9.35), (9.6, .1, 2.2), kind='signboard'); K.box(GREEN, (0, -.72, 9.35), (9.6, .1, 2.2), kind='signboard')
for y in (.78, -.78):
    for z in (8.25, 10.45): K.beam(WHITE, (-4.9, y, z), (4.9, y, z), .12, .12)
    for x in (-4.85, 4.85): K.beam(WHITE, (x, y, 8.2), (x, y, 10.5), .12, .12, yaw=0)
for i in range(7): x = -4.2 + i * 1.4; K.sweep(IRON, [(x, .7, 10.5), (x, 1.0, 10.95), (x, 1.5, 11.0), (x, 1.6, 10.85)], .02, 4, det=True); K.rings(IRON, [(10.62, .17), (10.8, .06), (10.9, .05)], 8, (x, 1.6), 'shade', 40); K.rings('lampglass', [(10.55, .05), (10.62, .08), (10.68, .05)], 6, (x, 1.6), 'bulb', 60)
arena = K
# ============================================================ THÁP LỬA ~32 m
K = Kit(77); K.group('tower'); C = 'ashlar.c'
R = lambda z: 3.75 + 2.0 * (1 - min(1, z / 22)) ** 1.35
for i, (r, z) in enumerate(((9.2, .35), (8.5, .7), (7.8, 1.05))): K.rings(ASH, [(z - .8 if i == 0 else z - .4, r), (z - .05, r), (z, r - .06)], 16, kind='step', sm=0)
prof = [(1.0, 6.6), (2.0, 6.5), (2.3, 6.2), (2.5, R(2.5) + .05)]
for k in range(1, 9): z = 2.5 + k * 2.55; prof += [(z - .12, R(z - .12)), (z - .06, R(z) + .1), (z + .1, R(z) + .1), (z + .16, R(z + .16))]
prof += [(23.6, R(23.6)), (24.0, 4.2), (24.5, 4.9), (24.9, 5.25)]
K.rings(C, prof, 28, kind='shaft', sm=28)
for b in range(5):                                                            # gờ xoắn ốc chống sườn
    P, n = [], 26
    for i in range(n + 1): t = i / n; z = 1.6 + 21.6 * t; a = 2 * pi * b / 5 + 1.25 * pi * t ** 1.1; r = R(z) + .36 * (1 - t) + .12; P.append((r * cos(a), r * sin(a), z))
    w = [(-.5, -.42), (.5, -.42), (.5, .25), (.3, .5), (-.3, .5), (-.5, .25)]
    L = []
    for i, (x, y, z) in enumerate(P):
        t = i / n; a = math.atan2(y, x); r = math.hypot(x, y); q = 1.25 - .6 * t; L.append(f'({z:.3f},[' + ','.join(f'({(r+v*q)*cos(a)-u*q*sin(a)*1.0:.3f},{(r+v*q)*sin(a)+u*q*cos(a):.3f})' for u, v in reversed(w)) + '])')
    K.raw(C, 'loft([' + ','.join(l for l in L) + '],exact=true)', 'spiral', 30)
    a = 2 * pi * b / 5; K.raw(ASH, f'loft([(0.4,{sqr(0,1.25) if 0 else "[(-1.1,-1.0),(1.1,-1.0),(1.1,1.0),(-1.1,1.0)]"}),(2.6,[(-.9,-.8),(.9,-.8),(.9,.8),(-.9,.8)]),(3.1,[(-.5,-.6),(.5,-.6),(.5,.2),(-.5,.2)])],exact=true) | rot(0,0,{math.degrees(a)+90:.2f}) | move({6.7*cos(a):.3f},{6.7*sin(a):.3f},0)', 'footblock')
for k in range(9):                                                            # khe cửa sổ sáng đèn chạy theo vòng xoắn
    z = 5.2 + k * 2.05; a = 2 * pi * (k * .2 + .13) + 1.25 * pi * ((z - 1.6) / 21.6) ** 1.1; r = R(z); T = f' | rot(0,0,{math.degrees(a)+90:.2f}) | move({r*cos(a):.3f},{r*sin(a):.3f},{z:.3f})'
    K.raw('lampglass', 'box(.42,.12,1.3)' + T, 'win'); K.raw(ASH, 'extrude2d([(-.5,-.85),(.5,-.85),(.5,.65),(.3,.95),(-.3,.95),(-.5,.65)],-.16,.16,holes=[[(-.24,-.62),(.24,-.62),(.24,.6),(.12,.74),(-.12,.74),(-.24,.6)]]) | rot(90,0,0)' + T, 'winframe'); K.raw(IRON, 'box(.03,.3,1.3)' + T, 'winbar')
K.raw(ASH, 'extrude2d([(-1.7,0),(1.7,0),(1.7,3.0),(1.2,3.9),(.5,4.4),(-.5,4.4),(-1.2,3.9),(-1.7,3.0)],-.7,.7,holes=[[(-1.1,.05),(1.1,.05),(1.1,2.8),(.75,3.45),(.3,3.7),(-.3,3.7),(-.75,3.45),(-1.1,2.8)]]) | rot(90,0,0) | move(0,6.35,1.0)', 'portal')
for i in range(6): x = -.92 + i * .368; K.beam(BEAM, (x, 6.5, 1.05), (x, 6.5, 4.75 - abs(x) * .9), .36, .08, yaw=0, kind='door')
for z in (1.7, 3.6): K.beam(IRON, (-1.05, 6.57, z), (1.05, 6.57, z), .03, .14)
for i in range(4): K.box(ASH, (0, 9.6 - i * .5, .1 + i * .26 - .13), (4.4, .6, .3), kind='stairs')
# ban công + chân công-xon + lan can đá
for i in range(28):
    a = 2 * pi * (i + .5) / 28; T = f' | rot(0,0,{math.degrees(a)+90:.2f}) | move({4.55*cos(a):.3f},{4.55*sin(a):.3f},0)'; K.raw(ASH, 'extrude2d([(-.7,23.6),(-.2,23.6),(.75,24.75),(.75,25),(-.7,25)],-.17,.17) | rot(90,0,-90)' + T, 'corbel')
K.rings(C, [(24.9, 5.35), (25.25, 5.45), (25.35, 5.3)], 28, kind='deck', sm=20)
for i in range(14):
    a = 2 * pi * i / 14; K.box(ASH, (5.1 * cos(a), 5.1 * sin(a), 25.9), (.5, .5, 1.25), rz=math.degrees(a), kind='merlon'); a2 = a + pi / 14; K.box(ASH, (5.0 * cos(a2), 5.0 * sin(a2), 26.25), (.24, 1.9, .16), rz=math.degrees(a2), kind='coping')
    for q in (-.5, 0, .5): b2 = a2 + q / 5; K.rings(ASH, [(25.3, .12), (25.6, .07), (25.9, .11), (26.2, .08)], 6, (5.0 * cos(b2), 5.0 * sin(b2)), 'baluster', 40)
K.rings(C, [(25.2, 3.1), (25.9, 2.95), (26.0, 2.7), (27.6, 2.45), (27.8, 2.75), (28.05, 2.8), (28.1, 2.6)], 24, kind='drum', sm=24)
# chảo lửa đồng khổng lồ
K.raw('bronze.c', 'revolve([(.0,28.02),(.9,28.02),(1.3,28.2),(1.15,28.45),(1.3,28.62),(2.3,29.0),(3.05,29.6),(3.42,30.3),(3.5,30.62),(3.75,30.7),(3.75,30.95),(3.5,31.0),(3.3,30.9),(3.1,30.6),(2.6,30.32),(0,30.3)],segs=32)', 'bowl', 38)
K.rings('ember', [(30.2, 2.7), (30.5, 2.75), (30.85, 2.0), (31.1, .7)], 14, kind='coals', sm=0)
for i in range(8):
    a = 2 * pi * i / 8 + .2; c, s = cos(a), sin(a); K.sweep('bronze.s', [(2.5 * c, 2.5 * s, 28.05), (3.1 * c, 3.1 * s, 28.6), (3.35 * c, 3.35 * s, 29.4), (3.75 * c, 3.75 * s, 30.3), (4.3 * c, 4.3 * s, 31.2), (4.25 * c, 4.25 * s, 31.9)], .15, 6, scales=[1.3, 1.1, 1, .9, .6, .12], kind='claw')
    K.torus('bronze.s', (3.5 * c, 3.5 * s, 29.9), .28, .05, 'x', 12, 5, rz=math.degrees(a) + 90)
tower = K
if __name__ == '__main__': gate.save('gate'); arena.save('arena'); tower.save('tower')
