import { FilterState, TaskItem } from '../types/task';

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  trangThai: 'ALL',
  nguoiChuTri: 'ALL',
  loaiCongViec: 'ALL',
  mucUuTien: 'ALL',
  tinhTrangHan: 'ALL',
  dateFrom: '',
  dateTo: '',
  dateField: 'hanHoanThanh',
  onlyNeedsAttention: false,
  sortBy: 'deadline_asc',
};

const PRIORITY_WEIGHT: Record<string, number> = {
  'Khẩn cấp': 4,
  Cao: 3,
  'Trung bình': 2,
  Thấp: 1,
};

export function filterAndSortTasks(tasks: TaskItem[], filters: FilterState): TaskItem[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    if (query) {
      const matchCode = task.maCV.toLowerCase().includes(query);
      const matchName = task.tenCongViec.toLowerCase().includes(query);
      if (!matchCode && !matchName) return false;
    }

    if (filters.trangThai !== 'ALL' && task.trangThai !== filters.trangThai) {
      return false;
    }

    if (filters.nguoiChuTri !== 'ALL' && task.nguoiChuTri !== filters.nguoiChuTri) {
      return false;
    }

    if (filters.loaiCongViec !== 'ALL' && task.loaiCongViec !== filters.loaiCongViec) {
      return false;
    }

    if (filters.mucUuTien !== 'ALL' && task.mucUuTien !== filters.mucUuTien) {
      return false;
    }

    if (filters.tinhTrangHan !== 'ALL' && task.deadlineStatus !== filters.tinhTrangHan) {
      return false;
    }

    if (filters.onlyNeedsAttention && !task.needsAttention) {
      return false;
    }

    if (filters.dateFrom || filters.dateTo) {
      const targetDate =
        filters.dateField === 'ngayTiepNhan' ? task.ngayTiepNhan : task.hanHoanThanh;
      if (!targetDate) return false;
      if (filters.dateFrom && targetDate < filters.dateFrom) return false;
      if (filters.dateTo && targetDate > filters.dateTo) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'deadline_asc': {
        if (!a.hanHoanThanh && !b.hanHoanThanh) return a.maCV.localeCompare(b.maCV);
        if (!a.hanHoanThanh) return 1;
        if (!b.hanHoanThanh) return -1;
        const cmp = a.hanHoanThanh.localeCompare(b.hanHoanThanh);
        return cmp !== 0 ? cmp : a.maCV.localeCompare(b.maCV);
      }
      case 'priority_desc': {
        const wa = PRIORITY_WEIGHT[a.mucUuTien] ?? 0;
        const wb = PRIORITY_WEIGHT[b.mucUuTien] ?? 0;
        if (wb !== wa) return wb - wa;
        return a.maCV.localeCompare(b.maCV);
      }
      case 'progress_desc':
        return b.tienDo - a.tienDo || a.maCV.localeCompare(b.maCV);
      case 'progress_asc':
        return a.tienDo - b.tienDo || a.maCV.localeCompare(b.maCV);
      case 'code_asc':
      default:
        return a.maCV.localeCompare(b.maCV);
    }
  });
}

export function paginateItems<T>(items: T[], page: number, pageSize: number) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const startIndex = (safePage - 1) * pageSize;
  return {
    items: items.slice(startIndex, startIndex + pageSize),
    page: safePage,
    totalPages,
    totalItems,
  };
}
