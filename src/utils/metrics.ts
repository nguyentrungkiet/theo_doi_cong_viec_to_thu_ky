import {
  ChartBucket,
  DeadlineStatus,
  FilterState,
  KpiMetrics,
  MonthlyTrendBucket,
  NhanSuItem,
  PersonSummary,
  RawCapNhatRow,
  RawCongViecRow,
  SmartBriefing,
  TaskItem,
  TaskUpdateLog,
} from '../types/task';
import { addDaysIso, diffDaysIso, formatDateVi, getTodayIso, parseDateToIso } from './dateUtils';

export function normalizeString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export function parseBooleanFlag(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  const s = normalizeString(value).toLowerCase();
  return ['có', 'co', 'yes', 'true', '1', 'x', 'cần', 'can'].includes(s);
}

export function parseProgress(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const normalized = value > 0 && value <= 1 ? Math.round(value * 100) : Math.round(value);
    return Math.max(0, Math.min(100, normalized));
  }
  const str = normalizeString(value).replace('%', '').replace(',', '.');
  if (!str) return 0;
  const num = Number(str);
  if (!Number.isFinite(num)) return 0;
  const normalized = num > 0 && num <= 1 && str.includes('.') ? Math.round(num * 100) : Math.round(num);
  return Math.max(0, Math.min(100, normalized));
}

function isStatusCancelled(trangThai: string): boolean {
  const s = trangThai.toLowerCase();
  return s === 'hủy' || s === 'huy' || s === 'đã hủy' || s === 'da huy';
}

function isStatusCompleted(trangThai: string): boolean {
  const s = trangThai.toLowerCase();
  return s === 'hoàn thành' || s === 'hoan thanh' || s === 'đã hoàn thành';
}

function isStatusInProgress(trangThai: string): boolean {
  const s = trangThai.toLowerCase();
  return s.includes('đang thực hiện') || s.includes('dang thuc hien') || s.includes('đang xử lý');
}

function hasMeaningfulIssue(vuongMac: string): boolean {
  const s = vuongMac.trim().toLowerCase();
  return Boolean(s && s !== 'không' && s !== 'khong' && s !== 'không có' && s !== '-' && s !== 'n/a');
}

export function computeDeadlineStatus(
  params: {
    isCancelled: boolean;
    isCompleted: boolean;
    hanHoanThanh: string | null;
    ngayHoanThanh: string | null;
  },
  todayIso: string
): { status: DeadlineStatus; label: string; isOverdue: boolean; isDueSoon: boolean } {
  const { isCancelled, isCompleted, hanHoanThanh, ngayHoanThanh } = params;

  if (isCancelled) {
    return { status: 'cancelled', label: 'Đã hủy', isOverdue: false, isDueSoon: false };
  }

  if (isCompleted) {
    if (!hanHoanThanh || !ngayHoanThanh) {
      return { status: 'missing_data', label: 'Thiếu dữ liệu', isOverdue: false, isDueSoon: false };
    }
    if (ngayHoanThanh <= hanHoanThanh) {
      return {
        status: 'completed_on_time',
        label: 'Hoàn thành đúng hạn',
        isOverdue: false,
        isDueSoon: false,
      };
    }
    return {
      status: 'completed_late',
      label: 'Hoàn thành trễ',
      isOverdue: false,
      isDueSoon: false,
    };
  }

  if (!hanHoanThanh) {
    return { status: 'missing_data', label: 'Thiếu dữ liệu', isOverdue: false, isDueSoon: false };
  }

  if (hanHoanThanh < todayIso) {
    return { status: 'overdue', label: 'Quá hạn', isOverdue: true, isDueSoon: false };
  }

  const sevenDaysLater = addDaysIso(todayIso, 7);
  if (hanHoanThanh >= todayIso && hanHoanThanh <= sevenDaysLater) {
    return { status: 'due_soon', label: 'Sắp đến hạn', isOverdue: false, isDueSoon: true };
  }

  return { status: 'on_track', label: 'Trong hạn', isOverdue: false, isDueSoon: false };
}

