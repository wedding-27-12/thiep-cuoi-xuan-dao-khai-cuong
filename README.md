# Thiệp cưới online — Xuân Đào & Khai Cường

Thiệp cưới một trang, thiết kế mobile-first theo tông kem – nâu – vàng đồng
- Ngày cưới: **11:00, Chủ Nhật 27.12.2026** (âm lịch 19.11 năm Bính Ngọ)
- Địa điểm: **Nhà Hàng Dương Lái — Sảnh 2**, 137 Đường Mạc Đỉnh Chi, Phường Phú Lợi, TP. Cần Thơ
- Toàn bộ là HTML/CSS/JS tĩnh, không cần build, không phụ thuộc mạng (trừ link chỉ đường).

## Chạy thử

**Cách 1 — mở trực tiếp:** nhấp đúp vào `index.html`. Font, ảnh, nhạc và QR đều chạy được với `file://`.

**Cách 2 — chạy server tĩnh** (khuyến nghị khi muốn thử link khách hoặc xem trên điện thoại cùng Wi-Fi):

```powershell
cd D:\Project
python serve.py
# mở http://127.0.0.1:8123
# thử link khách: http://127.0.0.1:8123/index.html/thienan/
```

`serve.py` tự trả `index.html` cho các link `/index.html/<slug>` (kể cả có dấu `/` cuối), `/<slug>` và `/?khach=<slug>`.

Nếu chỉ cần xem thiệp thường, có thể dùng server có sẵn:

```powershell
python -m http.server 8000
# mở http://localhost:8000
```

Lưu ý: `python -m http.server` không tự trả `index.html` cho đường dẫn lạ, nên link `/index.html/thienan` sẽ báo 404. Khi dùng server này, hãy thử bằng `http://localhost:8000/?khach=thienan`.

Trên điện thoại, dùng địa chỉ IP LAN của máy tính, ví dụ `http://192.168.1.10:8000`.

## Cấu trúc

```
D:\Project
├─ index.html
├─ serve.py                        # server chạy thử, hỗ trợ link /index.html/<slug>
├─ README.md
└─ assets
   ├─ audio/you-raise-me-up.mp3    # nhạc nền
   ├─ css/style.css                # toàn bộ giao diện
   ├─ fonts/                       # Albrada Display, UTM Avo, UTM Times, FZ Signature
   ├─ img/                         # ảnh cưới, hoa, texture giấy
   └─ js
      ├─ main.js                   # cấu hình + tương tác
      └─ qrcode.min.js             # thư viện tạo QR
```

## Chỉnh sửa nhanh

### 1. Nội dung thiệp

Mở `index.html`, sửa trực tiếp các phần:

| Nội dung | Vị trí |
| --- | --- |
| Tên cô dâu / chú rể | `.opening-names`, `.hero-name`, `.invite-names`, `.couple-card` |
| Lời mời | `.lead`, `.invite-note` |
| Thông tin hai gia đình | `.families` (`.family-card`) |
| Ngày, giờ, địa điểm | `.event-card` |
| Timeline | `.timeline` (`.tl-item`) |
| Lời cảm ơn | `.guest-note` |
| Album | `.gallery` (`.gallery-item`) + dải xem trước `.gallery-thumbs` |
| Lời cảm ơn | `.thanks` |

Link chỉ đường đang nằm ở nút **Chỉ đường** (`.event-actions`). Thay `href` bằng link Google Maps của bạn.

### 2. Ngày cưới & đếm ngược

Trong `assets/js/main.js`, sửa `CONFIG.weddingDate` (định dạng ISO, giờ Việt Nam):

```js
weddingDate: "2026-12-27T11:00:00+07:00",
```

Ngoài ra `index.html` có `data-date` trên `#countdown` — nên sửa cả hai cho khớp.
Sau ngày cưới, khối đếm ngược tự chuyển sang chế độ "đã về chung một nhà từ … ngày".

### 3. Thay ảnh

Ghi đè file trong `assets/img/` bằng ảnh của bạn, **giữ nguyên tên file**:

