# VÓ BÃO

Bản remix three.js của 3DHorseRacing, chạy ngay trên trình duyệt (máy tính và điện thoại).

**Chơi ngay:** mở `dist/index.html`. File này tự chứa mọi thứ, không cần mạng hay cài đặt.

## Cốt truyện
Mỗi năm một chiều, cơn giông già trở về nuốt thung lũng. Mười hai kỵ sĩ mang lửa từ chuồng ngựa dưới chân núi, phi 2.000 m tới Đài Lửa. Chỉ ngọn lửa tới kịp mới giữ được mặt trời. Bạn cưỡi Hạt Dẻ, con ngựa nhỏ không ai đặt cược.

## Luật chơi
- 12 ngựa, 2.000 m. Cổng 500 / 1.000 / 1.500 m chỉ cho 9 / 6 / 3 con đầu đi qua, rồi sét đánh sập cổng.
- Giữ nhịp vó để tăng tốc tối đa. Bứt tốc thì tốn lửa, núp sau ngựa khác thì hồi lửa.
- Mỗi 100 m có một làn gió đẩy ngẫu nhiên (kế thừa luật random tốc độ mỗi 100 m của bản Unity).
- Nhảy qua rào, khúc gỗ và tránh vũng nước.

| | Bàn phím | Cảm ứng |
|---|---|---|
| Lái | A / D, ← / → | Kéo nửa trái màn hình |
| Nhịp vó | Space | Nút móng ngựa |
| Bứt tốc | Shift | Giữ nút đèn |
| Nhảy | W / ↑ | Vuốt lên hoặc nút mũi tên |
| Dừng / chạy lại | Esc / R | Nút trên góc phải |

## Mã nguồn
| Thư mục | Nội dung |
|---|---|
| `native/` | Vật lý, AI và luật đua bằng C++, biên dịch sang WASM (`npm run wasm`), kiểm thử `node native/test.mjs` |
| `src/` | three.js + GLSL: đường đua, cỏ cây, nước, trời giông, hạt, hậu kỳ, ngựa, giao diện, âm thanh tổng hợp |
| `src/director.js` | Phim intro, chạy trực tiếp trong game và dùng để render video |
| `models/` | Chuồng trại, khán đài, cổng, cầu, Đài Lửa, nài và yên cương dựng bằng [sculta](https://github.com/wrong-nebula/sculta) |
| `tools/` | Chuyển ngựa và animation từ FBX/.anim của Unity sang GLB, đóng gói một file HTML, chụp hình |

```bash
npm install
npm run build     # -> dist/index.html
```
Ngựa dùng khung xương và animation của gói *Stylized Low Poly Animated Horse Pack* (Imitation Studios) đã có sẵn trong `Assets/`. Phông chữ: Big Shoulders, Barlow Condensed (OFL).
