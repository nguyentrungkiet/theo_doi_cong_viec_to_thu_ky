/**
 * Tiện ích xử lý ngày tháng chuẩn múi giờ địa phương, không suy đoán khi thiếu dữ liệu.
 * Định dạng lưu trữ nội bộ: YYYY-MM-DD.
 * Định dạng hiển thị: dd/MM/yyyy.
 */

export function getTodayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getTodayIso(dt);
}

/**
 * Chuẩn hóa chuỗi ngày từ Google Sheets (YYYY-MM-DD, dd/MM/yyyy, ISO timestamp, v.v.)
 * về YYYY-MM-DD. Trả về null nếu rỗng hoặc không hợp lệ.
 */
export function parseDateToIso(raw: unknown): string | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str || str === '-' || str.toLowerCase() === 'null' || str.toLowerCase() === 'n/a') {
    return null;
  }

  // 1. YYYY-MM-DD (hoặc YYYY-MM-DDTHH:mm:ss...)
  const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidYmd(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // 2. dd/MM/yyyy hoặc dd-MM-yyyy
  const dmyMatch = str.match(/^(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})$/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    if (isValidYmd(y, m, d)) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // 3. Fallback Date.parse cho ISO string khác (ví dụ từ Apps Script Date object)
  if (str.includes('T') || str.includes('GMT')) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return getTodayIso(parsed);
    }
  }

  return null;
}

function isValidYmd(y: number, m: number, d: number): boolean {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/**
 * Hiển thị ngày theo định dạng dd/MM/yyyy; nếu thiếu dữ liệu trả về "Thiếu dữ liệu".
 */
export function formatDateVi(isoDate: string | null | undefined, emptyLabel = 'Thiếu dữ liệu'): string {
  if (!isoDate) return emptyLabel;
  const parts = isoDate.split('-');
  if (parts.length !== 3) return emptyLabel;
  const [y, m, d] = parts;
  return `${d}/${m}/${y}`;
}

export function formatDateTimeVi(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return 'Chưa rõ';
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const y = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  const ss = String(dt.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} ${d}/${m}/${y}`;
}