- `cover.jpg` — ảnh bìa / hero (khuyến nghị dọc, 800×1200).
- `gallery-01.jpg`, `gallery-02.jpg`, `gallery-03.jpg`, `gallery-04.jpg`, `gallery-05.jpg`, `gallery-06.jpg`, `gallery-08.jpg`, `gallery-09.jpg` — 8 ảnh đang hiển thị trong album lướt ngang. `gallery-07.jpg` và `gallery-15.jpg` đang dùng làm ảnh chú rể / cô dâu.
- `thank-you.jpg` — ảnh nền phần cảm ơn.
- `rsvp` đang dùng `gallery-02.jpg` làm nền (khai báo trong `style.css`).

Ảnh được hiển thị bằng `object-fit: cover` trong khung dọc 3:4 nên không cần đúng tỉ lệ tuyệt đối, nhưng nên nén dưới ~300 KB/ảnh để tải nhanh.

### 4. Nhạc nền

Nhạc hiện tại: **You Raise Me Up** — 55 giây đầu (đã fade in/out để loop mượt), file `assets/audio/you-raise-me-up.mp3` (~1,3 MB, 192 kbps). Bản thu do gia đình cung cấp.

Thay file đó bằng bản nhạc của bạn nếu muốn (giữ nguyên tên, hoặc sửa `src` của thẻ `<audio id="music">`). Nhạc chỉ phát sau khi khách bấm **Mở thiệp** (đúng yêu cầu autoplay của trình duyệt). Nút tròn ở góc phải để bật/tắt.

### 5. RSVP & lời chúc

Form lưu một bản vào `localStorage` của người xem, đồng thời gửi dữ liệu về **Google Sheet** qua Google Apps Script:

```js
rsvpEndpoint: "https://script.google.com/macros/s/.../exec",
```

Dữ liệu gửi dạng JSON `{ name, phone, attendance, guests, message, createdAt }` và được ghi vào tab **RSVP** với các cột: `Thời gian | Họ tên | SĐT | Tham dự | Số người | Lời chúc`.

Mã nguồn Apps Script và hướng dẫn triển khai nằm trong thư mục [`google-apps-script/`](./google-apps-script/):

- `Code.gs` — code nhận dữ liệu, tự tạo tab và tiêu đề cột.
- `README.md` — các bước tạo Sheet, deploy Web App và cập nhật endpoint.

> Mỗi lần sửa `Code.gs` cần **Deploy → Manage deployments → New version**, URL `/exec` giữ nguyên.

Có thể thay bằng Formspree, Getform, Airtable, Cloudflare Worker… miễn nhận JSON qua POST.

### 6. Tên khách mời trên trang bìa

Thiệp đọc slug trên URL rồi tra tab **`Khach`** (Google Sheet) để hiện dòng "Trân trọng kính mời! / …". Tab này có 2 cột: `url` | `name` — ví dụ `thienan` | `Thiên Ân`.

Tên hiển thị **đúng nguyên văn** cột `name`: Sheet ghi `Thiên Ân` thì hiện `Thiên Ân`, ghi `Bạn Thiên Ân` thì hiện `Bạn Thiên Ân` (thiệp không tự thêm/bớt chữ).

Link gửi khách:

```text
https://ten-mien/index.html/thienan
https://ten-mien/thienan
https://ten-mien/?khach=thienan
```

- Dạng path `/index.html/thienan` hoặc `/thienan` cần máy chủ trả `index.html` cho đường dẫn đó (Netlify `_redirects`: `/* /index.html 200`; Vercel rewrite tương ứng). Không thêm dấu `/` cuối link gọn.
- Chạy local: `python serve.py` rồi mở `http://127.0.0.1:8123/index.html/thienan/` hoặc `http://127.0.0.1:8123/?khach=thienan`.
- Không tìm thấy tên trong tab `Khach` thì dòng mời khách tự ẩn.

Chi tiết tạo tab và redeploy: [`google-apps-script/README.md`](./google-apps-script/README.md).

### 7. Mừng cưới & mã QR

Sửa khối `CONFIG.gift` trong `main.js`:

```js
gift: {
  groom: { bank: "TPBank", holder: "DUONG KHAI CUONG", number: "00004234811", qrImage: "assets/img/qr-groom.png" },
  bride: { bank: "BIDV", holder: "MA XUAN DAO", number: "8802056813", qrImage: "assets/img/qr-bride.png" }
}
```

