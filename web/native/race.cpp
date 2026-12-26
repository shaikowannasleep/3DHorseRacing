// VÓ BÃO: mô phỏng cuộc đua của 12 con ngựa tự chạy, không có người điều khiển. C++ thuần, không libc, bước cố định 1/120 s, tất định theo hạt giống.
// Không gian đường đua: s = mét dọc đường, d = mét ngang (+ = bên phải).
#define EXPORT extern "C" __attribute__((visibility("default")))
using real = double;
using u32 = unsigned;

extern "C" void* memset(void* p, int c, __SIZE_TYPE__ n) { auto* b = static_cast<volatile unsigned char*>(p); while (n--) *b++ = (unsigned char)c; return p; }
extern "C" void* memcpy(void* d, const void* s, __SIZE_TYPE__ n) { auto* a = static_cast<volatile unsigned char*>(d); auto* b = static_cast<const unsigned char*>(s); while (n--) *a++ = *b++; return d; }

namespace {
// ---------- toán ----------
constexpr real clamp(real x, real a, real b) { return x < a ? a : x > b ? b : x; }
constexpr real sat(real x) { return clamp(x, 0, 1); }
constexpr real mn(real a, real b) { return a < b ? a : b; }
constexpr real mx(real a, real b) { return a > b ? a : b; }
inline real ab(real x) { return __builtin_fabs(x); }
inline real root(real x) { return x > 0 ? __builtin_sqrt(x) : 0; }
inline real flr(real x) { return __builtin_floor(x); }
constexpr real mix(real a, real b, real t) { return a + (b - a) * t; }
constexpr real smooth(real a, real b, real x) { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }

struct Rng {
  u32 a = 1;
  u32 next() { a += 0x9E3779B9u; u32 z = a; z = (z ^ (z >> 16)) * 0x21F0AAADu; z = (z ^ (z >> 15)) * 0x735A2D97u; return z ^ (z >> 15); }
  real u() { return next() / 4294967296.0; }
  real range(real lo, real hi) { return lo + (hi - lo) * u(); }
  real gauss() { real t = 0; for (int i = 0; i < 6; i++) t += u(); return (t - 3) * 1.4142135; }   // xấp xỉ chuẩn(0,1), chặn ở ±4.2
};

// ---------- hằng số ----------
// Luật lấy từ bản Unity: 2.000 m, con nào cũng về đích, cứ 100 m sức chạy lại đổi, 200 m cuối rút hết sức.
constexpr int N = 12, NG = 20, MAXO = 80, NPAVE = 4, NLANE = 31, NT = 243;
constexpr real DT = 1.0 / 120, G = 9.81, VMAX = 21.5, DMAX = 10.4;
constexpr real LEN = 2.6, WID = 0.9;
constexpr real FINISH_S = 2000, SPRINT = 200, S0 = -160;
constexpr real GATE[4] = {500, 1000, 1500, 2000};

enum State { STALL, RACING, OUT, DONE };
enum Ev { POT, SINK, PAVE, STUMBLE, SPLASH, LEAD, GATE_SHUT, FINISH, SLIP, BUMP, SPLIT, SPRINTING };

enum Kind { POTHOLE, PUDDLE, SINKHOLE };
struct Obstacle { int kind; real s, d, w, len, depth; };            // ổ gà, vũng nước, hố sụt lún
struct Pave { real a, b; };                                        // đoạn đường nhựa phẳng kiểu cao tốc
struct Gust { real d, w; };
// Môi trường do giao diện chỉnh lúc đang chạy: wet 0..1 (bùn), wind dọc đường (+ = xuôi), cross ngang (+ = sang phải), storm = có bức tường bão đuổi không
struct Env { real wet, wind, cross, storm; } E = {0, 4, 0, 1};
real slope[NT], curve[NT];                                         // mỗi 10 m: độ dốc (rad, + = lên dốc), độ cong (1/m, + = rẽ phải)

// Tính cách: pace = mức gắng sức cộng thêm theo 4 chặng, gust/draft/rough/puddle = mức né chỗ hỏng và né nước, fail = tỉ lệ sẩy chân, mudder = chịu bùn
struct Persona { real pace[4], gust, draft, rough, puddle, fail, mudder; };
constexpr Persona PERSONA[N] = {
  {{0.00, 0.02, 0.03, 0.05}, 1.2, 0.8, 0.7, 1.6, .06, 0.5},   // 0 lì lợm
  {{0.13, 0.06,-0.02,-0.08}, 0.8, 0.0, 0.7, 1.2, .10, 0.3},   // 1 dẫn đầu từ đầu
  {{-.08,-0.03, 0.05, 0.16}, 0.8, 0.8, 0.8, 1.3, .08, 0.5},   // 2 về cuối mới bứt
  {{-.03, 0.01, 0.02, 0.06}, 0.5, 1.8, 0.8, 1.3, .10, 0.4},   // 3 chuyên núp gió
  {{0.01, 0.01, 0.01, 0.01}, 0.8, 0.4, 0.3, 1.0, .14, 0.5},   // 4 bất chấp ổ gà, thỉnh thoảng vấp
  {{0.04, 0.01, 0.01, 0.00}, 0.8, 0.5, 1.6, 3.2, .18, 0.0},   // 5 nhát nước
  {{0.00, 0.03, 0.03, 0.01}, 1.8, 0.2, 0.8, 1.2, .08, 0.4},   // 6 săn làn gió
  {{0.02, 0.02, 0.02, 0.02}, 0.7, 0.4, 0.9, 1.4, .05, 0.6},   // 7 đều đặn
  {{0.10,-0.04, 0.08,-0.03}, 0.9, 0.2, 0.5, 0.5, .15, 0.8},   // 8 bốc đồng
  {{-.04, 0.04, 0.00, 0.08}, 0.7, 1.0, 0.9, 1.4, .06, 0.7},   // 9 lão luyện
  {{-.05,-0.02, 0.04, 0.07}, 0.6, 0.7, 1.2, 1.0, .10, 1.0},   // 10 ì mà bền, hợp bùn
  {{0.06, 0.03, 0.02, 0.02}, 1.1, 0.0, 0.5, 0.9, .14, 0.6},   // 11 hung hăng
};

struct Horse {
  real s, d, h, v, vd, stride, stam, eff, stum, inv, air, jcd, stopS, stumV, react, finT, mud, slip, bump;
  int state, draft, burst, rank, place, gusting, puddle, gates;
  int persona; real form, mass, roll, rollS, td, think, home, homeT; int inObs, paved;
  real p[6];                                                       // s,d,h,v,vd,stride của bước trước (nội suy)
};

struct World {
  Horse h[N]; Gust g[NG]; Obstacle o[MAXO]; int no; Pave pv[NPAVE];
  Rng rng; real time, storm, stormV, stormP; int running, finished, passed[4], shut[4], lead, cand; real candT;
} W;

constexpr int COLS = 22, HEAD = 16, EVMAX = 256;
real outH[N * COLS], outG[HEAD], outEv[EVMAX * 5], outS[NG * 2 + MAXO * 6 + NPAVE * 2], outT[NT * 2]; int nEv;
void emit(Ev t, real a = 0, real b = 0, real c = 0, real d = 0) { if (nEv < EVMAX) { real* e = outEv + 5 * nEv++; e[0] = t; e[1] = a; e[2] = b; e[3] = c; e[4] = d; } }

inline real strideLen(real v) { return mn(6.2, 1.1 + 0.27 * v); }                    // m mỗi sải, trùng với src/horse.js
inline real gaitOf(real v) { constexpr real b[5] = {0, 1.6, 4, 8, 14}; for (int i = 1; i < 5; i++) if (v < b[i]) return i - 1 + (v - b[i - 1]) / (b[i] - b[i - 1]); return 4; }
inline bool isIn(const Obstacle& o, const Horse& h, real pad) { return ab(h.d - o.d) < o.w / 2 + pad; }
inline real paved(real s) { for (auto& p : W.pv) if (s > p.a - 4 && s < p.b + 4) return smooth(p.a - 4, p.a + 4, s) * (1 - smooth(p.b - 4, p.b + 4, s)); return 0; }
/** Độ sâu hố sụt tại (s,d), âm = thấp hơn mặt đường. Trùng công thức với dip() trong src/course.js. */
real dip(real s, real d) { for (int q = 0; q < W.no; q++) { const Obstacle& o = W.o[q]; if (o.kind != SINKHOLE || ab(s - o.s) > o.len / 2) continue; real x = (s - o.s) * 2 / o.len, y = (d - o.d) * 2 / o.w; return -o.depth * (1 - smooth(0.25, 1, root(x * x + y * y))); } return 0; }
inline real track(const real* a, real s) { real f = clamp((s - S0) / 10, 0, NT - 1.001); int i = int(f); return mix(a[i], a[i + 1], f - i); }

// ---------- dựng đường ----------
void course(real share) {
  real d = W.rng.range(-5, 5);
  for (auto& g : W.g) { real nd; do nd = d + W.rng.range(-9, 9); while (ab(nd) > 7.8 || ab(nd - d) < 3); g = {d, W.rng.range(2.2, 2.6)}; d = nd; }
  // đoạn được phép đặt (tránh xuất phát, cổng ±40, cầu, đích); mỗi đoạn có một dải nhựa, phần còn lại là đường đất hỏng
  constexpr real SEG[4][2] = {{120, 455}, {545, 890}, {1045, 1455}, {1545, 1900}};
  int k = 0;
  for (int q = 0; q < 4; q++) { real a = SEG[q][0], b = SEG[q][1], len = (b - a) * clamp(share * W.rng.range(0.8, 1.2), 0, 1), p0 = a + (b - a - len) * W.rng.u(); W.pv[q] = {p0, p0 + len};
    int last = -1; for (real s = a + W.rng.range(8, 20); s < b - 8 && k < MAXO - 3; s += W.rng.range(24, 36)) { bool nice = s > p0 - 10 && s < p0 + len + 10; real u = W.rng.u(); if (nice && u > 0.16) continue;
      int kind = u < (nice ? 0.10 : 0.46) ? POTHOLE : u < (nice ? 0.0 : 0.70) ? PUDDLE : SINKHOLE; if (kind == last && kind != POTHOLE) kind = POTHOLE; last = kind;
      if (kind == PUDDLE) { real w = W.rng.range(3.2, 5.5), lim = 10.2 - w / 2; W.o[k++] = {PUDDLE, s, W.rng.range(-lim, lim), w, W.rng.range(5, 8.5), 0}; }
      else if (kind == SINKHOLE) { real w = W.rng.range(4.8, 7.5), lim = 9.8 - w / 2; W.o[k++] = {SINKHOLE, s, W.rng.range(-lim, lim), w, W.rng.range(7.5, 11), W.rng.range(0.38, 0.62)}; }
      else { int n = nice ? 1 : 2 + int(W.rng.u() * 2); real c = W.rng.range(-8, 8); for (int i = 0; i < n; i++) W.o[k++] = {POTHOLE, s + i * W.rng.range(2.4, 3.6), clamp(c + (i & 1 ? 1 : -1) * W.rng.range(0.8, 2.6), -9.4, 9.4), W.rng.range(1.1, 2.0), W.rng.range(1.2, 2.2), W.rng.range(0.13, 0.21)}; } } }
  W.no = k;
}

void resetWorld(u32 seed, real share) {
  memset(&W, 0, sizeof W); W.rng.a = seed * 2654435761u + 77; nEv = 0;
  course(share);
  int perm[N], form[N], slot[N]; for (int i = 0; i < N; i++) perm[i] = form[i] = slot[i] = i;
  int* all[3] = {perm, form, slot}; for (int* a : all) for (int i = N - 1; i > 0; i--) { int j = int(W.rng.u() * (i + 1)); int t = a[i]; a[i] = a[j]; a[j] = t; }
  for (int i = 0; i < N; i++) { Horse& h = W.h[i]; h.d = h.td = h.home = -9.35 + 1.7 * slot[i]; h.stam = 1; h.air = -1; h.state = STALL; h.persona = perm[i]; h.inObs = -1; h.homeT = W.rng.range(2, 6);
    h.form = form[i] / 11.0 - 0.5; h.mass = W.rng.range(455, 560); h.react = W.rng.range(0.02, 0.26); h.think = 1.2 + i * 0.03; h.rank = slot[i] + 1; h.rollS = -1; h.stride = W.rng.u(); }
  W.storm = W.stormP = -75; W.lead = W.cand = -1;
  for (auto& h : W.h) { h.p[0] = h.s; h.p[1] = h.d; h.p[2] = h.h; h.p[3] = h.v; h.p[4] = h.vd; h.p[5] = h.stride; }
}

// ---------- chọn làn và nhịp chạy ----------
real laneCost(int i, real c, const Persona& P) {
  Horse& h = W.h[i]; real cost = 0.09 * ab(c - h.d) + 0.12 * ab(c - h.td) + 0.05 * ab(c - h.home) + 0.9 * sat(ab(c) - 8.9);
  real ls = h.s + h.v * 1.2; int k = int(clamp(ls / 100, 0, NG - 1)); real gd = ab(c - W.g[k].d);
  cost -= P.gust * (1 - smooth(W.g[k].w - 1.2, W.g[k].w + 0.8, gd)) + 40 * track(curve, h.s + 25) * -c;                           // bám phía trong khúc cua
  for (int q = 0; q < W.no; q++) { const Obstacle& o = W.o[q]; real x = o.s - h.s; if (x < -1 || x > 48) continue; real e = ab(c - o.d) - o.w / 2; real near = 1 - 0.4 * sat(x / 48);
    cost += near * (o.kind == PUDDLE ? P.puddle * (0.6 + 0.8 * E.wet) : o.kind == SINKHOLE ? 1.5 * P.rough : 0.9 * P.rough) * (1 - smooth(0.2, 1.1, e)); }
  for (int j = 0; j < N; j++) { if (j == i) continue; const Horse& a = W.h[j]; real x = a.s - h.s, dd = ab(c - a.d); if (x < -4.5 || x > 16) continue;
    if (x < 3.4) { real side = a.d - h.d; bool cross = side * (c - h.d) > 0 && ab(c - h.d) > ab(side) - 1.25; if (cross) cost += 3.0 * (1 - sat((ab(x) - 3) / 1.5)); if (dd < 1.5) cost += 1.6 * (1.5 - dd); }
    else if (dd < 1.4) { real closing = h.v + 0.4 - a.v; cost += (closing > 0 ? 1.7 : 0.5) * (1 - x / 17) * (1 - dd / 2.4); if (x < 9 && a.state == RACING) cost -= P.draft * (h.stam < 0.8 ? 1.0 : 0.4) * (1 - dd / 1.8); } }
  return cost;
}

/** Trả về tốc độ ngang mong muốn. */
real think(int i) {
  Horse& h = W.h[i]; const Persona& P = PERSONA[h.persona]; if (h.state != RACING) return 0;
  h.homeT -= DT; if (h.homeT < 0) { h.homeT = W.rng.range(4, 9); h.home = clamp(h.home + W.rng.range(-5, 5), -8, 8); }
  h.think -= DT;
  if (h.think < 0) { h.think = 0.26 + 0.1 * W.rng.u(); real best = 1e9, bd = h.td; for (int k = 0; k < NLANE; k++) { real c2 = -9.75 + 0.65 * k, x = laneCost(i, c2, P); if (x < best) { best = x; bd = c2; } } if (best < laneCost(i, h.td, P) - 0.12) h.td = bd; }
  return clamp((h.td - h.d) * 1.15, -3.4, 3.4);
}

struct Tune { real cruise, form, roll, pack, sprint, drive, top, burn, rest, day; } T = {0.44, 0.10, 0.055, 0.06, 0.42, 9.0, 20.6, 0.0125, 0.0040, 0.0};
/** Mức gắng sức 0..1.1 mà con ngựa muốn dùng lúc này. */
real effort(Horse& h, real mean) {
  const Persona& P = PERSONA[h.persona]; int g = h.s < 500 ? 0 : h.s < 1000 ? 1 : h.s < 1500 ? 2 : 3;
  if (h.s - h.rollS >= 100 || h.rollS < 0) { h.rollS = h.s < 0 ? 0 : flr(h.s / 100) * 100; h.roll = W.rng.range(-1, 1); }          // như Unity: mỗi 100 m gieo lại
  real left = FINISH_S - h.s, e = T.cruise + P.pace[g] + T.form * h.form + T.roll * h.roll + T.pack * clamp((mean - h.s) / 25, -1, 1);
  if (left < SPRINT) e += T.sprint * smooth(SPRINT, SPRINT * 0.55, left) * (0.75 + 0.25 * h.roll);
  if (h.s < 45) e = 1.05;                                                                                                          // bật khỏi cổng
  return clamp(e, 0.2, 0.34 + 0.86 * smooth(0, 0.35, h.stam));                                                                     // cạn sức thì không ép thêm được
}

void stepHorse(int i, real mean) {
  Horse& h = W.h[i]; if (h.state == STALL) return; real want = think(i);
  const Persona& P = PERSONA[h.persona]; real acc = 0, k = track(curve, h.s);
  h.inv -= DT; h.bump -= DT; h.slip = mx(0, h.slip - DT);
  if (h.state == RACING) {
    if (h.react > 0) { h.react -= DT; return; }
    // núp gió, làn gió giật
    int dr = 0; for (int j = 0; j < N; j++) if (j != i && W.h[j].state == RACING) { real x = W.h[j].s - h.s; if (x > 2 && x < 9 && ab(W.h[j].d - h.d) < 1.3) dr = 1; } h.draft = dr;
    const Gust& g = W.g[int(clamp(h.s / 100, 0, NG - 1))]; h.gusting = h.s > 0 && ab(h.d - g.d) < g.w;
    // mặt đường
    int pud = 0, in = -1; real nice = paved(h.s), bowl = 0, up = 0;
    for (int q = 0; q < W.no; q++) { const Obstacle& o = W.o[q]; if (ab(h.s - o.s) > o.len / 2 || !isIn(o, h, o.kind == POTHOLE ? 0.1 : 0.2)) continue;
      if (o.kind == PUDDLE) pud = 1; else in = q;
      if (o.kind == SINKHOLE) { bowl = dip(h.s, h.d); up = (dip(h.s + 0.4, h.d) - dip(h.s - 0.4, h.d)) / 0.8; } }
    if (in >= 0 && in != h.inObs) { const Obstacle& o = W.o[in]; bool pot = o.kind == POTHOLE; emit(pot ? POT : SINK, i, h.v); h.stam = sat(h.stam - (pot ? 0.004 : 0.012));
      if (h.inv <= 0 && h.v > 7 && W.rng.u() < P.fail * (pot ? 1.5 : 1.1) * (1 + 0.8 * E.wet)) { h.stumV = h.v * (pot ? 0.74 : 0.66); h.stum = 0.8; h.inv = 1.6; emit(STUMBLE, i, in); } else h.v *= pot ? 0.985 : 0.97; }
    if (in >= 0) h.inObs = in; h.h = bowl; if (nice > 0.5 && !h.paved) { h.paved = 1; emit(PAVE, i); } else if (nice < 0.5) h.paved = 0;
    if (pud && !h.puddle) { emit(SPLASH, i, h.v); h.mud = sat(h.mud + 0.10 + 0.10 * E.wet); } h.puddle = pud;
    real grip = mix(0.95 - 0.38 * E.wet * (1 - 0.4 * P.mudder) - 0.15 * pud, 1.0 - 0.30 * E.wet, nice);
    // lực trên một kg: đẩy - cản gió - lún mặt đường - dốc
    real e = effort(h, mean); h.eff += (e - h.eff) * DT * 2.2; h.burst = h.eff > 0.80 && h.s > 60; if (h.burst && h.s > FINISH_S - SPRINT && h.gates < 4) { h.gates = 4; emit(SPRINTING, i); }
    real rel = h.v - E.wind - (h.gusting ? 9 : 0), drag = 0.5 * 1.2 * 1.15 * (dr ? 0.55 : 1) * rel * ab(rel) / h.mass;
    real sink = mix(0.34 + 0.50 * E.wet * (1 - 0.32 * P.mudder), 0.12 + 0.06 * E.wet, nice) + (pud ? 4.2 : 0) + (bowl < -0.02 ? 1.8 : 0), hill = G * (track(slope, h.s) + 0.7 * up);  // dốc nhỏ: sin x ~ x; nhựa phẳng gần như không lún
    real push = h.stum > 0.35 ? 0 : mn(T.drive * h.eff * mx(0, 1 - h.v / T.top), grip * 6.2);                         // lực đẩy không vượt được độ bám
    acc = push - (drag + sink * sat(h.v / 3) + hill);
    // sức bền: gắng càng mạnh càng tốn (bậc hai), lên dốc và bùn tốn thêm
    h.stam = sat(h.stam + DT * (T.rest - T.burn * (h.eff * h.eff * 2.2 + 0.25 * mx(0, hill) + 0.30 * E.wet * (1 - 0.35 * P.mudder))));
    h.mud = sat(h.mud + DT * E.wet * h.v / 2600 * (dr ? 2.2 : 1) * (1 - nice));
    // trượt chân: rẽ gấp khi đường trơn
    real side = ab(want - h.vd) / 0.16 + h.v * h.v * ab(k); if (h.slip <= 0 && h.inv <= 0 && h.v > 11 && side > grip * 17 && W.rng.u() < DT * 1.4 * E.wet) { h.slip = 0.55; h.stum = 0.45; h.stumV = h.v * 0.88; h.inv = 2.5; h.vd += (want > 0 ? 1 : -1) * 0.8; emit(SLIP, i); }
    // bị chắn: hãm theo con phía trước
    real cap = 99; for (int j = 0; j < N; j++) if (j != i) { const Horse& a = W.h[j]; real x = a.s - h.s, dd = ab(a.d - h.d); if (x > 1.7 && x < 7 && dd < 0.98) cap = mn(cap, a.v + 1.5 * (x - 2.95) + 3.5 * smooth(0.75, 0.98, dd)); }
    if (cap < h.v) acc = mn(acc, clamp((cap - h.v) * 5, -9, 0));
  } else {                                                         // về đích: chậm dần, qua nước kiệu rồi dừng
    h.h = 0; real rem = h.stopS - h.s, vt = mn(root(2 * 4.6 * mx(rem - 0.05, 0)), 19); if (rem < 6) vt = mn(vt, 0.5 + rem * 0.75); if (rem < 0.25) vt = 0; h.eff = 0.2; acc = clamp((vt - h.v) * 9, -9, 2); h.burst = h.draft = h.gusting = 0; h.stam = sat(h.stam + DT * 0.01);
    for (int j = 0; j < N; j++) if (j != i) { const Horse& a = W.h[j]; real x = a.s - h.s; if (x > 1.2 && x < 6 && ab(a.d - h.d) < 0.98) acc = mn(acc, clamp((a.v + 1.8 * (x - 3.2) - h.v) * 6, -12, 2)); }
    want = clamp((h.td - h.d) * 1.6, -3, 3) * sat(h.v / 6);
  }
  h.stum = mx(0, h.stum - DT); if (h.stumV > 0) { h.v -= 46 * DT; if (h.v <= h.stumV) { h.v = h.stumV; h.stumV = 0; } }
  h.v = clamp(h.v + acc * DT, 0, VMAX);
  // ngang: gió tạt và lực ly tâm đẩy ngựa lệch, chân phải chống lại trong giới hạn độ bám
  if (h.state == RACING) want = want * sat(h.v / 10) * smooth(2.5, 9, h.s) * (h.stum > 0 ? 0.4 : 1) + 0.030 * E.cross - 0.16 * k * h.v * h.v * (0.4 + E.wet);
  real room = DMAX - (want > 0 ? h.d : -h.d); want = clamp(want, -mx(room, 0) * 3.5, mx(room, 0) * 3.5);
  real q = (h.slip > 0 ? 0.35 : 1) / 0.16; h.vd += (want - h.vd) * (q * DT / (1 + q * DT));
  h.d = clamp(h.d + h.vd * DT, -DMAX, DMAX); h.s += h.v * DT / clamp(1 - k * h.d, 0.85, 1.15);                                       // chạy vòng ngoài thì đường dài hơn
  h.stride += h.v * DT / strideLen(h.v);
}

// Va chạm hai elip: đẩy nhau ra theo khối lượng, truyền vận tốc ngang; đủ mạnh thì báo "chen nhau"
void collide() {
  for (int it = 0; it < 2; it++) for (int i = 0; i < N; i++) for (int j = i + 1; j < N; j++) { Horse &a = W.h[i], &b = W.h[j]; if (a.state == STALL) continue;
    real x = (b.s - a.s) / (LEN + 0.15); if (ab(x) >= 1) continue; real y = b.d - a.d, sg = y > 0 || (y == 0 && i & 1) ? 1 : -1, r = root(1 - x * x), pen = (WID + 0.16) * r - ab(y), wa = b.mass / (a.mass + b.mass), wb = 1 - wa;
    if (pen > 0) { real p = sg * pen * 9 * DT; a.d = clamp(a.d - p * wa, -DMAX, DMAX); b.d = clamp(b.d + p * wb, -DMAX, DMAX); }
    real soft = pen + 0.3; if (soft > 0 && it == 0) { real rel = (b.vd - a.vd) * sg, imp = 2 * (mn(soft, 0.6) * 5 + mx(-rel, 0) * 7) * DT * sg * r; a.vd -= imp * wa; b.vd += imp * wb;
      if (-rel > 0.65 && pen > -0.10 && a.bump <= 0 && b.bump <= 0 && a.v > 8) { a.bump = b.bump = 2.5; a.v -= 0.25; b.v -= 0.25; emit(BUMP, i, j, -rel); } } }
}

void ranks() {
  int ord[N], n = 0; for (int i = 0; i < N; i++) if (W.h[i].state <= RACING) ord[n++] = i;
  for (int i = 1; i < n; i++) for (int j = i; j > 0 && W.h[ord[j]].s > W.h[ord[j - 1]].s; j--) { int t = ord[j]; ord[j] = ord[j - 1]; ord[j - 1] = t; }
  for (int i = 0; i < n; i++) W.h[ord[i]].rank = W.finished + 1 + i;
  if (W.finished || !n || W.h[ord[0]].s < 30) return; int l = ord[0];
  if (l == W.lead) { W.candT = 0; return; } if (l != W.cand) { W.cand = l; W.candT = 0; } if ((W.candT += DT) > 0.35) { emit(LEAD, l, W.lead); W.lead = l; W.candT = 0; }
}

void gates() {
  for (int g = 0; g < 3; g++) { if (!W.passed[g]) for (int i = 0; i < N; i++) if (W.h[i].state == RACING && W.h[i].s >= GATE[g]) { W.passed[g] = 1; emit(SPLIT, g, i, W.time); break; }
    if (W.passed[g] && !W.shut[g]) { real last = 1e9; for (auto& h : W.h) last = mn(last, h.s); if (last > GATE[g] + 7) { W.shut[g] = 1; emit(GATE_SHUT, g); } } }   // cổng sập sau con cuối, chắn bão lại
  for (;;) {                                                       // về đích: theo đúng thứ tự thời gian trong bước
    int bi = -1; real bt = -1; for (int i = 0; i < N; i++) { Horse& h = W.h[i]; if (h.state != RACING || h.s < FINISH_S) continue; real t = (h.s - FINISH_S) / mx(h.v, 0.1); if (t > bt) { bt = t; bi = i; } }
    if (bi < 0) return; Horse& h = W.h[bi]; h.state = DONE; h.rank = h.place = ++W.finished; h.finT = W.time - bt; int row = (h.place - 1) / 4; h.stopS = 2038 - 5.0 * row;
    real best = 99; for (int k = 0; k < 4; k++) { real sd = -6 + 4 * k + (row & 1 ? 1.5 : 0); bool used = false; for (auto& o : W.h) if (&o != &h && o.state == DONE && (o.place - 1) / 4 == row && ab(o.td - sd) < 1) used = true; if (!used && ab(sd - h.d) < best) { best = ab(sd - h.d); h.td = sd; } }
    emit(FINISH, bi, h.place, h.finT); }
}

void stormStep() {
  real last = 1e9; for (auto& h : W.h) if (h.state == RACING) last = mn(last, h.s);
  W.stormP = W.storm; if (E.storm < 0.5) { W.storm = mx(-900, W.storm - 60 * DT); W.stormV = 0; return; }
  real tgt = last > 1e8 ? 1985 : last - 40 - 7 * (smooth(0, 1, ab(W.time * 0.09 - 2 * flr(W.time * 0.045) - 1)) * 2 - 1); if (W.storm < last - 160 && last < 1e8) W.storm = last - 160;
  real want = clamp((last > 1e8 ? 0 : 16) + (tgt - W.storm) * 0.7, 0, 30); W.stormV += clamp(want - W.stormV, -14 * DT, 14 * DT); if (last > 1e8) W.stormV = mn(W.stormV, mx(0, 1985 - W.storm));
  W.storm = mx(W.storm, mn(W.storm + W.stormV * DT, last > 1e8 ? 1985 : last - 16));
}

void tick() {
  for (auto& h : W.h) { h.p[0] = h.s; h.p[1] = h.d; h.p[2] = h.h; h.p[3] = h.v; h.p[4] = h.vd; h.p[5] = h.stride; }
  W.stormP = W.storm; if (!W.running) return;
  W.time += DT; real mean = 0; int n = 0; for (auto& h : W.h) if (h.state == RACING) mean += h.s, n++; if (n) mean /= n;
  for (int i = 0; i < N; i++) stepHorse(i, mean);
  collide(); gates(); ranks(); stormStep();
}
}  // namespace

