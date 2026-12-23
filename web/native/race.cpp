// VÓ BÃO: mô phỏng cuộc đua. C++ thuần, không libc, bước cố định 1/120 s, tất định theo hạt giống.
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

// ---------- hằng số luật chơi ----------
constexpr int N = 12, NG = 20, MAXO = 16, SLOT = 5, NLANE = 31;
constexpr real DT = 1.0 / 120, CRUISE = 16.3, BURST = 3.2, GUST = 1.3, DRAFT = 0.5, VMAX = 21.5, DMAX = 10.4;
constexpr real AIR = 0.75, JUMP_H = 1.05, CLEAR_H = 0.22, LEN = 2.6, WID = 0.9;
constexpr real T_PERFECT = 0.09, T_GOOD = 0.17;
constexpr real GATE[4] = {500, 1000, 1500, 2000};
constexpr int PASS[4] = {9, 6, 3, 3};
constexpr real HOOF_PH[4] = {0.0, 0.13, 0.30, 0.45};

enum State { STALL, RACING, OUT, DONE };
enum Ev { BEAT_PERFECT, BEAT_GOOD, BEAT_MISS, JUMP, LAND, CLEAN_JUMP, STUMBLE, SPLASH, OVERTAKE, GATE_SHUT, SWALLOWED, PLAYER_OUT, FINISH, GUST_IN, DRAFT_IN, HOOF };

struct Obstacle { int puddle; real s, d, w, len; };
struct Gust { real d, w; };
struct Ctrl { real steer; bool burst, tap, jump; };

// Tính cách AI: pace = nhịp riêng theo 4 chặng (m/s), sd = sai số gõ nhịp (s)
struct Persona { real pace[4], sd, gust, draft, hurdle, puddle, fail, sprint; };
constexpr Persona PERSONA[N] = {
  //  chặng 1..4                 sd    gió  núp  rào  vũng trượt sprint
  {{0.00, 0.00, 0.00, 0.00}, .030, 1.8, 0.8, 0.5, 2.2, .00, 240},   // 0 Hạt Dẻ khi tự chạy
  {{0.55, 0.30, 0.00,-0.25}, .110, 0.8, 0.0, 0.7, 1.2, .10, 160},   // 1 dẫn đầu từ đầu
  {{-.25, 0.00, 0.20, 0.50}, .110, 0.8, 0.8, 0.8, 1.3, .08, 260},   // 2 về cuối mới bứt
  {{-.05, 0.05, 0.05, 0.15}, .120, 0.5, 1.8, 0.8, 1.3, .10, 200},   // 3 chuyên núp gió
  {{0.05, 0.05, 0.05, 0.05}, .115, 0.8, 0.4,-0.5, 1.0, .22, 180},   // 4 mê nhảy, thỉnh thoảng hỏng
  {{0.10, 0.05, 0.05, 0.00}, .125, 0.8, 0.5, 1.6, 3.2, .20, 190},   // 5 nhát nước
  {{0.00, 0.10, 0.10, 0.05}, .100, 1.8, 0.2, 0.8, 1.2, .08, 180},   // 6 săn làn gió
  {{0.10, 0.10, 0.10, 0.10}, .105, 0.7, 0.4, 0.9, 1.4, .05, 210},   // 7 đều đặn
  {{0.35,-0.05, 0.25,-0.05}, .150, 0.9, 0.2, 0.3, 0.5, .25, 120},   // 8 bốc đồng
  {{-.10, 0.15, 0.00, 0.25}, .100, 0.7, 1.0, 0.9, 1.4, .06, 230},   // 9 lão luyện
  {{-.15,-0.05, 0.15, 0.20}, .130, 0.6, 0.7, 1.2, 1.4, .12, 220},   // 10 ì mà bền
  {{0.20, 0.10, 0.05, 0.10}, .115, 1.1, 0.0, 0.5, 0.9, .15, 150},   // 11 hung hăng
};

struct Horse {
  real s, d, h, v, vd, stride, ember, stum, inv, air, jcd, gateV, outT, outV, outS, stumV, react, finT;
  int state, combo, draft, burst, lock, rank, place, gusting, puddle, gates, judged, beatN, slot;
  int persona; real form, planB, td, think, home, homeT, jumpLead; int jumpObs;      // AI
  real p[6];                                                                        // s,d,h,v,vd,stride của bước trước (nội suy)
};

