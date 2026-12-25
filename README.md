<div align="center">

<a href="https://shaikowannasleep.github.io/3DHorseRacing/"><img src="docs/hero.jpg" alt="VÓ BÃO: con thiên mã một sừng đứng giữa mắt bão, bên cạnh là tên game" width="100%"></a>

# VÓ BÃO

**Mười hai con ngựa tự do, hai nghìn mét đường đua và một cơn bão sau lưng.**<br>
Game đua ngựa 3D chạy ngay trên trình duyệt, máy tính lẫn điện thoại, không cần cài gì.

### [▶ Chơi ngay](https://shaikowannasleep.github.io/3DHorseRacing/) &nbsp;·&nbsp; [Xem intro 40 giây](https://shaikowannasleep.github.io/3DHorseRacing/intro.mp4)

</div>

<a href="https://shaikowannasleep.github.io/3DHorseRacing/intro.mp4"><img src="docs/intro.webp" alt="Trích đoạn intro: một nhịp phi liền mạch, mỗi tia sét đổi sang một con ngựa và một bản đồ khác" width="100%"></a>

VÓ BÃO là bản remix three.js của đồ án Unity **3DHorseRacing**. Con ngựa vẫn là model và khung xương gốc, luật đua vẫn là 12 con, 2.000 m, cứ 100 m đổi phong độ một lần. Còn lại làm mới: lớp da, dáng chạy, vật lý, thời tiết, bốn bản đồ, tủ đồ và rương.

## Trong game có gì

- **Cuộc đua tự chạy.** Không ai cầm cương. Bạn chọn một con để theo và chọn chỗ đứng xem: như truyền hình, theo sau, bên hông, trên cao, sát móng ngựa hoặc tự do.
- **Vật lý thật.** Lõi C++ biên dịch sang WebAssembly, 120 bước mỗi giây: lực đẩy, sức cản gió và núp gió, dốc, bùn, độ bám, va chạm, sức bền. Đường có ổ gà, hố sụt, vũng nước và những đoạn cao tốc phẳng lì.
- **Bốn bản đồ:** thung lũng, bãi biển, ngoại ô, đồng lúa. Thời tiết, gió và giờ trong ngày đổi được giữa cuộc đua và làm ngựa chạy khác đi.
- **57 giống ngựa:** ngựa vằn, ngựa ô, ngựa một sừng, thiên mã, ngựa sắt Thánh Gióng, ngựa gốm Bát Tràng, ngựa lửa…
- **832 món trang trí:** tóc và bờm chỉnh từng lọn, quần áo, giày, giáp, túi, mặt nạ, hình xăm vẽ thẳng vào da, cọ vẽ tay.
- **Rương Bão:** gọi sét đánh mở rương, sáu bậc lam, xanh dương, tím, vàng, đỏ, cam. Mọi món đều mở sẵn, rương chỉ để vui.
- **Phòng chụp 3D:** xoay máy tự do, chụp ảnh và xuất video ngắn nhiều góc.

| | |
|:---:|:---:|
| <img src="docs/thung-lung.jpg" alt="Ngựa vằn phi ở thung lũng"><br>Thung lũng | <img src="docs/bai-bien.jpg" alt="Ngựa một sừng phi ở bãi biển"><br>Bãi biển |
| <img src="docs/dong-lua.jpg" alt="Ngựa sắt Thánh Gióng phi ở đồng lúa"><br>Đồng lúa | <img src="docs/ngoai-o.jpg" alt="Ngựa mặc áo khoác đỏ, quần bò phi ở ngoại ô"><br>Ngoại ô |

<img src="docs/giong-ngua.jpg" alt="Bảng 57 giống ngựa" width="100%">

<table><tr><td width="50%"><img src="docs/ruong-bao.jpg" alt="Màn mở mười rương trên điện thoại và một con ngựa vừa mở ra"></td><td width="50%"><img src="docs/phong-chup.jpg" alt="Phòng trang trí ngựa"></td></tr></table>

## Điều khiển

| Máy tính | Điện thoại | Việc |
|---|---|---|
| Bấm tên trên bảng xếp hạng, ↑ ↓ | Chạm tên trên bảng xếp hạng | Đổi con đang theo |
| 1 đến 6 | Hàng nút dưới màn hình | Góc máy |
| Kéo chuột, lăn chuột | Kéo một ngón, chụm hai ngón | Xoay và lại gần trong góc máy đang xem |
| Space, `,` `.` | Nút dừng, ¼× đến 4× | Dừng hình, chậm lại, nhanh lên |
| T | Nút Thời tiết | Thời tiết, gió, giờ |
| P | Nút máy ảnh | Chụp ảnh tự do |

Trên iPhone, mở bằng Safari rồi chọn Chia sẻ, Thêm vào MH chính để chơi toàn màn hình.

## Chạy và sửa trên máy

Chơi ngoại tuyến: tải [`web/dist/index.html`](web/dist/index.html) về rồi mở bằng trình duyệt, mọi thứ nằm trong một file.

```bash
cd web
npm install
npm run build                    # -> dist/index.html
```

Cấu trúc mã nguồn, cách dựng model, quay intro và đưa lên GitHub Pages: xem [`web/README.md`](web/README.md).

**Làm bằng:** three.js, GLSL, C++ (WebAssembly), Web Audio (nhạc và tiếng động đều tổng hợp bằng mã), model môi trường và phụ kiện dựng bằng [sculta](https://github.com/wrong-nebula/sculta).

## Bản Unity gốc

Mở thư mục gốc của repo bằng Unity 2022.3.44f1, chạy cảnh `Assets/_Scenes/MainMenu.unity`. Đề bài ban đầu:

> Làm game đua ngựa 3D đơn giản
> - Đường đua thẳng, dài 2000m
> - Mỗi cuộc có 12 ngựa tham gia đua
> - Cứ mỗi đoạn 100 m cần random lại tốc độ ngựa để cho hấp dẫn
> - Hiển thị thứ tự ngựa ngay trên màn hình trong suốt quá trình đua
> - Hiển thị kết quả, camera quay chậm khi ngựa về đích

## Ghi công

Model ngựa và yên: gói *Stylized Low Poly Animated Horse Pack* của Imitation Studios, có sẵn trong `Assets/`. Phông chữ: Big Shoulders và Barlow Condensed, giấy phép OFL.