export function normalizeCongViecRow(raw: RawCongViecRow, todayIso = getTodayIso()): TaskItem {
  const maCV = normalizeString(raw.MaCV);
  const tenCongViec = normalizeString(raw.TenCongViec);
  const trangThai = normalizeString(raw.TrangThai) || 'Chờ xử lý';
  const vuongMac = normalizeString(raw.VuongMac);
  const ghiChu = normalizeString(raw.GhiChu);

  const ngayTiepNhan = parseDateToIso(raw.NgayTiepNhan);
  const ngayBatDau = parseDateToIso(raw.NgayBatDau);
  const hanHoanThanh = parseDateToIso(raw.HanHoanThanh);
  const ngayHoanThanh = parseDateToIso(raw.NgayHoanThanh);
  const ngayCapNhatGanNhat = parseDateToIso(raw.NgayCapNhatGanNhat);

  const isCancelled = isStatusCancelled(trangThai);
  const isCompleted = isStatusCompleted(trangThai);
  const isInProgress = !isCancelled && !isCompleted && isStatusInProgress(trangThai);
  const canLanhDaoChiDao = parseBooleanFlag(raw.CanLanhDaoChiDao);
  const hasIssue = hasMeaningfulIssue(vuongMac);

  const deadline = computeDeadlineStatus(
    { isCancelled, isCompleted, hanHoanThanh, ngayHoanThanh },
    todayIso
  );

  const needsAttention =
    !isCancelled &&
    !isCompleted &&
    (deadline.isOverdue || deadline.isDueSoon || hasIssue || canLanhDaoChiDao);

  const isMockLabeled =
    tenCongViec.includes('[GIẢ LẬP]') ||
    ghiChu.includes('[GIẢ LẬP]') ||
    maCV.includes('[GIẢ LẬP]');

  const startRef = ngayBatDau ?? ngayTiepNhan;
  const elapsedDaysSource: 'start' | 'received' | null = ngayBatDau
    ? 'start'
    : ngayTiepNhan
      ? 'received'
      : null;
  const endRef = isCompleted && ngayHoanThanh ? ngayHoanThanh : todayIso;
  const rawElapsed = startRef ? diffDaysIso(startRef, endRef) : null;
  const elapsedDays = rawElapsed !== null ? Math.max(0, rawElapsed) : null;

  let daysUntilDeadline: number | null = null;
  if (!isCancelled && hanHoanThanh) {
    if (isCompleted) {
      daysUntilDeadline = ngayHoanThanh ? diffDaysIso(ngayHoanThanh, hanHoanThanh) : null;
    } else {
      daysUntilDeadline = diffDaysIso(todayIso, hanHoanThanh);
    }
  }

  const rawSinceUpdate = ngayCapNhatGanNhat ? diffDaysIso(ngayCapNhatGanNhat, todayIso) : null;
  const daysSinceLastUpdate = rawSinceUpdate !== null ? Math.max(0, rawSinceUpdate) : null;

  const errorReasons: string[] = [];
  if (!isCancelled) {
    if (deadline.isOverdue && daysUntilDeadline !== null) {
      errorReasons.push(`Quá hạn ${Math.abs(daysUntilDeadline)} ngày`);
    } else if (deadline.status === 'completed_late' && daysUntilDeadline !== null) {
      errorReasons.push(`Hoàn thành trễ ${Math.abs(daysUntilDeadline)} ngày`);
    }
    if (deadline.status === 'missing_data') {
      errorReasons.push('Thiếu dữ liệu hạn/ngày');
    }
    if (hasIssue) {
      errorReasons.push('Có vướng mắc');
    }
  }
  const hasMistake = !isCancelled && errorReasons.length > 0;

  return {
    maCV,
    tenCongViec,
    loaiCongViec: normalizeString(raw.LoaiCongViec) || 'Chưa phân loại',
    nguonGiaoViec: normalizeString(raw.NguonGiaoViec) || 'Chưa rõ',
    nguoiGiaoViec: normalizeString(raw.NguoiGiaoViec) || 'Chưa rõ',
    canCuLink: normalizeString(raw.CanCu_Link),
    ngayTiepNhan,
    donViPhuTrach: normalizeString(raw.DonViPhuTrach) || 'Tổ Thư ký',
    nguoiChuTri: normalizeString(raw.NguoiChuTri) || 'Chưa phân công',
    nguoiPhoiHop: normalizeString(raw.NguoiPhoiHop),
    ngayBatDau,
    hanHoanThanh,
    ngayHoanThanh,
    trangThai,
    mucUuTien: normalizeString(raw.MucUuTien) || 'Trung bình',
    tienDo: isCompleted ? 100 : parseProgress(raw['TienDo_%']),
    vuongMac,
    buocTiepTheo: normalizeString(raw.BuocTiepTheo),
    canLanhDaoChiDao,
    ngayCapNhatGanNhat,
    linkHoSo: normalizeString(raw.LinkHoSo),
    ghiChu,
    isCancelled,
    isCompleted,
    isInProgress,
    isOverdue: deadline.isOverdue,
    isDueSoon: deadline.isDueSoon,
    hasIssue,
    needsAttention,
    deadlineStatus: deadline.status,
    deadlineStatusLabel: deadline.label,
    sheetTinhTrangHan: normalizeString(raw.TinhTrangHan) || undefined,
    isMockLabeled,
    elapsedDays,
    elapsedDaysSource,
    daysUntilDeadline,
    daysSinceLastUpdate,
    errorReasons,
    hasMistake,
  };
}

