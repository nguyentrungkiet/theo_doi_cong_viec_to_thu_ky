export interface RawCongViecRow {
  MaCV: string;
  TenCongViec: string;
  LoaiCongViec: string;
  NguonGiaoViec: string;
  NguoiGiaoViec: string;
  CanCu_Link: string;
  NgayTiepNhan: string;
  DonViPhuTrach: string;
  NguoiChuTri: string;
  NguoiPhoiHop: string;
  NgayBatDau: string;
  HanHoanThanh: string;
  NgayHoanThanh: string;
  TrangThai: string;
  MucUuTien: string;
  'TienDo_%': number | string;
  VuongMac: string;
  BuocTiepTheo: string;
  CanLanhDaoChiDao: string;
  NgayCapNhatGanNhat: string;
  LinkHoSo: string;
  GhiChu: string;
  TinhTrangHan?: string;
  HanTrong7Ngay?: string | boolean;
}

export interface RawCapNhatRow {
  NgayCapNhat: string;
  MaCV: string;
  NguoiCapNhat: string;
  TrangThai: string;
  'TienDo_%': number | string;
  NoiDungDaLam: string;
  BuocTiepTheo: string;
  VuongMac: string;
  CanLanhDaoChiDao: string;
  HanMoi: string;
  LinkMinhChung: string;
}

export interface NhanSuItem {
  HoTen: string;
  VaiTro?: string;
  Email?: string;
  TrangThai?: string;
}

export interface DanhMucConfig {
  loaiCongViec: string[];
  trangThai: string[];
  mucUuTien: string[];
  nguonGiaoViec: string[];
}

export type DeadlineStatus =
  | 'overdue'
  | 'due_soon'
  | 'on_track'
  | 'completed_on_time'
  | 'completed_late'
  | 'missing_data'
  | 'cancelled';

export interface TaskItem {
  maCV: string;
  tenCongViec: string;
  loaiCongViec: string;
  nguonGiaoViec: string;
  nguoiGiaoViec: string;
  canCuLink: string;
  ngayTiepNhan: string | null; // YYYY-MM-DD
  donViPhuTrach: string;
  nguoiChuTri: string;
  nguoiPhoiHop: string;
  ngayBatDau: string | null;
  hanHoanThanh: string | null;
  ngayHoanThanh: string | null;
  trangThai: string;
  mucUuTien: string;
  tienDo: number; // 0-100
  vuongMac: string;
  buocTiepTheo: string;
  canLanhDaoChiDao: boolean;
  ngayCapNhatGanNhat: string | null;
  linkHoSo: string;
  ghiChu: string;
  // Computed fields
  isCancelled: boolean;
  isCompleted: boolean;
  isInProgress: boolean;
  isOverdue: boolean;
  isDueSoon: boolean;
  hasIssue: boolean;
  needsAttention: boolean;
  deadlineStatus: DeadlineStatus;
  deadlineStatusLabel: string;
  sheetTinhTrangHan?: string;
  isMockLabeled: boolean;
  elapsedDays: number | null;
  elapsedDaysSource: 'start' | 'received' | null;
  daysUntilDeadline: number | null;
  daysSinceLastUpdate: number | null;
  errorReasons: string[];
  hasMistake: boolean;
}

export interface PersonSummary {
  name: string;
  vaiTro?: string;
  totalActiveTasks: number;
  inProgressCount: number;
  pendingCount: number;
  completedCount: number;
  cancelledCount: number;
  avgProgress: number;
  overdueCount: number;
  completedLateCount: number;
  hasIssueCount: number;
  missingDataCount: number;
  mistakeTaskCount: number;
  maxElapsedDays: number | null;
  // Mutually exclusive buckets for stacked health chart
  healthCompletedCount: number;
  healthOnTrackCount: number;
  healthDueSoonCount: number;
  healthRiskCount: number; // overdue or has mistake while incomplete
  tasks: TaskItem[];
}

export interface SmartBriefing {
  healthScore: number; // 0-100
  headline: string;
  subline: string;
  overdueCount: number;
  dueSoonCount: number;
  needsLeadershipCount: number;
  mistakePeopleCount: number;
  longestOpenTask: TaskItem | null;
}

export interface TaskUpdateLog {
  ngayCapNhat: string | null;
  maCV: string;
  nguoiCapNhat: string;
  trangThai: string;
  tienDo: number;
  noiDungDaLam: string;
  buocTiepTheo: string;
  vuongMac: string;
  canLanhDaoChiDao: boolean;
  hanMoi: string | null;
  linkMinhChung: string;
}

export interface DashboardDataset {
  tasks: TaskItem[];
  updates: TaskUpdateLog[];
  staff: NhanSuItem[];
  categories: DanhMucConfig;
  syncedAt: string; // ISO string
  source: 'google_sheets' | 'demo';
  hasMockData: boolean;
}

export type SortField = 'deadline_asc' | 'priority_desc' | 'progress_desc' | 'progress_asc' | 'code_asc';

export interface FilterState {
  search: string;
  trangThai: string;
  nguoiChuTri: string;
  loaiCongViec: string;
  mucUuTien: string;
  tinhTrangHan: string;
  dateFrom: string; // YYYY-MM-DD
  dateTo: string;   // YYYY-MM-DD
  dateField: 'hanHoanThanh' | 'ngayTiepNhan';
  onlyNeedsAttention: boolean;
  sortBy: SortField;
}

export interface KpiMetrics {
  totalActiveTasks: number; // Không tính Hủy
  totalRawTasks: number;
  cancelledCount: number;
  inProgressCount: number;
  completedCount: number;
  overdueCount: number;
  dueSoonCount: number;
  needsLeadershipCount: number;
  completionRate: number; // 0-100
  completedOnTimeCount: number;
  completedLateCount: number;
  completedMissingDateCount: number;
  filterPeriodLabel: string;
}

export interface ChartBucket {
  name: string;
  value: number;
  color?: string;
}

export interface MonthlyTrendBucket {
  month: string; // MM/YYYY
  sortKey: string; // YYYY-MM
  tiepNhan: number;
  hoanThanh: number;
}