struct World {
  Horse h[N]; Gust g[NG]; Obstacle o[MAXO]; int no;
  Rng rng; real time, storm, stormV, stormP; int running, finished, passed[4], autop, shownRank; real rankT, gustT, draftT, day[4];
} W;

constexpr int COLS = 20, HEAD = 16, EVMAX = 256;
real outH[N * COLS], outG[HEAD], outEv[EVMAX * 5], outS[NG * 4 + MAXO * 5]; int nEv;
void emit(Ev t, real a = 0, real b = 0, real c = 0, real d = 0) { if (nEv < EVMAX) { real* e = outEv + 5 * nEv++; e[0] = t; e[1] = a; e[2] = b; e[3] = c; e[4] = d; } }

inline real strideLen(real v) { return mn(7.2, 1.6 + 0.36 * v); }                    // m mỗi sải
inline real beatPeriod(real v) { return mx(0.6, 2 * strideLen(v) / mx(v, 2.0)); }    // 1 nhịp = 2 sải, khoá theo vó
inline real gaitOf(real v) { constexpr real b[5] = {0, 1.6, 4, 8, 14}; for (int i = 1; i < 5; i++) if (v < b[i]) return i - 1 + (v - b[i - 1]) / (b[i] - b[i - 1]); return 4; }
inline bool isIn(const Obstacle& o, const Horse& h, real pad) { return ab(h.d - o.d) < o.w / 2 + pad; }