export function normalizeCapNhatRow(raw: RawCapNhatRow): TaskUpdateLog {
  return {
    ngayCapNhat: parseDateToIso(raw.NgayCapNhat),
    maCV: normalizeString(raw.MaCV),
    nguoiCapNhat: normalizeString(raw.NguoiCapNhat),
    trangThai: normalizeString(raw.TrangThai),
    tienDo: parseProgress(raw['TienDo_%']),
    noiDungDaLam: normalizeString(raw.NoiDungDaLam),
    buocTiepTheo: normalizeString(raw.BuocTiepTheo),
    vuongMac: normalizeString(raw.VuongMac),
    canLanhDaoChiDao: parseBooleanFlag(raw.CanLanhDaoChiDao),
    hanMoi: parseDateToIso(raw.HanMoi),
    linkMinhChung: normalizeString(raw.LinkMinhChung),
  };
}

export function buildFilterPeriodLabel(filters?: Partial<FilterState>): string {
  if (!filters || (!filters.dateFrom && !filters.dateTo)) {
    return 'Toàn bộ dữ liệu';
  }
  const fieldName =
    filters.dateField === 'ngayTiepNhan' ? 'Ngày tiếp nhận' : 'Hạn hoàn thành';
  const from = filters.dateFrom ? formatDateVi(filters.dateFrom) : '...';
  const to = filters.dateTo ? formatDateVi(filters.dateTo) : '...';
  return `${fieldName}: ${from} – ${to}`;
}

export function computeKpiMetrics(tasks: TaskItem[], filters?: Partial<FilterState>): KpiMetrics {
  const activeTasks = tasks.filter((t) => !t.isCancelled);
  const cancelledCount = tasks.length - activeTasks.length;
  const inProgressCount = activeTasks.filter((t) => t.isInProgress).length;
  const completedTasks = activeTasks.filter((t) => t.isCompleted);
  const completedCount = completedTasks.length;
  const overdueCount = activeTasks.filter((t) => t.isOverdue).length;
  const dueSoonCount = activeTasks.filter((t) => t.isDueSoon).length;
  const needsLeadershipCount = activeTasks.filter(
    (t) => !t.isCompleted && t.canLanhDaoChiDao
  ).length;

  const completedOnTimeCount = completedTasks.filter(
    (t) => t.deadlineStatus === 'completed_on_time'
  ).length;
  const completedLateCount = completedTasks.filter(
    (t) => t.deadlineStatus === 'completed_late'
  ).length;
  const completedMissingDateCount = completedTasks.filter(
    (t) => t.deadlineStatus === 'missing_data'
  ).length;

  const completionRate =
    activeTasks.length > 0
      ? Math.round((completedCount / activeTasks.length) * 1000) / 10
      : 0;

  return {
    totalActiveTasks: activeTasks.length,
    totalRawTasks: tasks.length,
    cancelledCount,
    inProgressCount,
    completedCount,
    overdueCount,
    dueSoonCount,
    needsLeadershipCount,
    completionRate,
    completedOnTimeCount,
    completedLateCount,
    completedMissingDateCount,
    filterPeriodLabel: buildFilterPeriodLabel(filters),
  };
}

