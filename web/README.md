# VÓ BÃO: mã nguồn

Phần kỹ thuật của bản remix three.js. Giới thiệu, ảnh và cách chơi ở [README gốc](../README.md). Chơi ngay: https://shaikowannasleep.github.io/3DHorseRacing/

`dist/index.html` tự chứa mọi thứ, mở bằng trình duyệt là chạy, không cần mạng.

## Vật lý
`native/race.cpp` tính 120 bước mỗi giây. Lực đẩy của dê chống lại sức cản gió (có núp gió), lực níu của bùn và dốc; độ bám quyết định sức đẩy tối đa và lúc nào trượt chân. Dê va nhau theo khối lượng, bùn bám dần lên thân, sức bền cạn thì chậm lại. Mỗi 100 m đổi phong độ ngẫu nhiên và 200 m cuối là nước rút, giữ từ bản Unity.

## Mã nguồn
| Thư mục | Nội dung |
|---|---|
| `native/` | Vật lý và AI bằng C++, biên dịch sang WASM (`npm run wasm`), kiểm thử `node native/test.mjs` |
| `src/horse.js`, `src/decor.js` | Lưới Unity gốc với lớp da mới, khoá móng xuống đất, lò xo đuôi và đồ trang trí |
| `src/hair.js`, `src/smooth.js` | Tóc và bờm từng lọn khối có số đo thật (cm, mm, số lọn); làm mịn lưới da mà giữ nguyên đỉnh gốc |
| `src/gear/` | Hơn 700 món đồ chia sáu bậc màu: `data.js` là bảng món, `build.js` dựng khối, `glsl.js` là chất liệu và hoa văn; phụ kiện 3D dựng bằng sculta từ `models/gear.mjs` |
| `src/tattoo.js`, `src/brush.js` | Hình xăm và cọ vẽ tay, vẽ thẳng vào texture da nên ăn theo cơ, lông và ánh sáng |
| `src/gacha.js` | Rương Bão: 999 rương, tỉ lệ sáu bậc, cảnh gọi sét mở rương |
| `src/showcase.js` | Bày từng món rời khỏi con dê trong rương: mũ, túi, móng, tóc, đồ trang điểm đứng riêng, tự canh vừa khung hình |
| `src/breeds.js` | 72 giống dê có thật và 24 giống tưởng tượng: nước, bậc, màu lông GLSL, dáng, sừng, tai. Chỉ thêm vào cuối danh sách vì bản lưu ghi theo số thứ tự |
| `src/goat/` | `warp.glsl` nắn thân ngựa gốc thành thân dê, chạy trong vertex shader cho da, quần áo, tóc và bóng đổ; `tools/build.mjs` dịch cùng file đó sang JS để dời khớp xương. `gaits.js` sinh các nước chạy của dê (đi, kiệu, bật nhảy chụm chân) và thế đứng thay cho clip của ngựa. `parts.js` dựng sừng, tai, râu, đuôi, lông dài |
| `src/pace.js` | Tự chỉnh độ nét theo máy: giữ nét khi đứng yên, hạ dần khi đua nếu máy yếu, nhận ra chế độ tiết kiệm pin 30 hình/giây |
| `src/tailor.js`, `src/wardrobe.js` | Quần áo cắt từ da dê, mang cùng trọng số xương nên không hở khi chạy |
| `src/studio.js`, `src/photo.js` | Phòng chụp bản vẽ, quay video; máy ảnh tự do dùng được cả giữa cuộc đua (phím P) |
| `src/world.js`, `src/atmosphere.js`, `src/fx.js`, `src/prints.js` | Thời tiết, gió, trời, bụi, bùn, mưa, dấu móng |
| `src/cameras.js`, `src/main.js`, `src/ui.js` | Góc máy, vòng lặp, giao diện khán giả |
| `src/director.js` | Phim intro "Sét gọi dê": bảng cảnh, diễn viên, máy quay, phụ đề và điểm nhạc; chạy trực tiếp trong game và dùng để quay video |
| `models/` | Chuồng trại, khán đài, cổng, cầu, Đài Lửa và đồ trang trí dựng bằng [sculta](https://github.com/wrong-nebula/sculta) |
| `tools/` | Chuyển đúng lưới, 66 xương và animation từ FBX/.anim của Unity sang GLB, đóng gói một file HTML, chụp hình |

```bash
npm install
npm run build                             # -> dist/index.html
```

## Quay lại intro
Điểm cắt nằm trong `CUTS`, nhạc trong `CUES` của `src/director.js`, tất cả bám ô nhịp 0,75 giây. Mỗi lệnh `shots` là một tiến trình, chạy song song được; ba cảnh `ring,chest,open` phải đi cùng nhau.

```bash
npm run build
node tools/film.mjs shots out 1920 804 2 valley:ring,chest,open
node tools/film.mjs shots out 1920 804 2 beach:black,unicorn,ink,pack      # tương tự cho các cảnh còn lại
node tools/film.mjs score score.wav
ffmpeg -framerate 30 -i out/%05d.jpg -i score.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest intro.mp4
```

## Đưa lên GitHub Pages
Trang web là nhánh `gh-pages`. Sau khi build:

```bash
git worktree add ../../vo-bao-pages gh-pages
node tools/pages.mjs ../../vo-bao-pages   # chép game, ảnh xem trước, biểu tượng từ site/
cd ../../vo-bao-pages && git add -A && git commit -m "Cập nhật trang chơi" && git push
```

Lưới, khung xương và chuyển động gốc là của gói *Stylized Low Poly Animated Horse Pack* (Imitation Studios) đã có sẵn trong `Assets/`. Phông chữ: Big Shoulders, Barlow Condensed (OFL).

## Bản đồ và mặt đường
- `src/course.js`: `MAPS` (thung lũng, bãi biển, ngoại ô, đồng lúa), `setMap(id)` tính lại tim đường, `height()` theo từng bản đồ, `dip()` = độ lún ổ gà và hố sụt (phải giữ cùng công thức với `dip()` trong `native/race.cpp`).
- `world.js` `W.setMap(id)` dựng lại địa hình, cây, nước, công trình; dê, trời và hiệu ứng giữ nguyên. Thêm `?map=beach|suburb|paddy|valley` để mở thẳng một bản đồ.
- Mặt đường không còn rào nhảy. Mỗi cuộc có ổ gà, hố sụt, vũng nước và bốn đoạn đường nhựa; `share` trong `MAPS` là phần đường nhựa.
- Đạo cụ bản đồ: `models/maps.py` -> `python3 models/maps.py && node models/pack.mjs maps` -> `public/models/maps.glb`, đặt vào cảnh trong `src/scenery.js`.
