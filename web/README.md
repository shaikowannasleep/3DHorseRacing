# VÓ BÃO

Bản remix three.js của 3DHorseRacing, chạy ngay trên trình duyệt (máy tính và điện thoại).

**Xem ngay:** mở `dist/index.html`. File này tự chứa mọi thứ, không cần mạng hay cài đặt.

## Cách xem
Ngựa tự đua như bản Unity gốc: 12 con, 2.000 m, tất cả đều về đích. Bạn là khán giả.

- **Chọn ngựa để theo:** bấm tên trên bảng xếp hạng.
- **Góc máy:** tự động như truyền hình, theo sau, bên hông, trên cao, móng ngựa, tự do (kéo để xoay, lăn hoặc chụm để lại gần).
- **Thời tiết, gió, giờ:** đổi được ngay giữa cuộc đua và làm ngựa chạy khác đi.
- **Tốc độ:** dừng hình, ¼×, 1×, 2×, 4×.
- **Trang trí ngựa:** yên, chăn, áo choàng, dây cương, lông vũ, chuông, khăn, vòng hoa, bờm, hoa văn vẽ, băng chân, màu đội. Mỗi con nhớ bộ đồ riêng.

| Phím | Việc |
|---|---|
| 1 đến 6 | Góc máy |
| ↑ / ↓ | Chuyển sang con phía trước / phía sau |
| Space | Dừng hình / chạy tiếp |
| , / . | Chậm lại / nhanh lên |
| T | Bảng thời tiết |
| R / Esc | Cuộc đua mới / menu |

## Vật lý
`native/race.cpp` tính 120 bước mỗi giây. Lực đẩy của ngựa chống lại sức cản gió (có núp gió), lực níu của bùn và dốc; độ bám quyết định sức đẩy tối đa và lúc nào trượt chân. Ngựa va nhau theo khối lượng, bùn bám dần lên thân, sức bền cạn thì chậm lại. Mỗi 100 m đổi phong độ ngẫu nhiên và 200 m cuối là nước rút, giữ từ bản Unity.

## Mã nguồn
| Thư mục | Nội dung |
|---|---|
| `native/` | Vật lý và AI bằng C++, biên dịch sang WASM (`npm run wasm`), kiểm thử `node native/test.mjs` |
| `src/horse.js`, `src/decor.js` | Ngựa Unity gốc với lớp da mới, khoá móng xuống đất, lò xo đuôi và đồ trang trí |
| `src/world.js`, `src/atmosphere.js`, `src/fx.js`, `src/prints.js` | Thời tiết, gió, trời, bụi, bùn, mưa, dấu móng |
| `src/cameras.js`, `src/main.js`, `src/ui.js` | Góc máy, vòng lặp, giao diện khán giả |
| `src/director.js` | Phim intro chạy trong game |
| `models/` | Chuồng trại, khán đài, cổng, cầu, Đài Lửa và đồ trang trí dựng bằng [sculta](https://github.com/wrong-nebula/sculta) |
| `tools/` | Chuyển đúng lưới, 66 xương và animation từ FBX/.anim của Unity sang GLB, đóng gói một file HTML, chụp hình |

```bash
npm install
npm run build     # -> dist/index.html
```
Ngựa và yên là model của gói *Stylized Low Poly Animated Horse Pack* (Imitation Studios) đã có sẵn trong `Assets/`. Phông chữ: Big Shoulders, Barlow Condensed (OFL).