function groupCount(
  items: TaskItem[],
  keyFn: (item: TaskItem) => string,
  colorMap?: Record<string, string>
): ChartBucket[] {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = keyFn(item) || 'Khác';
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, value]) => ({
      name,
      value,
      color: colorMap?.[name],
    }))
    .sort((a, b) => b.value - a.value);
}

const STATUS_COLORS: Record<string, string> = {
  'Hoàn thành': '#10b981',
  'Đang thực hiện': '#2563eb',
  'Chờ xử lý': '#64748b',
  'Chờ lãnh đạo chỉ đạo': '#f59e0b',
  'Tạm dừng': '#f97316',
  Hủy: '#94a3b8',
};

const PRIORITY_COLORS: Record<string, string> = {
  'Khẩn cấp': '#dc2626',
  Cao: '#ea580c',
  'Trung bình': '#2563eb',
  Thấp: '#64748b',
};

export function buildChartData(tasks: TaskItem[]) {
  const activeTasks = tasks.filter((t) => !t.isCancelled);

  const byStatus = groupCount(tasks, (t) => t.trangThai, STATUS_COLORS);

  const priorityOrder = ['Khẩn cấp', 'Cao', 'Trung bình', 'Thấp'];
  const byPriority = groupCount(activeTasks, (t) => t.mucUuTien, PRIORITY_COLORS).sort(
    (a, b) => {
      const ia = priorityOrder.indexOf(a.name);
      const ib = priorityOrder.indexOf(b.name);
      if (ia === -1 && ib === -1) return b.value - a.value;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    }
  );

  const byType = groupCount(activeTasks, (t) => t.loaiCongViec);

  const byOwner = groupCount(activeTasks, (t) => t.nguoiChuTri);

  const kpi = computeKpiMetrics(tasks);
  const onTimeVsLate: ChartBucket[] = [
    { name: 'Đúng hạn', value: kpi.completedOnTimeCount, color: '#10b981' },
    { name: 'Trễ hạn', value: kpi.completedLateCount, color: '#ef4444' },
  ];
  if (kpi.completedMissingDateCount > 0) {
    onTimeVsLate.push({
      name: 'Thiếu dữ liệu',
      value: kpi.completedMissingDateCount,
      color: '#94a3b8',
    });
  }

  // Xu hướng tiếp nhận / hoàn thành theo tháng (không tính hủy)
  const monthMap = new Map<string, { tiepNhan: number; hoanThanh: number }>();
  for (const t of activeTasks) {
    if (t.ngayTiepNhan) {
      const ym = t.ngayTiepNhan.slice(0, 7);
      const entry = monthMap.get(ym) ?? { tiepNhan: 0, hoanThanh: 0 };
      entry.tiepNhan += 1;
      monthMap.set(ym, entry);
    }
    if (t.isCompleted && t.ngayHoanThanh) {
      const ym = t.ngayHoanThanh.slice(0, 7);
      const entry = monthMap.get(ym) ?? { tiepNhan: 0, hoanThanh: 0 };
      entry.hoanThanh += 1;
      monthMap.set(ym, entry);
    }
  }

  const monthlyTrend: MonthlyTrendBucket[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([sortKey, counts]) => {
      const [y, m] = sortKey.split('-');
      return {
        month: `${m}/${y}`,
        sortKey,
        tiepNhan: counts.tiepNhan,
        hoanThanh: counts.hoanThanh,
      };
    });

  return {
    byStatus,
    byPriority,
    byType,
    byOwner,
    onTimeVsLate,
    monthlyTrend,
  };
}