// ---------- cửa sổ sang JS ----------
EXPORT real* horses_ptr() { return outH; }
EXPORT real* head_ptr() { return outG; }
EXPORT real* events_ptr() { return outEv; }
EXPORT real* setup_ptr() { return outS; }
EXPORT real* terrain_ptr() { return outT; }
EXPORT int horse_cols() { return COLS; }
EXPORT int terrain_len() { return NT; }
EXPORT int event_count() { return nEv; }
EXPORT void clear_events() { nEv = 0; }
EXPORT void terrain() { for (int i = 0; i < NT; i++) { slope[i] = outT[i]; curve[i] = outT[NT + i]; } }
EXPORT void env(real wet, real wind, real cross, real storm) { E = {sat(wet), clamp(wind, -16, 16), clamp(cross, -16, 16), storm}; }
EXPORT void tune(int i, real v) { reinterpret_cast<real*>(&T)[i] = v; }               // chỉ dùng khi cân bằng
/** share: phần đường nhựa phẳng trong mỗi chặng (0..1), tuỳ bản đồ. */
EXPORT int reset(u32 seed, real share) {
  resetWorld(seed, share); real* p = outS; for (auto& g : W.g) { *p++ = g.d; *p++ = g.w; }
  for (int i = 0; i < W.no; i++) { auto& o = W.o[i]; *p++ = o.kind; *p++ = o.s; *p++ = o.d; *p++ = o.w; *p++ = o.len; *p++ = o.depth; }
  p = outS + NG * 2 + MAXO * 6; for (auto& v : W.pv) { *p++ = v.a; *p++ = v.b; } return W.no;
}
EXPORT void go() { if (W.running) return; W.running = 1; for (auto& h : W.h) h.state = RACING; }
EXPORT void step() { tick(); }
EXPORT void publish(real a) {
  real last = 1e9; int lead = 0;
  for (int i = 0; i < N; i++) { Horse& h = W.h[i]; real* o = outH + i * COLS; real st = mix(h.p[5], h.stride, a); last = mn(last, h.s); if (h.s > W.h[lead].s) lead = i;
    o[0] = mix(h.p[0], h.s, a); o[1] = mix(h.p[1], h.d, a); o[2] = mix(h.p[2], h.h, a); o[3] = mix(h.p[3], h.v, a); o[4] = mix(h.p[4], h.vd, a); o[5] = st - flr(st); o[6] = st; o[7] = gaitOf(o[3]);
    o[8] = h.state; o[9] = h.stam; o[10] = h.eff; o[11] = h.draft; o[12] = h.stum; o[13] = h.rank; o[14] = h.place; o[15] = h.burst; o[16] = h.gusting; o[17] = 0; o[18] = h.finT; o[19] = h.persona; o[20] = h.mud; o[21] = h.slip; }
  outG[0] = W.running ? mx(0, W.time - DT * (1 - a)) : 0; outG[1] = mix(W.stormP, W.storm, a); outG[2] = W.finished; outG[3] = W.finished == N; outG[4] = last; outG[5] = lead;
}
