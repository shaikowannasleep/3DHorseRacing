// Giữ nhịp khung hình: hạ độ phân giải khi máy vẽ không kịp, và nâng lại khi máy rảnh.
// Màn tĩnh (phòng trang trí, mở rương) và màn đua nặng nhẹ khác nhau nên mỗi loại nhớ mức riêng.
// iPhone ở chế độ Nguồn điện thấp khoá cứng 30 hình/giây: hạ độ nét cũng không nhanh hơn. Vì vậy mỗi lần hạ đều được chấm lại, không ăn thua thì trả độ nét về như cũ.
const WIN = 40, SKIP = 6, FAST = 21;   // số khung mỗi lần chấm, số khung bỏ qua sau khi đổi cỡ, ngưỡng coi là mượt (mili giây)

/** Độ phân giải tối đa theo màn: số điểm ảnh thật trên một điểm ảnh CSS, theo mức hình ảnh 0..3. */
const CAP = { pc: { race: [1, 1.5, 2, 2], still: [1.25, 1.75, 2, 2] }, phone: { race: [1.35, 1.6, 2, 2], still: [2, 2, 2.5, 3] } };
const LOW = { pc: { race: .6, still: .75 }, phone: { race: .95, still: 1.3 } };   // không bao giờ xuống dưới mức này, thấp hơn là thấy răng cưa

/** onRes(): đổi cỡ khung vẽ. onDrop(): hạ một bậc chất lượng, trả về false nếu đã thấp nhất. */
export function createPace({ phone, dpr, onRes, onDrop }) {
  const dev = phone ? 'phone' : 'pc', S = {}, buf = []; let kind = 'race', q = 1, skip = SKIP;
  const of = (k) => (S[k] ??= { scale: 1, base: 0, trial: null, good: 0, wait: 5, bound: !phone }), low = () => Math.min(1, LOW[dev][kind] / cap()), cap = () => Math.min(dpr(), CAP[dev][kind][q]);
  const setScale = (s, v) => { v = Math.min(1, Math.max(low(), v)); if (Math.abs(v - s.scale) < .01) return false; s.scale = v; buf.length = 0; skip = SKIP; onRes(); return true; };
  return {
    /** Số điểm ảnh thật trên một điểm ảnh CSS cần vẽ lúc này. */
    get ratio() { return cap() * of(kind).scale; },
    get state() { return { kind, q, ...of(kind) }; },
    /** Đang ở màn nào: 'race' hoặc 'still'. */
    on(k) { if (k === kind) return; kind = k; of(k).trial = null; buf.length = 0; skip = SKIP; onRes(); },
    quality(v) { q = v; for (const k in S) delete S[k]; buf.length = 0; skip = SKIP; },
    /** Một khung vừa vẽ xong mất ms. */
    tick(ms) {
      if (skip > 0) { skip--; return; } buf.push(ms); if (buf.length < WIN) return;
      const s = of(kind), m = buf.sort((a, b) => a - b)[WIN >> 1]; buf.length = 0;                       // số giữa: vài khung khựng lẻ không tính
      if (s.trial) {
        const { from, ms: was, up } = s.trial; s.trial = null;
        if (up) { if (m > Math.max(FAST, s.base * 1.15)) { s.wait = Math.min(60, s.wait * 2); setScale(s, from); return; } }
        else if (m < was * .92) s.bound = true;                                                          // hạ thấy nhanh hơn: đúng là máy vẽ không kịp
        else if (!s.bound) { s.base = m; if (!(m > 37 && onDrop())) setScale(s, from); return; }        // hạ mà không nhanh hơn: máy bị khoá nhịp, không phải do độ nét
      }
      const slow = Math.max(FAST, s.base * 1.2);
      if (m > slow) { s.good = 0; const from = s.scale; if (setScale(s, from * (s.bound ? Math.max(.7, Math.min(.88, Math.sqrt(17 / m) * 1.05)) : .7))) s.trial = { from, ms: m }; else if (m > slow * 1.35 && onDrop()) { s.base = 0; s.scale = 1; skip = SKIP * 3; } }
      else if (s.scale < 1 && ++s.good >= s.wait) { s.good = 0; const from = s.scale; if (setScale(s, from * 1.14)) s.trial = { from, ms: m, up: true }; }
    },
  };
}