export function getAttentionTasks(tasks: TaskItem[]): TaskItem[] {
  return tasks
    .filter((t) => t.needsAttention)
    .sort((a, b) => {
      // Ưu tiên quá hạn -> chờ chỉ đạo / vướng mắc -> sắp đến hạn -> hạn gần nhất
      const score = (t: TaskItem) =>
        (t.isOverdue ? 8 : 0) +
        (t.hasIssue ? 4 : 0) +
        (t.canLanhDaoChiDao ? 2 : 0) +
        (t.isDueSoon ? 1 : 0);
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      if (!a.hanHoanThanh && !b.hanHoanThanh) return 0;
      if (!a.hanHoanThanh) return 1;
      if (!b.hanHoanThanh) return -1;
      return a.hanHoanThanh.localeCompare(b.hanHoanThanh);
    });
}

export function buildPersonStats(
  tasks: TaskItem[],
  staff: NhanSuItem[] = []
): PersonSummary[] {
  const roleMap = new Map<string, string | undefined>();
  const personMap = new Map<string, TaskItem[]>();

  for (const s of staff) {
    const name = normalizeString(s.HoTen);
    if (!name) continue;
    roleMap.set(name, normalizeString(s.VaiTro) || undefined);
    if (!personMap.has(name)) {
      personMap.set(name, []);
    }
  }

  for (const task of tasks) {
    const owner = task.nguoiChuTri || 'Chưa phân công';
    const list = personMap.get(owner) ?? [];
    list.push(task);
    personMap.set(owner, list);
  }

  const summaries: PersonSummary[] = [];

  for (const [name, personTasks] of personMap.entries()) {
    const activeTasks = personTasks.filter((t) => !t.isCancelled);
    const cancelledCount = personTasks.length - activeTasks.length;
    const completedCount = activeTasks.filter((t) => t.isCompleted).length;
    const inProgressCount = activeTasks.filter((t) => t.isInProgress).length;
    const pendingCount = activeTasks.length - completedCount - inProgressCount;

    const avgProgress =
      activeTasks.length > 0
        ? Math.round(activeTasks.reduce((sum, t) => sum + t.tienDo, 0) / activeTasks.length)
        : 0;

    const overdueCount = activeTasks.filter((t) => t.isOverdue).length;
    const completedLateCount = activeTasks.filter(
      (t) => t.deadlineStatus === 'completed_late'
    ).length;
    const hasIssueCount = activeTasks.filter((t) => t.hasIssue).length;
    const missingDataCount = activeTasks.filter(
      (t) => t.deadlineStatus === 'missing_data'
    ).length;
    const mistakeTaskCount = activeTasks.filter((t) => t.hasMistake).length;

    const openElapsed = activeTasks
      .filter((t) => !t.isCompleted && t.elapsedDays !== null)
      .map((t) => t.elapsedDays as number);
    const allElapsed = activeTasks
      .filter((t) => t.elapsedDays !== null)
      .map((t) => t.elapsedDays as number);
    const elapsedPool = openElapsed.length > 0 ? openElapsed : allElapsed;
    const maxElapsedDays = elapsedPool.length > 0 ? Math.max(...elapsedPool) : null;

    const healthCompletedCount = completedCount;
    const healthRiskCount = activeTasks.filter(
      (t) => !t.isCompleted && (t.isOverdue || t.hasMistake)
    ).length;
    const healthDueSoonCount = activeTasks.filter(
      (t) => !t.isCompleted && !t.isOverdue && !t.hasMistake && t.isDueSoon
    ).length;
    const healthOnTrackCount =
      activeTasks.length - healthCompletedCount - healthRiskCount - healthDueSoonCount;

    // Sắp xếp việc của từng người: có sai sót/quá hạn lên đầu -> đang làm -> đã hoàn thành
    const sortedTasks = [...activeTasks].sort((a, b) => {
      const rank = (t: TaskItem) => {
        if (t.isOverdue) return 0;
        if (t.hasMistake) return 1;
        if (!t.isCompleted) return 2;
        return 3;
      };
      const rankDiff = rank(a) - rank(b);
      if (rankDiff !== 0) return rankDiff;
      const ea = a.elapsedDays ?? -1;
      const eb = b.elapsedDays ?? -1;
      return eb - ea;
    });

    summaries.push({
      name,
      vaiTro: roleMap.get(name),
      totalActiveTasks: activeTasks.length,
      inProgressCount,
      pendingCount,
      completedCount,
      cancelledCount,
      avgProgress,
      overdueCount,
      completedLateCount,
      hasIssueCount,
      missingDataCount,
      mistakeTaskCount,
      maxElapsedDays,
      healthCompletedCount,
      healthOnTrackCount,
      healthDueSoonCount,
      healthRiskCount,
      tasks: sortedTasks,
    });
  }

  return summaries.sort((a, b) => {
    if (b.mistakeTaskCount !== a.mistakeTaskCount) {
      return b.mistakeTaskCount - a.mistakeTaskCount;
    }
    if (b.totalActiveTasks !== a.totalActiveTasks) {
      return b.totalActiveTasks - a.totalActiveTasks;
    }
    return a.name.localeCompare(b.name, 'vi');
  });
}

