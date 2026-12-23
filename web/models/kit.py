"""Bộ dựng khối cho VÓ BÃO: Python chỉ GHI ra .sculta (Z lên, mặt trước là -Y, mét). Mỗi dòng = 1 chi tiết có tên + vật liệu.
mat = "<lớp>[.<kiểu UV>][:<mã màu>]" — pack.mjs đọc tên này (g thớ gỗ, e mép, w tường, c trụ, r khúc tròn)."""
import math, random, subprocess, sys, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); SCULTA = os.environ.get('SCULTA', '/home/user/tools/sculta/target/release/sculta')
f = lambda v: ('%.4f' % v).rstrip('0').rstrip('.') if abs(v) > 5e-5 else '0'
pt = lambda p: '(' + ','.join(f(c) for c in p) + ')'
pts = lambda P: '[' + ','.join(pt(p) for p in P) + ']'
class Kit:
    def __init__(s, seed=1): s.out, s.n, s.g, s.r = [], 0, 'obj', random.Random(seed)
    def j(s, a): return s.r.uniform(-a, a)
    def u(s, a, b): return s.r.uniform(a, b)
    def group(s, g): s.g = g; return s
    def raw(s, mat, expr, kind='p', smooth=0, det=False):
        s.n += 1; nm = ('l_' if det == 2 else 'x_' if det else '') + f'{s.g}_{kind}{s.n}'
        s.out.append(f'{nm} = {expr} | mat("{mat}") | ' + (f'smooth({smooth})' if smooth else 'flat()') + f' | group("{s.g}")')
    def box(s, mat, c, d, rz=0, ry=0, rx=0, kind='block', det=False, tweak=0):
        e = f'box({f(d[0])},{f(d[1])},{f(d[2])})'
        if rx: e += f' | rot({f(rx)},0,0)'
        if ry: e += f' | rot(0,{f(ry)},0)'
        if rz: e += f' | rot(0,0,{f(rz)})'
        s.raw(mat, e + f' | move{pt(c)}', kind, 0, det)
    def _dir(s, a, b):
        d = [b[i] - a[i] for i in range(3)]; L = math.sqrt(sum(c * c for c in d)); h = math.hypot(d[0], d[1])
        return L, math.degrees(math.atan2(d[2], h)), (math.degrees(math.atan2(d[1], d[0])) if h > 1e-6 else 0)
    def beam(s, mat, a, b, w, h, ch=0, roll=0, kind='beam', det=False, yaw=None):
        """Thanh từ a tới b: w = bề ngang (nằm), h = bề đứng, ch = vát cạnh."""
        L, p, y = s._dir(a, b); y = y if yaw is None else yaw
        if ch:
            x, z = h / 2, w / 2; P = [(-x + ch, -z), (x - ch, -z), (x, -z + ch), (x, z - ch), (x - ch, z), (-x + ch, z), (-x, z - ch), (-x, -z + ch)]
            e = f'extrude2d({pts(P)},0,{f(L)}) | rot(0,90,0)'
        else: e = f'box({f(L)},{f(w)},{f(h)}) | move({f(L/2)},0,0)'
        if roll: e += f' | rot({f(roll)},0,0)'
        if abs(p) > 1e-4: e += f' | rot(0,{f(-p)},0)'
        if abs(y) > 1e-4: e += f' | rot(0,0,{f(y)})'
        s.raw(mat, e + f' | move{pt(a)}', kind, 0, det)
    def rod(s, mat, a, b, r, segs=6, r1=None, kind='rod', det=False, sm=50):
        L, p, y = s._dir(a, b); r1 = r if r1 is None else r1
        ring = lambda q: '[' + ','.join(pt((q * math.cos(2 * math.pi * (i + .5) / segs), q * math.sin(2 * math.pi * (i + .5) / segs))) for i in range(segs)) + ']'
        e = f'extrude2d({ring(r)},0,{f(L)})' if r1 == r else f'loft([(0,{ring(r)}),({f(L)},{ring(r1)})],exact=true)' if segs >= 8 else f'cone({f(r)},{f(r1)},{f(L)},segs={segs},z0=0)'
        e += f' | rot(0,{f(90-p)},0)' if abs(90 - p) > 1e-4 else ''
        s.raw(mat if '.' in mat or mat.split(':')[0] not in ('iron', 'steel') else mat.split(':')[0] + '.r' + mat[len(mat.split(':')[0]):], e + (f' | rot(0,0,{f(y)})' if abs(y) > 1e-4 else '') + f' | move{pt(a)}', kind, max(sm, 100) if segs == 4 else sm, det)
    def panel(s, mat, P, t, o, yaw=0, kind='panel', det=False, holes=None):
        """Tấm đứng: P = [(u, z)], u theo hướng yaw từ gốc o, dày t (tâm ở giữa)."""
        e = f'extrude2d({pts(P)},{f(-t/2)},{f(t/2)}' + (f',holes=[{",".join(pts(h) for h in holes)}]' if holes else '') + ') | rot(90,0,0)'
        s.raw(mat, e + (f' | rot(0,0,{f(yaw)})' if yaw else '') + f' | move{pt(o)}', kind, 0, det)
    def slab(s, mat, P, z0, z1, kind='slab', det=False): s.raw(mat, f'extrude2d({pts(P)},{f(z0)},{f(z1)})', kind, 0, det)
    def sweep(s, mat, path, r, segs=6, kind='sweep', det=False, up=None, flat=1, sm=50, closed=False, scales=None):
        ring = [(r * math.cos(2 * math.pi * (i + .5) / segs), r * flat * math.sin(2 * math.pi * (i + .5) / segs)) for i in range(segs)]
        s.raw(mat, f'sweep({pts(ring)},{pts(path)}' + (f',scales=[{",".join(f(c) for c in scales)}]' if scales else '') + (f',up={pt(up)}' if up else '') + (',closed=true' if closed else ',cap="flat"') + ')', kind, max(sm, 100) if segs == 4 and flat == 1 else sm if segs > 4 else 0, det)
    def rings(s, mat, R, segs=8, c=(0, 0), kind='body', sm=40, det=False, box=2, rot=0):
        """Khối tròn/vuông xoay từ các vòng (z, r) hoặc (z, rx, ry, dx, dy)."""
        S = []
        for q in R:
            z, rx = q[0], q[1]; ry = q[2] if len(q) > 2 else rx; dx = q[3] if len(q) > 3 else 0; dy = q[4] if len(q) > 4 else 0; P = []
            for i in range(segs):
                a = 2 * math.pi * (i + .5) / segs + rot; x, y = math.cos(a), math.sin(a)
                P.append((c[0] + dx + rx * math.copysign(abs(x) ** (2 / box), x), c[1] + dy + ry * math.copysign(abs(y) ** (2 / box), y)))
            S.append(f'({f(z)},{pts(P)})')
        s.raw(mat, 'loft([' + ','.join(S) + '],exact=true)', kind, sm, det)
    def sheet(s, mat, G, t=.02, kind='sheet', sm=50, det=False): s.raw(mat, 'sheet([' + ','.join(pts(r) for r in G) + f'],t={f(t)})', kind, sm, det)
    def torus(s, mat, c, R, r, axis='z', segs=16, rings=5, kind='ring', det=False, rz=0):
        e = f'torus({f(R)},{f(r)},segs={segs},rings={rings})' + {'z': '', 'x': ' | rot(0,90,0)', 'y': ' | rot(90,0,0)'}[axis] + (f' | rot(0,0,{f(rz)})' if rz else '')
        s.raw(mat, e + f' | move{pt(c)}', kind, 60, det)
    # ---- cụm hay dùng
    def boards(s, mat, a, b, top, holes=(), w=(.24, .34), t=.028, gap=.006, off=0, bot=0, jt=.03, kind='board', lean=.15, det=False, minh=.12):
        """Ván đứng dọc đoạn a->b (x,y). top(u) = cao độ đỉnh, holes = [(u0,u1,z0,z1)]. Mỗi tấm lệch, hở, rách mép khác nhau."""
        L = math.hypot(b[0] - a[0], b[1] - a[1]); yaw = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])); nx, ny = math.sin(math.radians(yaw)), -math.cos(math.radians(yaw)); u = 0
        cuts = sorted({c for h in holes for c in h[:2] if 0 < c < L}); botf = bot if callable(bot) else (lambda _: bot)
        while u < L - .02:
            v = min(L, u + s.u(*w)); nxt = [c for c in cuts if u + .03 < c < v + .06]
            if nxt: v = nxt[0]
            if L - v < .1: v = L
            m = (u + v) / 2; segs = [(botf(m), None)]
            for h in sorted(holes, key=lambda h: h[2]):
                if h[0] - .01 < m < h[1] + .01: segs[-1] = (segs[-1][0], h[2]); segs.append((h[3], None))
            for z0, z1 in segs:
                e0, e1 = u + gap / 2 + s.u(0, .004), v - gap / 2 - s.u(0, .004); A, B = (z1, z1) if z1 is not None else (top(e0), top(e1))
                if min(A, B) - z0 < minh and max(A, B) - z0 < minh * 2: continue
                lo = z0 + (s.u(-jt, jt * .4) if z0 == botf(m) else 0); k = off + s.j(.006); l = s.j(lean) * .01 * (max(A, B) - z0); A, B = max(A, lo + .02), max(B, lo + .02)
                s.panel(mat, [(e0, lo + s.j(.008)), (e1, lo + s.j(.008)), (e1 + l, B), (e0 + l, A)], t, (a[0] + nx * k, a[1] + ny * k, 0), yaw, kind, det)
            u = v
    def roof(s, mat, x0, z0, x1, z1, y0, y1, ex=.42, seg=6, t=.035, kind='course', tilt=2.2, jz=.012):
        """Mái dốc: từ mép (x0,z0) lên nóc (x1,z1), từng hàng ngói gỗ chồng nhau, chia đoạn lệch mạch."""
        L = math.hypot(x1 - x0, z1 - z0); a = math.degrees(math.atan2(z1 - z0, abs(x1 - x0))); sg = 1 if x1 > x0 else -1; n = max(1, round(L / ex)); ex = L / n; ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
        for i in range(n):
            y = y0; first = True
            while y < y1 - .05:
                l = seg * (s.u(.35, .9) if first else s.u(.8, 1.2)); first = False; e = min(y1, y + l); e = y1 if y1 - e < seg * .3 else e
                m = (i + .5) * ex + .06 + s.j(.012); up = t * .5 + (i % 2) * .002 + s.j(jz) * .4
                cx, cz = x0 + sg * (m * ca - 0 * up * sa), z0 + m * sa + up * ca; cx -= sg * up * sa
                s.box(mat, (cx, (y + e) / 2 + s.j(.01), cz), (ex + .12, e - y - .004, t), ry=-sg * (a - tilt) + s.j(.12), kind=kind); y = e
    def save(s, name):
        """Ghi models/<name>.sculta rồi eval --strict; in 1 dòng tổng kết."""
        p = f'{HERE}/{name}.sculta'; open(p, 'w').write('# sinh bởi models/%s — đừng sửa tay\n' % os.path.basename(sys.argv[0]) + '\n'.join(s.out) + '\n')
        q = subprocess.run([SCULTA, 'eval', '--strict', '--scene', '--out', f'/tmp/build/{name}.raw.glb', p], capture_output=True, text=True); t = q.stdout + q.stderr
        bad = [l[:220] for l in t.split('\n') if re.match(r'^(ERR|WARN)', l) or ('WT=' in l and ('WT=ok' not in l or 'NM=0' not in l or 'B=0' not in l))]
        print(name, 'exit', q.returncode, t.split('\n')[0][:120], '| WT=ok', t.count('WT=ok'), '| lỗi', len(bad)); [print('  ', l) for l in bad[:8]]
        if q.returncode: sys.exit(1)
