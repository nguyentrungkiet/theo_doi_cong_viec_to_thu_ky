/**
 * Google Apps Script (CHỈ ĐỌC) phục vụ Dashboard theo dõi công việc Tổ Thư ký — Viện Công nghệ số.
 * Hướng dẫn:
 * 1. Mở Google Sheets -> Tiện ích mở rộng (Extensions) -> Apps Script.
 * 2. Dán toàn bộ mã này vào Code.gs và lưu lại.
 * 3. Chọn Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment) -> Ứng dụng web (Web app):
 *    - Thực thi với tư cách: Tôi (Me)
 *    - Ai có quyền truy cập: Bất kỳ ai trong tổ chức (hoặc Bất kỳ ai có liên kết tùy chính sách bảo mật của Viện).
 * 4. Sao chép URL Web App (/exec) và dán vào biến VITE_SHEETS_API_URL trong file .env.
 */

var ALLOWED_SHEETS = {
  CONG_VIEC: 'CONG_VIEC',
  DATA_DASHBOARD: 'DATA_DASHBOARD',
  CAP_NHAT: 'CAP_NHAT',
  NHAN_SU: 'NHAN_SU',
  DANH_MUC: 'DANH_MUC',
};

function doGet(e) {
  try {
    // Kiểm tra token tùy chọn nếu có cấu hình Script Property 'API_TOKEN'
    var expectedToken = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
    if (expectedToken) {
      var providedToken = e && e.parameter && e.parameter.token ? String(e.parameter.token) : '';
      if (providedToken !== expectedToken) {
        return ContentService.createTextOutput(
          JSON.stringify({ error: 'Không có quyền truy cập (token không hợp lệ).' })
        ).setMimeType(ContentService.MimeType.JSON);
      }
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var tz = ss.getSpreadsheetTimeZone() || 'Asia/Ho_Chi_Minh';

    var dataDashboard = readSheetAsObjects_(ss, ALLOWED_SHEETS.DATA_DASHBOARD, tz);
    var congViec =
      dataDashboard.length > 0
        ? dataDashboard
        : readSheetAsObjects_(ss, ALLOWED_SHEETS.CONG_VIEC, tz);

    var capNhat = readSheetAsObjects_(ss, ALLOWED_SHEETS.CAP_NHAT, tz);
    var nhanSu = readSheetAsObjects_(ss, ALLOWED_SHEETS.NHAN_SU, tz);
    var danhMuc = readDanhMuc_(ss, ALLOWED_SHEETS.DANH_MUC);

    var payload = {
      CONG_VIEC: congViec,
      CAP_NHAT: capNhat,
      NHAN_SU: nhanSu,
      DANH_MUC: danhMuc,
      syncedAt: new Date().toISOString(),
    };

    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ error: err && err.message ? err.message : String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function readSheetAsObjects_(ss, sheetName, tz) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];

  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function (h) {
    return String(h || '').trim();
  });

  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var rowArr = values[i];
    var isEmpty = rowArr.every(function (cell) {
      return cell === '' || cell === null || cell === undefined;
    });
    if (isEmpty) continue;

    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var key = headers[j];
      if (!key) continue;
      var val = rowArr[j];
      if (val instanceof Date) {
        obj[key] = Utilities.formatDate(val, tz, 'yyyy-MM-dd');
      } else {
        obj[key] = val;
      }
    }
    rows.push(obj);
  }
  return rows;
}

function readDanhMuc_(ss, sheetName) {
  var rows = readSheetAsObjects_(ss, sheetName, 'Asia/Ho_Chi_Minh');
  var result = {
    loaiCongViec: [],
    trangThai: [],
    mucUuTien: [],
    nguonGiaoViec: [],
  };

  rows.forEach(function (r) {
    if (r.LoaiCongViec) result.loaiCongViec.push(String(r.LoaiCongViec).trim());
    if (r.TrangThai) result.trangThai.push(String(r.TrangThai).trim());
    if (r.MucUuTien) result.mucUuTien.push(String(r.MucUuTien).trim());
    if (r.NguonGiaoViec) result.nguonGiaoViec.push(String(r.NguonGiaoViec).trim());
  });

  return result;
}