export function buildSmartBriefing(
  tasks: TaskItem[],
  personStats: PersonSummary[]
): SmartBriefing {
  const activeTasks = tasks.filter((t) => !t.isCancelled);
  const openTasks = activeTasks.filter((t) => !t.isCompleted);
  const overdueTasks = openTasks.filter((t) => t.isOverdue);
  const dueSoonTasks = openTasks.filter((t) => !t.isOverdue && t.isDueSoon);
  const leadershipTasks = openTasks.filter((t) => t.canLanhDaoChiDao);
  const mistakePeopleCount = personStats.filter((p) => p.mistakeTaskCount > 0).length;

  const healthyCount = activeTasks.filter(
    (t) =>
      (t.isCompleted && t.deadlineStatus !== 'completed_late' && t.deadlineStatus !== 'missing_data') ||
      (!t.isCompleted && !t.isOverdue && !t.hasMistake)
  ).length;
  const healthScore =
    activeTasks.length > 0 ? Math.round((healthyCount / activeTasks.length) * 100) : 100;

  let longestOpenTask: TaskItem | null = null;
  for (const t of openTasks) {
    if (t.elapsedDays !== null) {
      if (!longestOpenTask || t.elapsedDays > (longestOpenTask.elapsedDays ?? -1)) {
        longestOpenTask = t;
      }
    }
  }

  let headline = 'Tiến độ toàn Tổ Thư ký đang ổn định';
  if (overdueTasks.length > 0 && leadershipTasks.length > 0) {
    headline = `Cần xử lý ngay ${overdueTasks.length} việc quá hạn và ${leadershipTasks.length} việc chờ lãnh đạo chỉ đạo`;
  } else if (overdueTasks.length > 0) {
    headline = `Cảnh báo: Đang có ${overdueTasks.length} công việc quá hạn chưa hoàn thành`;
  } else if (leadershipTasks.length > 0) {
    headline = `Có ${leadershipTasks.length} công việc đang chờ ý kiến chỉ đạo của lãnh đạo`;
  } else if (dueSoonTasks.length > 0) {
    headline = `Chú ý: ${dueSoonTasks.length} công việc sắp đến hạn trong 7 ngày tới`;
  }

  const subParts: string[] = [];
  if (mistakePeopleCount > 0) {
    subParts.push(`${mistakePeopleCount} nhân sự có việc trễ/vướng mắc/thiếu dữ liệu`);
  }
  if (longestOpenTask && longestOpenTask.elapsedDays !== null) {
    subParts.push(
      `Việc chạy lâu nhất: ${longestOpenTask.maCV} (${longestOpenTask.nguoiChuTri}, ${longestOpenTask.elapsedDays} ngày)`
    );
  }
  if (subParts.length === 0) {
    subParts.push(`Tổng ${activeTasks.length} việc hiệu lực, chưa ghi nhận điểm nghẽn nghiêm trọng`);
  }

  return {
    healthScore,
    headline,
    subline: subParts.join(' · '),
    overdueCount: overdueTasks.length,
    dueSoonCount: dueSoonTasks.length,
    needsLeadershipCount: leadershipTasks.length,
    mistakePeopleCount,
    longestOpenTask,
  };
}
