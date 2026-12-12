# Lưu RSVP, lời chúc & tên khách mời vào Google Sheet

Thiệp là trang tĩnh nên cần một endpoint công khai để ghi dữ liệu vào Google Sheet.
Cách đơn giản, miễn phí: **Google Apps Script Web App** gắn trực tiếp với Sheet.

## 1. Tạo Google Sheet

1. Vào [sheets.new](https://sheets.new) để tạo bảng tính mới.
2. Đặt tên tùy ý, ví dụ: `Thiệp cưới Xuân Đào & Khai Cường`.
3. Không cần chia sẻ Sheet cho khách. Script sẽ chạy bằng tài khoản của bạn.

## 2. Dán code Apps Script

1. Trong Sheet, chọn **Extensions → Apps Script** (Tiện ích mở rộng → Apps Script).
2. Xóa nội dung mặc định trong `Code.gs`.
3. Dán toàn bộ nội dung file [`Code.gs`](./Code.gs) vào.
4. Nhấn **Save** (biểu tượng đĩa mềm), đặt tên project nếu được hỏi.

## 3. Triển khai thành Web App

1. Bấm **Deploy → New deployment**.
2. Ở biểu tượng bánh răng, chọn **Web app**.
3. Điền:
   - **Description**: `RSVP wedding` (tùy ý)
   - **Execute as**: `Me` (chính bạn)
   - **Who has access**: `Anyone` (Bất kỳ ai)
4. Bấm **Deploy**, sau đó **Authorize access** và cho phép script truy cập Sheet.
5. Copy **Web app URL** có dạng:

   ```text
   https://script.google.com/macros/s/XXXXXXXXXXXX/exec
   ```

## 4. Nối vào thiệp

Mở `assets/js/main.js`, tìm dòng:

```js
rsvpEndpoint: "",
```

Dán URL vừa copy vào:

```js
rsvpEndpoint: "https://script.google.com/macros/s/XXXXXXXXXXXX/exec",
```

Lưu file và gửi thử form trên thiệp. Dữ liệu sẽ xuất hiện ở tab **RSVP**
(script tự tạo tab và tiêu đề cột nếu chưa có).

## 5. Tab "Khach" — tên khách mời

Mỗi khách có thể nhận một link riêng, mở ra sẽ thấy dòng **"Trân trọng kính mời! / …"** trên trang bìa. Tên in ra đúng nguyên văn cột `name` (không tự thêm/bớt chữ).

1. Trong Google Sheet, tạo tab tên **`Khach`**.
2. Hàng đầu tiên ghi tiêu đề: `url` | `name`.
3. Mỗi khách một dòng, cột A là slug hoặc link đầy đủ, cột B là tên hiển thị:

   | url | name |
   | --- | --- |
   | thienan | Thiên Ân |
   | index.html/minhanh | Minh Anh |
   | https://ten-mien/index.html/hoa | Hoa |

4. Script lấy đoạn cuối của URL, bỏ dấu và không phân biệt hoa thường — `Thiên Ân`, `thienan`, `.../index.html/thienan` đều khớp nhau.

Link gửi khách:

```text
https://ten-mien/index.html/thienan
https://ten-mien/?khach=thienan
```

- Dạng `/index.html/thienan` cần máy chủ trả `index.html` cho mọi đường dẫn. Với Netlify, thêm file `_redirects` nội dung `/* /index.html 200`; Vercel dùng rewrite tương ứng.
- Dạng gọn `/thienan` cũng dùng được, nhưng **không thêm dấu `/` ở cuối** (`/thienan/` sẽ làm hỏng đường dẫn CSS/ảnh).
- Chạy thử local: `python serve.py` trong thư mục dự án, rồi mở `http://127.0.0.1:8123/index.html/thienan/` (hoặc `/?khach=thienan`).
- Nếu slug không có trong tab `Khach`, dòng mời khách tự ẩn và thiệp hiển thị như bản thường.

Kiểm tra nhanh sau khi deploy: mở `.../exec?slug=thienan` trên trình duyệt. Nếu thấy
`{"ok":true,"name":"Thiên Ân"}` là đã đúng; nếu chỉ thấy `RSVP endpoint is running.`
thì bản deploy chưa được cập nhật (xem mục 6).

## 6. Khi sửa code sau này

Mỗi lần sửa `Code.gs`, cần tạo phiên bản mới:

**Deploy → Manage deployments → biểu tượng bút chì → Version: New version → Deploy**

URL `/exec` giữ nguyên, không cần sửa lại trong website.

## Ghi chú

- Không đặt mật khẩu/API key trong file JS công khai. Web App URL là công khai,
  người biết URL có thể gửi dữ liệu; script đã giới hạn độ dài và bỏ qua dữ liệu thiếu tên.
- Nếu muốn nhận thông báo mỗi khi có người xác nhận, có thể bổ sung gửi email
  trong `doPost` bằng `MailApp.sendEmail(...)`.
- Nếu đổi tên tab RSVP, sửa hằng số `SHEET_NAME`; đổi tab khách mời thì sửa `GUEST_SHEET` ở đầu `Code.gs` cho khớp.