- Hai ảnh QR VietQR thật nằm ở `assets/img/qr-groom.png` (nhà trai) và `assets/img/qr-bride.png` (nhà gái).
- Ảnh QR được quét thử bằng thư viện giải mã, nội dung khớp đúng số tài khoản và tên chủ tài khoản.
- Nếu thay QR mới: ghi đè hai file trên hoặc đổi đường dẫn trong `qrImage`. Khi `qrImage` để trống, thiệp tự vẽ QR dự phòng từ ngân hàng + số tài khoản.
- Nút **Sao chép** copy số tài khoản; có fallback cho trình duyệt không hỗ trợ Clipboard API.

### 8. Thêm vào lịch

Nút **Lưu vào lịch** tạo file `.ics` ngay trên trình duyệt, dùng `CONFIG.weddingDate` và `CONFIG.venue`. Sửa hai giá trị này là đủ.

## Triển khai

Đây là site tĩnh. Có thể upload cả thư mục lên:

- **Netlify / Vercel / Cloudflare Pages**: kéo–thả thư mục, không cần build command.
- **GitHub Pages**: push lên repo, bật Pages cho nhánh chứa `index.html`.
- **Hosting truyền thống**: copy toàn bộ thư mục vào `public_html`.

Nên nén ảnh và bật HTTP/2 hoặc CDN nếu có nhiều khách truy cập. Tổng dung lượng hiện tại khoảng **4,2 MB** (chủ yếu là ảnh và nhạc).

## Kiểm tra trước khi gửi

- [x] Đã thay thông tin ngân hàng thật + QR VietQR.
- [x] Đã nối `rsvpEndpoint` (Google Apps Script) và gửi thử.
- [ ] Thay font/texture nếu không muốn dùng tài nguyên từ thiệp gốc (ảnh cưới đã là ảnh của Xuân Đào & Khai Cường).
- [ ] Kiểm tra trên điện thoại thật: mở thiệp, nhạc, cuộn, lightbox, form, nút chỉ đường.
- [ ] Kiểm tra link Google Maps.
- [ ] Cập nhật `og:image` / `og:title` nếu đổi ảnh bìa.
- [ ] Thay nhạc nếu cần (xem phần bản quyền bên dưới).

## Credit & bản quyền

- **Ảnh cưới:** ảnh của Xuân Đào & Khai Cường. **Hoa, texture, font:** lấy từ thiệp tham khảo; nếu dùng công khai, bạn nên thay bằng font có quyền sử dụng của mình. Font gồm Albrada Display, UTM Avo, UTM Times, FZ Mrattoos Signature.
- **Nhạc:** *You Raise Me Up* — bản thu do gia đình cung cấp, cắt 55 giây đầu cho nhẹ trang. Ca khúc gốc của Rolf Løvland; dùng cho thiệp cưới cá nhân, phi thương mại. Nếu dùng cho mục đích thương mại, hãy thay bằng bản thu có giấy phép.
- **QR:** [qrcodejs](https://github.com/davidshimjs/qrcodejs) của davidshimjs, giấy phép MIT.

## Ghi chú kỹ thuật

- Ảnh lazy-load, hiệu ứng reveal bằng `IntersectionObserver`, tôn trọng `prefers-reduced-motion`.
- Lightbox hỗ trợ phím ← → Esc; modal đóng bằng Esc.
- Font chữ và bảng màu tập trung trong `:root` ở đầu `style.css` nếu muốn đổi tông.
- `.site` giới hạn 480 px và được canh giữa trên desktop; trên mobile chiếm toàn bộ chiều rộng.
- Form có validate tên bắt buộc; chọn "Thật tiếc, mình bận mất rồi" sẽ ẩn phần số người tham dự.
- Link cá nhân hóa `/index.html/<slug>`: bìa khoá nút **Mở thiệp** (kèm hiệu ứng chờ) cho tới khi tên khách tải xong từ Google Sheet; slug không tồn tại hoặc lỗi mạng thì tự mở khoá. Link không có slug mở được ngay.