// ---------- dựng đường ----------
void course() {
  real d = W.rng.range(-5, 5);
  for (auto& g : W.g) { real nd; do nd = d + W.rng.range(-9, 9); while (ab(nd) > 7.8 || ab(nd - d) < 3); g = {d, W.rng.range(2.2, 2.6)}; d = nd; }
  int kinds[14]; for (int i = 0; i < 14; i++) kinds[i] = i >= 8;
  for (int i = 13; i > 0; i--) { int j = int(W.rng.u() * (i + 1)); int t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
  // các đoạn được phép đặt (tránh xuất phát, cổng ±40, cầu, đích)
  constexpr real SEG[5][2] = {{165, 455}, {545, 890}, {1045, 1455}, {1545, 1885}, {0, 0}}; constexpr int CNT[4] = {3, 4, 4, 3};
  int k = 0;
  for (int q = 0; q < 4; q++) { real a = SEG[q][0], step = (SEG[q][1] - a) / CNT[q];
    for (int i = 0; i < CNT[q]; i++, k++) { int p = kinds[k]; real w = p ? W.rng.range(3.2, 5.5) : W.rng.range(5, 8), lim = 10.2 - w / 2;
      W.o[k] = {p, a + step * (i + W.rng.range(0.12, 0.88)), W.rng.range(-lim, lim), w, p ? W.rng.range(5, 8.5) : 0.6}; } }
  for (int i = 1; i < k; i++) if (W.o[i].s - W.o[i - 1].s < 45) W.o[i].s = W.o[i - 1].s + 45;       // vẫn nằm trong đoạn vì bước >= 85
  W.no = k;
}

void resetWorld(u32 seed) {
  int ap = W.autop; memset(&W, 0, sizeof W); W.autop = ap; W.rng.a = seed * 2654435761u + 77; nEv = 0;
  course();
  int perm[N]; for (int i = 0; i < N; i++) perm[i] = i; for (int i = N - 1; i > 1; i--) { int j = 1 + int(W.rng.u() * i); int t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  // hạng phong độ hôm nay của 11 đối thủ: rải đều rồi xáo, để luôn có con yếu và con mạnh
  int form[N]; for (int i = 1; i < N; i++) form[i] = i - 1; for (int i = N - 1; i > 1; i--) { int j = 1 + int(W.rng.u() * i); int t = form[i]; form[i] = form[j]; form[j] = t; }
  for (int i = 0; i < N; i++) { Horse& h = W.h[i]; int slot = i == 0 ? SLOT : (i <= SLOT ? i - 1 : i); h.slot = slot;
    h.d = h.td = h.home = -9.35 + 1.7 * slot; h.ember = 1; h.air = -1; h.state = STALL; h.persona = i == 0 ? 0 : perm[i]; h.jumpObs = -1; h.judged = -1; h.homeT = W.rng.range(2, 6);
    h.form = i == 0 ? 0 : (form[i] / 10.0 - 0.5); h.react = i == 0 ? 0.02 : W.rng.range(0.03, 0.28); h.think = 1.2 + i * 0.03; h.planB = 1 + 0.2 * W.rng.u(); h.rank = slot + 1; }
  for (auto& x : W.day) x = W.rng.range(-1, 1); W.storm = W.stormP = -75; W.shownRank = SLOT + 1;
  for (auto& h : W.h) { h.p[0] = h.s; h.p[1] = h.d; h.p[2] = h.h; h.p[3] = h.v; h.p[4] = h.vd; h.p[5] = h.stride; }
}

// ---------- AI ----------
real laneCost(int i, real c, const Persona& P) {
  Horse& h = W.h[i]; real cost = 0.09 * ab(c - h.d) + 0.12 * ab(c - h.td) + 0.05 * ab(c - h.home) + 0.9 * sat(ab(c) - 8.9);
  real ls = h.s + h.v * 1.2; int k = int(clamp(ls / 100, 0, NG - 1)); real gd = ab(c - W.g[k].d);
  cost -= P.gust * (1 - smooth(W.g[k].w - 1.2, W.g[k].w + 0.8, gd));
  for (int q = 0; q < W.no; q++) { const Obstacle& o = W.o[q]; real x = o.s - h.s; if (x < -1 || x > 48) continue; real e = ab(c - o.d) - o.w / 2; real near = 1 - 0.4 * sat(x / 48);
    cost += near * (o.puddle ? P.puddle : P.hurdle) * (1 - smooth(0.2, 1.1, e)); }
  for (int j = 0; j < N; j++) { if (j == i) continue; const Horse& a = W.h[j]; real x = a.s - h.s, dd = ab(c - a.d); if (x < -4.5 || x > 16) continue;
    if (x < 3.4) { real side = a.d - h.d; bool cross = side * (c - h.d) > 0 && ab(c - h.d) > ab(side) - 1.25; if (cross) cost += 3.0 * (1 - sat((ab(x) - 3) / 1.5)); if (dd < 1.5) cost += 1.6 * (1.5 - dd); }
    else if (dd < 1.4) { real closing = h.v + 0.4 - a.v; cost += (closing > 0 ? 1.7 : 0.5) * (1 - x / 17) * (1 - dd / 2.4); if (x < 9 && a.state == RACING) cost -= P.draft * (h.ember < 0.8 ? 1.0 : 0.3) * (1 - dd / 1.8); } }
  return cost;
}

Ctrl think(int i) {
  Horse& h = W.h[i]; const Persona& P = PERSONA[h.persona]; Ctrl c{};
  if (h.state != RACING) return c;
  h.homeT -= DT; if (h.homeT < 0) { h.homeT = W.rng.range(4, 9); h.home = clamp(h.home + W.rng.range(-5, 5), -8, 8); }
  h.think -= DT;
  if (h.think < 0) { h.think = 0.26 + 0.1 * W.rng.u(); real best = 1e9, bd = h.td; for (int k = 0; k < NLANE; k++) { real c2 = -9.75 + 0.65 * k, x = laneCost(i, c2, P); if (x < best) { best = x; bd = c2; } } if (best < laneCost(i, h.td, P) - 0.12) h.td = bd; }
  c.steer = clamp((h.td - h.d) * 1.15, -3.4, 3.4) / 5.5;
  // nhảy rào: canh trước, đôi khi hỏng
  for (int q = 0; q < W.no; q++) { const Obstacle& o = W.o[q]; real x = o.s - h.s; if (o.puddle || x < 0 || x > 30) continue;
    if (h.jumpObs != q) { h.jumpObs = q; h.jumpLead = W.rng.u() < P.fail ? W.rng.range(-0.1, 0.03) : clamp(AIR / 2 + 0.05 * W.rng.gauss(), 0.22, 0.55); }
    if (isIn(o, h, 0.6) && x < h.v * h.jumpLead) c.jump = true; }
  // gõ nhịp với sai số riêng
  real B = h.stride / 2; if (B >= h.planB) { c.tap = true; real sd = P.sd; h.planB = flr(B + 0.5) + 1 + clamp(W.rng.gauss() * sd / beatPeriod(h.v), -0.45, 0.45); }
  // bứt tốc: giành suất qua cổng, dốc hết ở chặng cuối
  int g = h.gates; real dist = GATE[g] - h.s;
  if (g < 3) { int cut = PASS[g]; bool tight = h.rank >= cut - 1 && h.rank <= cut + 3; c.burst = dist < P.sprint && (i == 0 ? h.rank > 1 : tight) && h.ember > (h.burst ? 0.12 : 0.35);
    if (i == 0 && h.ember > (h.burst ? 0.72 : 0.97) && h.s > 60) c.burst = true;
    if (h.persona == 1 && h.s > 20 && h.s < 110) c.burst = true;
    if (h.persona == 8 && h.ember > (h.burst ? 0.55 : 0.95)) c.burst = true; }
  else c.burst = dist < 40 + h.ember / 0.16 * 19 * (0.75 + P.sprint / 800) || h.ember > (h.burst ? 0.8 : 0.98);
  return c;
}

// Phong độ + nhịp chặng + co giãn nhẹ theo người chơi và cả đoàn (chỉ AI)
struct Tune { real base[4], form, ahead, behind, pack, day, fday; } T = {{-1.7, -1.5, 0.05, -0.9}, 1.4, 1.1, 2.2, 0.05, 1.3, 1.8};
real aiPace(int i, real mean) {
  const Horse& h = W.h[i]; const Persona& P = PERSONA[h.persona]; int g = h.gates > 3 ? 3 : h.gates; real x = P.pace[g] + T.base[g] + T.form * h.form;
  const Horse& p = W.h[0]; if (p.state == RACING) { real gap = h.s - p.s; x += gap > 0 ? -T.ahead * sat((gap - 5) / 30) : T.behind * (g == 3 ? sat(-gap / 18) : sat((-gap - 4) / 30)); }
  x += T.day * W.day[g] * (g == 3 ? T.fday : g ? 1 : 0.5);
  return x + clamp((mean - h.s) / 30, -1, 1) * T.pack;
}

// ---------- luật cho một con ----------
void judge(int i) {
  Horse& h = W.h[i]; if (h.v < 5) return; real B = h.stride / 2; int k = int(flr(B + 0.5)); if (k <= h.judged) return;
  h.judged = k; h.beatN = k; real e = (B - k) * beatPeriod(h.v), a = ab(e);
  if (a <= T_PERFECT) { h.combo = h.combo < 10 ? h.combo + 1 : 10; h.ember = sat(h.ember + 0.012); if (!i) emit(BEAT_PERFECT, h.combo, e); }
  else if (a <= T_GOOD) { if (h.combo < 6) h.combo++; if (!i) emit(BEAT_GOOD, h.combo, e); }
  else { h.combo /= 2; if (!i) emit(BEAT_MISS, h.combo, e); }
}

void stepHorse(int i, const Ctrl& c, real mean) {
  Horse& h = W.h[i]; real vt = 0, acc = 5.2, dec = 3.5; bool player = i == 0;
  if (h.state == STALL) return;
  if (h.state == RACING) {
    if (h.react > 0) { h.react -= DT; return; }
    if (c.tap) judge(i);
    int bn = int(flr(h.stride / 2 + 0.5)); if (bn - h.beatN > 3) { h.beatN = bn - 3; if (h.combo > 0) h.combo--; }
    // núp gió
    int dr = 0; for (int j = 0; j < N; j++) if (j != i && W.h[j].state == RACING) { real x = W.h[j].s - h.s; if (x > 2 && x < 9 && ab(W.h[j].d - h.d) < 1.3) dr = 1; }
    if (player) { W.draftT -= DT; if (dr) { if (!h.draft && W.draftT < 0) emit(DRAFT_IN); W.draftT = 0.6; } } h.draft = dr;
    const Gust& g = W.g[int(clamp(h.s / 100, 0, NG - 1))]; int gu = h.s > 0 && ab(h.d - g.d) < g.w;
    if (player) { W.gustT -= DT; if (gu) { if (!h.gusting && W.gustT < 0) emit(GUST_IN, int(clamp(h.s / 100, 0, NG - 1))); W.gustT = 0.4; } } h.gusting = gu;
    // than hồng
    if (h.ember <= 0) h.lock = 1; if (h.ember >= 0.2) h.lock = 0;
    h.burst = c.burst && !h.lock && h.stum <= 0 && h.s > 1;
    h.ember = sat(h.ember + DT * (h.burst ? -0.16 : dr ? 0.09 : 0.026));
    vt = CRUISE * (1 + 0.006 * h.combo) + (h.burst ? BURST : 0) + (gu ? GUST : 0) + (dr ? DRAFT : 0);
    if (!player) vt += aiPace(i, mean);
    vt = mn(vt, player ? VMAX : VMAX + 0.6);
    // chướng ngại
    int pud = 0;
    for (int q = 0; q < W.no; q++) { const Obstacle& o = W.o[q];
      if (o.puddle) { if (ab(h.s - o.s) < o.len / 2 && isIn(o, h, 0.2) && h.air < 0) pud = 1; }
      else if (h.s < o.s && h.s + h.v * DT >= o.s && isIn(o, h, 0.25)) {
        if (h.air >= 0 && h.h > CLEAR_H) { h.v += 0.6; h.ember = sat(h.ember + 0.06); emit(CLEAN_JUMP, i, q); }
        else if (h.inv <= 0) { h.stumV = h.v * 0.55; h.stum = 0.8; h.inv = 1.2; h.ember = sat(h.ember - 0.1); h.combo /= 2; emit(STUMBLE, i, q); } } }
    if (pud) { if (!h.puddle) emit(SPLASH, i, h.v); vt -= 2.5; dec = 7; } h.puddle = pud;
    // nhảy
    h.jcd -= DT; if (c.jump && h.air < 0 && h.jcd <= 0 && h.v > 5 && h.stum <= 0.3) { h.air = 0; emit(JUMP, i); }
    acc *= smooth(-0.25, 0.35, h.s + h.v * 0.1 + 0.02);
  } else if (h.state == OUT) {                                     // ghìm cương, bão trôi qua
    h.outT += DT; vt = h.outV * (1 - smooth(0, 4, h.outT)); if (h.outS > 0) { real rem = h.outS - h.s; vt = rem < 0.2 ? 0 : mn(vt, root(2 * 6.4 * rem)); } dec = 12; h.burst = 0; h.draft = 0; h.gusting = 0;
  } else {                                                         // về đích: chậm dần rồi dừng trước 2030
    real rem = h.outV - h.s; vt = mn(root(2 * 5.6 * mx(rem - 0.05, 0)) , 19); if (rem < 0.3) vt = 0; dec = 9; acc = 2; h.burst = 0; h.draft = 0; h.gusting = 0;
  }
  if (h.air >= 0) { h.air += DT; real u = h.air / AIR; h.h = 4 * JUMP_H * u * (1 - u); if (u >= 1) { h.air = -1; h.h = 0; h.jcd = 0.12; emit(LAND, i); } }
  h.inv -= DT; h.stum = mx(0, h.stum - DT);
  if (h.stumV > 0) { h.v -= 60 * DT; if (h.v <= h.stumV) { h.v = h.stumV; h.stumV = 0; } }
  // bị chắn: hãm theo con phía trước
  real cap = 99; for (int j = 0; j < N; j++) if (j != i) { const Horse& a = W.h[j]; real x = a.s - h.s, dd = ab(a.d - h.d); if (x > 1.7 && x < 7 && dd < 0.98) cap = mn(cap, a.v + 1.5 * (x - 2.95) + 3.5 * smooth(0.75, 0.98, dd)); }
  if (cap < vt) { vt = mx(cap, 0); if (cap < h.v) dec = 9; }
  real dv = vt - h.v; real a = h.state == OUT || h.state == DONE ? dv * 12 : dv * (dv < 0 ? (dec > 5 ? 5 : 1.3) : 1.1); h.v = mx(0, h.v + DT * clamp(a, -dec, acc));
  // ngang
  real want = 0; if (h.state == RACING) want = c.steer * 5.5 * sat(h.v / 10) * smooth(2.5, 9, h.s) * (h.stum > 0 ? 0.4 : 1) * (h.air >= 0 ? 0.55 : 1);
  else if (h.state == DONE) want = clamp((h.td - h.d) * 1.6, -3, 3) * sat(h.v / 6);
  real room = DMAX - (want > 0 ? h.d : -h.d); want = clamp(want, -mx(room, 0) * 3.5, mx(room, 0) * 3.5);
  real k = 1 / 0.16; h.vd += (want - h.vd) * (k * DT / (1 + k * DT));
  h.d = clamp(h.d + h.vd * DT, -DMAX, DMAX); h.s += h.v * DT;
  real s0 = h.stride; h.stride += h.v * DT / strideLen(h.v);
  if (player && h.air < 0 && h.v > 0.3) for (int f = 0; f < 4; f++) if (flr(h.stride - HOOF_PH[f]) > flr(s0 - HOOF_PH[f])) emit(HOOF, f, h.v);
}

void collide() {
  for (int it = 0; it < 2; it++) for (int i = 0; i < N; i++) for (int j = i + 1; j < N; j++) { Horse &a = W.h[i], &b = W.h[j]; if (a.state == STALL) continue;
    real x = (b.s - a.s) / (LEN + 0.15); if (ab(x) >= 1) continue; real y = b.d - a.d, sg = y > 0 || (y == 0 && i & 1) ? 1 : -1, r = root(1 - x * x), pen = (WID + 0.16) * r - ab(y);
    if (pen > 0) { real p = sg * pen * 9 * DT * 0.5; a.d = clamp(a.d - p, -DMAX, DMAX); b.d = clamp(b.d + p, -DMAX, DMAX); }
    real soft = pen + 0.3; if (soft > 0 && it == 0) { real rel = (b.vd - a.vd) * sg, imp = (mn(soft, 0.6) * 5 + mx(-rel, 0) * 7) * DT * sg * r; a.vd -= imp; b.vd += imp; } }
}

void ranks() {
  int ord[N], n = 0; for (int i = 0; i < N; i++) if (W.h[i].state <= RACING) ord[n++] = i;
  for (int i = 1; i < n; i++) for (int j = i; j > 0 && W.h[ord[j]].s > W.h[ord[j - 1]].s; j--) { int t = ord[j]; ord[j] = ord[j - 1]; ord[j - 1] = t; }
  for (int i = 0; i < n; i++) W.h[ord[i]].rank = W.finished + 1 + i;
  Horse& p = W.h[0]; if (p.state != RACING) return;
  if (p.rank == W.shownRank || p.s < 25) { W.rankT = 0; if (p.s < 25) W.shownRank = p.rank; } else if ((W.rankT += DT) > 0.22) { emit(OVERTAKE, W.shownRank, p.rank); W.shownRank = p.rank; W.rankT = 0; }
}

void gates() {
  for (;;) {                                                       // xử lý theo đúng thứ tự thời gian trong bước
    int bi = -1; real bt = -1; for (int i = 0; i < N; i++) { Horse& h = W.h[i]; if (h.state != RACING || h.s < GATE[h.gates]) continue; real t = (h.s - GATE[h.gates]) / mx(h.v, 0.1); if (t > bt) { bt = t; bi = i; } }
    if (bi < 0) return;
    Horse& h = W.h[bi]; int g = h.gates++; W.passed[g]++;
    if (g == 3) { h.state = DONE; h.rank = h.place = ++W.finished; h.finT = W.time - bt; h.outV = 2029 - 1.7 * (h.place - 1);
      real best = 99; for (int k = 0; k < 5; k++) { real sd = -7 + 3.5 * k; bool used = false; for (auto& o : W.h) if (&o != &h && o.state == DONE && ab(o.td - sd) < 1) used = true; if (!used && ab(sd - h.d) < best) { best = ab(sd - h.d); h.td = sd; } }
      emit(FINISH, bi, h.place, h.finT); continue; }
    if (W.passed[g] == PASS[g]) { emit(GATE_SHUT, g, bi, PASS[g]); ranks();
      for (int r = PASS[g] + 1; r <= N; r++) { int i = -1; for (int k = 0; k < N; k++) if (W.h[k].state == RACING && W.h[k].gates <= g && (i < 0 || W.h[k].s > W.h[i].s)) i = k;
        if (i < 0) break; Horse& o = W.h[i]; o.state = OUT; o.outT = 0; o.outV = o.v; o.outS = 500 * (g + 1) - o.s > 24 ? 500 * (g + 1) - 4.5 - 0.35 * r : 0; o.rank = o.place = r; o.finT = W.time; emit(SWALLOWED, i, g, r); if (!i) emit(PLAYER_OUT, g, r); } }
  }
}

void stormStep() {
  real last = 1e9; int g = 0; for (auto& h : W.h) if (h.state == RACING && h.s < last) { last = h.s; g = h.gates; }
  W.stormP = W.storm; real tgt, cap = 1e9, ff = 0;
  if (last > 1e8) tgt = 1985;
  else { tgt = last - 38 - 5 * (smooth(0, 1, ab(W.time * 0.11 - 2 * flr(W.time * 0.055) - 1)) * 2 - 1); real dist = GATE[g] - last; tgt += 11 * (1 - smooth(30, 160, dist)); cap = last - 16; ff = 16; }
  real want = clamp(ff + (tgt - W.storm) * 0.7, 0, 30); W.stormV += clamp(want - W.stormV, -14 * DT, 14 * DT);
  if (last > 1e8) W.stormV = mn(W.stormV, mx(0, (1985 - W.storm)) * 1.0);
  W.storm = mx(W.storm, mn(W.storm + W.stormV * DT, cap));
}

void tick(Ctrl pc) {
  for (auto& h : W.h) { h.p[0] = h.s; h.p[1] = h.d; h.p[2] = h.h; h.p[3] = h.v; h.p[4] = h.vd; h.p[5] = h.stride; }
  W.stormP = W.storm; if (!W.running) return;
  W.time += DT; real mean = 0; int n = 0; for (auto& h : W.h) if (h.state == RACING) mean += h.s, n++; if (n) mean /= n;
  Ctrl c[N]; for (int i = 0; i < N; i++) c[i] = i || W.autop ? think(i) : pc;
  for (int i = 0; i < N; i++) stepHorse(i, c[i], mean);
  collide(); gates(); ranks(); stormStep();
}
}  // namespace

// ---------- cửa sổ sang JS ----------
EXPORT real* horses_ptr() { return outH; }
EXPORT real* head_ptr() { return outG; }
EXPORT real* events_ptr() { return outEv; }
EXPORT real* setup_ptr() { return outS; }
EXPORT int horse_cols() { return COLS; }
EXPORT int event_count() { return nEv; }
EXPORT void clear_events() { nEv = 0; }
EXPORT void autopilot(int on) { W.autop = on; }
EXPORT void tune(int i, real v) { reinterpret_cast<real*>(&T)[i] = v; }               // chỉ dùng khi cân bằng
EXPORT int reset(u32 seed) {
  resetWorld(seed); real* p = outS; for (auto& g : W.g) { *p++ = g.d; *p++ = g.w; }
  for (int i = 0; i < W.no; i++) { auto& o = W.o[i]; *p++ = o.puddle; *p++ = o.s; *p++ = o.d; *p++ = o.w; *p++ = o.len; } return W.no;
}
EXPORT void go() { if (W.running) return; W.running = 1; for (auto& h : W.h) h.state = RACING; }
EXPORT void step(real steer, int burst, int tap, int jump) { tick({clamp(steer, -1, 1), burst != 0, tap != 0, jump != 0}); }
EXPORT void publish(real a) {
  int alive = 0;
  for (int i = 0; i < N; i++) { Horse& h = W.h[i]; real* o = outH + i * COLS; if (h.state != OUT) alive++; real st = mix(h.p[5], h.stride, a);
    o[0] = mix(h.p[0], h.s, a); o[1] = mix(h.p[1], h.d, a); o[2] = mix(h.p[2], h.h, a); o[3] = mix(h.p[3], h.v, a); o[4] = mix(h.p[4], h.vd, a); o[5] = st - flr(st); o[6] = st; o[7] = gaitOf(o[3]);
    o[8] = h.state; o[9] = h.ember; o[10] = h.combo; o[11] = h.draft; o[12] = h.stum; o[13] = h.rank; o[14] = h.place; o[15] = h.burst; o[16] = h.gusting; o[17] = h.air < 0 ? 0 : h.air / AIR; o[18] = h.finT; o[19] = h.persona; }
  Horse& p = W.h[0]; real B = mix(p.p[5], p.stride, a) / 2; int g = p.gates;
  outG[0] = W.running ? mx(0, W.time - DT * (1 - a)) : 0; outG[1] = B - flr(B); outG[2] = beatPeriod(p.v); outG[3] = mix(W.stormP, W.storm, a); outG[4] = g; outG[5] = alive;
  outG[6] = g < 4 ? W.passed[g] : W.passed[3]; outG[7] = p.state >= OUT; int racing = 0; for (auto& h : W.h) racing += h.state <= RACING; outG[8] = racing == 0; outG[9] = p.state == RACING && p.v >= 5; outG[10] = p.lock;
}
