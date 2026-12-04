import {
  DanhMucConfig,
  DashboardDataset,
  NhanSuItem,
  RawCapNhatRow,
  RawCongViecRow,
} from '../types/task';
import { normalizeCapNhatRow, normalizeCongViecRow, normalizeString } from '../utils/metrics';

interface SheetsApiPayload {
  congViec?: RawCongViecRow[];
  CONG_VIEC?: RawCongViecRow[];
  dataDashboard?: RawCongViecRow[];
  DATA_DASHBOARD?: RawCongViecRow[];
  capNhat?: RawCapNhatRow[];
  CAP_NHAT?: RawCapNhatRow[];
  nhanSu?: NhanSuItem[];
  NHAN_SU?: NhanSuItem[];
  danhMuc?: Partial<DanhMucConfig>;
  DANH_MUC?: Partial<DanhMucConfig>;
  syncedAt?: string;
  error?: string;
}

export class SheetsFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SheetsFetchError';
  }
}

export async function fetchGoogleSheetsData(apiUrl: string): Promise<DashboardDataset> {
  if (!apiUrl) {
    throw new SheetsFetchError(
      'Chưa cấu hình URL API Google Sheets (VITE_SHEETS_API_URL).'
    );
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);

  let response: Response;
  try {
    response = await fetch(apiUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new SheetsFetchError(
        'Quá thời gian chờ phản hồi từ Google Sheets (15 giây). Vui lòng thử lại.'
      );
    }
    throw new SheetsFetchError(
      'Không thể kết nối tới API Google Sheets. Kiểm tra kết nối mạng, URL Apps Script hoặc quyền truy cập Web App.'
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new SheetsFetchError(
      `API Google Sheets trả về lỗi HTTP ${response.status}. Vui lòng kiểm tra quyền triển khai Web App (chỉ đọc).`
    );
  }

  let payload: SheetsApiPayload;
  try {
    payload = (await response.json()) as SheetsApiPayload;
  } catch {
    throw new SheetsFetchError(
      'Dữ liệu trả về từ API không phải JSON hợp lệ. Hãy kiểm tra lại mã Google Apps Script.'
    );
  }

  if (payload.error) {
    throw new SheetsFetchError(`Lỗi từ Google Apps Script: ${payload.error}`);
  }

  const rawRows =
    payload.DATA_DASHBOARD ??
    payload.dataDashboard ??
    payload.CONG_VIEC ??
    payload.congViec;

  if (!Array.isArray(rawRows)) {
    throw new SheetsFetchError(
      'Dữ liệu JSON thiếu danh sách công việc (CONG_VIEC hoặc DATA_DASHBOARD).'
    );
  }

  const tasks = rawRows
    .filter((row) => normalizeString(row?.MaCV) || normalizeString(row?.TenCongViec))
    .map((row) => normalizeCongViecRow(row));

  const rawUpdates = payload.CAP_NHAT ?? payload.capNhat ?? [];
  const updates = Array.isArray(rawUpdates)
    ? rawUpdates
        .filter((u) => normalizeString(u?.MaCV))
        .map((u) => normalizeCapNhatRow(u))
    : [];

  const rawStaff = payload.NHAN_SU ?? payload.nhanSu ?? [];
  const staff = Array.isArray(rawStaff) ? rawStaff : [];

  const rawCat = payload.DANH_MUC ?? payload.danhMuc ?? {};
  const categories: DanhMucConfig = {
    loaiCongViec: Array.isArray(rawCat.loaiCongViec) ? rawCat.loaiCongViec : [],
    trangThai: Array.isArray(rawCat.trangThai) ? rawCat.trangThai : [],
    mucUuTien: Array.isArray(rawCat.mucUuTien) ? rawCat.mucUuTien : [],
    nguonGiaoViec: Array.isArray(rawCat.nguonGiaoViec) ? rawCat.nguonGiaoViec : [],
  };

  const hasMockData = tasks.some((t) => t.isMockLabeled);

  return {
    tasks,
    updates,
    staff,
    categories,
    syncedAt: payload.syncedAt || new Date().toISOString(),
    source: 'google_sheets',
    hasMockData,
  };
}
