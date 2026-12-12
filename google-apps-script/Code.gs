/**
 * Google Apps Script — nhận RSVP & lời chúc từ thiệp cưới,
 * đồng thời tra tên khách mời từ tab "Khach" cho thiệp cá nhân hóa.
 *
 * Cách dùng: mở Google Sheet → Extensions (Tiện ích mở rộng) → Apps Script,
 * dán toàn bộ file này vào Code.gs rồi triển khai thành Web App.
 * Hướng dẫn chi tiết: xem README.md trong cùng thư mục.
 */

const SHEET_NAME = "RSVP";
const GUEST_SHEET = "Khach";
const HEADERS = [
  "Thời gian",
  "Họ và tên",
  "Số điện thoại",
  "Tham dự",
  "Số người",
  "Lời chúc"
];

/**
 * GET:
 * - Không tham số: kiểm tra endpoint.
 * - ?slug=thienan: trả tên khách mời dạng JSON (hoặc JSONP nếu có ?callback=).
 */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const slug = params.slug || params.khach || params.guest || "";

  if (slug) {
    const name = findGuest_(slug);
    const payload = name ? { ok: true, name: name } : { ok: false, name: "" };
    const callback = String(params.callback || "");

    if (/^[A-Za-z_$][\w$.]*$/.test(callback)) {
      return ContentService
        .createTextOutput(callback + "(" + JSON.stringify(payload) + ");")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    return json_(payload);
  }

  return ContentService.createTextOutput("RSVP endpoint is running.");
}

/** Tìm tên khách trong tab "Khach" theo url hoặc slug ở cột A, tên ở cột B. */
function findGuest_(slug) {
  const target = slugKey_(slug);
  if (!target) return "";

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(GUEST_SHEET);
  if (!sheet || sheet.getLastRow() < 1) return "";

  const values = sheet.getRange(1, 1, sheet.getLastRow(), 2).getValues();

  for (let i = 0; i < values.length; i++) {
    const url = String(values[i][0] || "");
    const name = String(values[i][1] || "").trim();

    if (!name) continue;
    if (slugKey_(url) === target) return name;
  }

  return "";
}

/** Chuẩn hóa url/slug: lấy đoạn cuối, bỏ dấu, bỏ ký tự lạ. */
function slugKey_(value) {
  let raw = String(value == null ? "" : value).trim();
  if (!raw) return "";

  raw = raw.split("#")[0].split("?")[0];

  const parts = raw.split("/").filter(function (part) {
    return part.length > 0;
  });
  if (parts.length) raw = parts[parts.length - 1];

  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/** Nhận dữ liệu từ form RSVP (POST dạng JSON/text). */
function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(15000);

    const raw = e && e.postData && e.postData.contents ? e.postData.contents : "{}";
    const data = JSON.parse(raw);
    const name = clean_(data.name, 120);

    if (!name) {
      throw new Error("Thiếu họ tên");
    }

    const sheet = getSheet_();
    sheet.appendRow([
      new Date(),
      name,
      clean_(data.phone, 40),
      attendanceLabel_(data.attendance),
      clean_(data.guests, 20),
      clean_(data.message, 2000)
    ]);

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    for (let i = 1; i <= HEADERS.length; i++) {
      sheet.setColumnWidth(i, 170);
    }
  }

  return sheet;
}

function attendanceLabel_(value) {
  const map = {
    yes: "Có tham dự",
    maybe: "Đang cân nhắc",
    no: "Không tham dự"
  };
  return map[value] || clean_(value, 30);
}

function clean_(value, maxLength) {
  return String(value == null ? "" : value).trim().slice(0, maxLength);
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
