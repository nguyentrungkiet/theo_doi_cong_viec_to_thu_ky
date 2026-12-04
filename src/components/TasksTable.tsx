import React, { useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Filter,
  FilterX,
  Search,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { FilterState, SortField, TaskItem } from '../types/task';
import { formatDateVi } from '../utils/dateUtils';
import { paginateItems } from '../utils/filters';
import { DeadlineBadge, PriorityBadge, ProgressBar, StatusBadge } from './StatusBadge';

interface TasksTableProps {
  tasks: TaskItem[];
  filters: FilterState;
  onFilterChange: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onResetFilters: () => void;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  options: {
    trangThai: string[];
    nguoiChuTri: string[];
    loaiCongViec: string[];
    mucUuTien: string[];
  };
  onSelectTask: (task: TaskItem) => void;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function exportTasksToCsv(tasks: TaskItem[]) {
  const headers = [
    'Mã CV',
    'Tên công việc',
    'Loại công việc',
    'Người chủ trì',
    'Ngày tiếp nhận',
    'Hạn hoàn thành',
    'Tình trạng hạn',
    'Mức ưu tiên',
    'Trạng thái',
    'Tiến độ (%)',
    'Cần lãnh đạo chỉ đạo',
    'Vướng mắc',
  ];

  const rows = tasks.map((t) => [
    t.maCV,
    t.tenCongViec,
    t.loaiCongViec,
    t.nguoiChuTri,
    formatDateVi(t.ngayTiepNhan),
    formatDateVi(t.hanHoanThanh),
    t.deadlineStatusLabel,
    t.mucUuTien,
    t.trangThai,
    t.tienDo,
    t.canLanhDaoChiDao ? 'Có' : 'Không',
    t.vuongMac,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cong_viec_to_thu_ky_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const TasksTable: React.FC<TasksTableProps> = ({
  tasks,
  filters,
  onFilterChange,
  onResetFilters,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  options,
  onSelectTask,
}) => {
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const paginated = paginateItems(tasks, page, pageSize);

  const activeAdvancedCount = [
    filters.trangThai !== 'ALL',
    filters.nguoiChuTri !== 'ALL',
    filters.loaiCongViec !== 'ALL',
    filters.mucUuTien !== 'ALL',
    filters.tinhTrangHan !== 'ALL',
    filters.dateFrom !== '',
    filters.dateTo !== '',
    filters.onlyNeedsAttention,
  ].filter(Boolean).length;

  const hasActiveFilters = filters.search !== '' || activeAdvancedCount > 0;

  return (
    <section
      id="tasks-section"
      aria-label="Danh sách công việc đầy đủ"
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="border-b border-slate-200 px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Bảng công việc đầy đủ ({tasks.length})
            </h2>
            <p className="text-xs text-slate-500">
              Nhấp vào từng công việc để xem chi tiết hồ sơ và lịch sử cập nhật tiến độ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FilterX className="h-3.5 w-3.5" />
                Xóa bộ lọc
              </button>
            )}
            <button
              type="button"
              onClick={() => exportTasksToCsv(tasks)}
              disabled={tasks.length === 0}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất CSV
            </button>
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
              <label htmlFor="sort-select" className="hidden font-medium sm:inline">
                Sắp xếp:
              </label>
              <select
                id="sort-select"
                value={filters.sortBy}
                onChange={(e) => onFilterChange('sortBy', e.target.value as SortField)}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
              >
                <option value="deadline_asc">Hạn gần nhất</option>
                <option value="priority_desc">Mức ưu tiên (cao → thấp)</option>
                <option value="progress_desc">Tiến độ (cao → thấp)</option>
                <option value="progress_asc">Tiến độ (thấp → cao)</option>
                <option value="code_asc">Mã công việc (A → Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Search + Mobile Filter Toggle */}
        <div className="mt-4 flex flex-col gap-2.5 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              placeholder="Tìm theo tên hoặc mã (VD: CV-001)..."
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="flex min-h-[38px] items-center justify-between rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <span className="inline-flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-brand-700" />
              Bộ lọc nâng cao
              {activeAdvancedCount > 0 && (
                <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] text-white">
                  {activeAdvancedCount}
                </span>
              )}
            </span>
            {showMobileFilters ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>
        </div>

        {/* Filter Controls (Always visible on md+, collapsible on mobile) */}
        <div className={`${showMobileFilters ? 'block' : 'hidden'} mt-3 space-y-2.5 md:mt-4 md:block`}>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            <div className="relative hidden sm:col-span-2 md:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => onFilterChange('search', e.target.value)}
                placeholder="Tìm theo tên công việc hoặc mã (VD: CV-001)..."
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <select
              aria-label="Lọc theo trạng thái"
              value={filters.trangThai}
              onChange={(e) => onFilterChange('trangThai', e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              <option value="ALL">Tất cả trạng thái</option>
              {options.trangThai.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo người chủ trì"
              value={filters.nguoiChuTri}
              onChange={(e) => onFilterChange('nguoiChuTri', e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              <option value="ALL">Tất cả người chủ trì</option>
              {options.nguoiChuTri.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo loại công việc"
              value={filters.loaiCongViec}
              onChange={(e) => onFilterChange('loaiCongViec', e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              <option value="ALL">Tất cả loại việc</option>
              {options.loaiCongViec.map((tp) => (
                <option key={tp} value={tp}>
                  {tp}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo mức ưu tiên"
              value={filters.mucUuTien}
              onChange={(e) => onFilterChange('mucUuTien', e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              <option value="ALL">Tất cả mức ưu tiên</option>
              {options.mucUuTien.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <select
              aria-label="Lọc theo tình trạng hạn"
              value={filters.tinhTrangHan}
              onChange={(e) => onFilterChange('tinhTrangHan', e.target.value)}
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              <option value="ALL">Tất cả tình trạng hạn</option>
              <option value="overdue">Quá hạn</option>
              <option value="due_soon">Sắp đến hạn (7 ngày)</option>
              <option value="on_track">Trong hạn</option>
              <option value="completed_on_time">Hoàn thành đúng hạn</option>
              <option value="completed_late">Hoàn thành trễ</option>
              <option value="missing_data">Thiếu dữ liệu ngày</option>
              <option value="cancelled">Đã hủy</option>
            </select>

            <select
              aria-label="Chọn mốc ngày lọc"
              value={filters.dateField}
              onChange={(e) =>
                onFilterChange('dateField', e.target.value as 'hanHoanThanh' | 'ngayTiepNhan')
              }
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
            >
              <option value="hanHoanThanh">Lọc theo: Hạn hoàn thành</option>
              <option value="ngayTiepNhan">Lọc theo: Ngày tiếp nhận</option>
            </select>

            <div className="flex items-center gap-1.5">
              <span className="whitespace-nowrap text-xs text-slate-500">Từ:</span>
              <input
                type="date"
                aria-label="Từ ngày"
                value={filters.dateFrom}
                onChange={(e) => onFilterChange('dateFrom', e.target.value)}
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="whitespace-nowrap text-xs text-slate-500">Đến:</span>
              <input
                type="date"
                aria-label="Đến ngày"
                value={filters.dateTo}
                onChange={(e) => onFilterChange('dateTo', e.target.value)}
                className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <label className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={filters.onlyNeedsAttention}
                onChange={(e) => onFilterChange('onlyNeedsAttention', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Chỉ hiện việc cần theo dõi
            </label>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {paginated.items.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-600">
            Không tìm thấy công việc nào phù hợp với điều kiện lọc.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile Card View (< md) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {paginated.items.map((task) => (
              <div
                key={task.maCV}
                onClick={() => onSelectTask(task)}
                className="cursor-pointer space-y-2.5 p-4 transition active:bg-blue-50/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-semibold text-brand-700">
                      {task.maCV}
                    </span>
                    <PriorityBadge priority={task.mucUuTien} />
                  </div>
                  <StatusBadge task={task} />
                </div>

                <p className="text-sm font-semibold leading-snug text-slate-900">
                  {task.tenCongViec}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    <strong className="font-medium text-slate-800">{task.nguoiChuTri}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    Hạn: <strong className="text-slate-800">{formatDateVi(task.hanHoanThanh)}</strong>
                  </span>
                  {task.elapsedDays !== null && (
                    <span className="text-slate-500 tabular-nums">
                      ({task.isCompleted ? `Xong sau ${task.elapsedDays} ngày` : `Đã chạy ${task.elapsedDays} ngày`})
                    </span>
                  )}
                  <DeadlineBadge status={task.deadlineStatus} label={task.deadlineStatusLabel} />
                </div>

                <ProgressBar
                  percent={task.tienDo}
                  isOverdue={task.isOverdue}
                  isCompleted={task.isCompleted}
                />
              </div>
            ))}
          </div>

          {/* Desktop Table View (>= md) — gọn 8 cột vừa khít màn hình 1280px+ */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-3 py-3 pl-5">Mã</th>
                  <th className="px-3 py-3">Công việc</th>
                  <th className="px-3 py-3">Chủ trì</th>
                  <th className="px-3 py-3">Tiếp nhận</th>
                  <th className="px-3 py-3">Hạn & Tình trạng</th>
                  <th className="px-3 py-3">Ưu tiên</th>
                  <th className="px-3 py-3">Trạng thái</th>
                  <th className="px-3 py-3 pr-5">Tiến độ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginated.items.map((task) => (
                  <tr
                    key={task.maCV}
                    onClick={() => onSelectTask(task)}
                    className="cursor-pointer transition hover:bg-blue-50/40"
                  >
                    <td className="whitespace-nowrap px-3 py-3 pl-5 font-mono text-xs font-semibold text-brand-700">
                      {task.maCV}
                    </td>
                    <td className="max-w-sm px-3 py-3">
                      <p className="font-medium text-slate-900 line-clamp-2">{task.tenCongViec}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-slate-500">{task.loaiCongViec}</span>
                        {task.canLanhDaoChiDao && !task.isCompleted && !task.isCancelled && (
                          <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-medium text-orange-800">
                            Cần lãnh đạo chỉ đạo
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-800">
                      {task.nguoiChuTri}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs tabular-nums text-slate-600">
                      <div>{formatDateVi(task.ngayTiepNhan)}</div>
                      {task.elapsedDays !== null && (
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {task.isCompleted
                            ? `Xong sau ${task.elapsedDays} ngày`
                            : `Đã chạy ${task.elapsedDays} ngày`}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <div className="text-xs font-medium tabular-nums text-slate-700">
                        {formatDateVi(task.hanHoanThanh)}
                      </div>
                      <div className="mt-1">
                        <DeadlineBadge
                          status={task.deadlineStatus}
                          label={task.deadlineStatusLabel}
                        />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <PriorityBadge priority={task.mucUuTien} />
                    </td>
                    <td className="whitespace-nowrap px-3 py-3">
                      <StatusBadge task={task} />
                    </td>
                    <td className="px-3 py-3 pr-5">
                      <ProgressBar
                        percent={task.tienDo}
                        isOverdue={task.isOverdue}
                        isCompleted={task.isCompleted}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <span>Hiển thị</span>
          <select
            aria-label="Số dòng mỗi trang"
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="min-h-[36px] rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
          <span>
            / trang — Tổng <strong>{paginated.totalItems}</strong> công việc
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={paginated.page <= 1}
            onClick={() => onPageChange(paginated.page - 1)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Trước
          </button>
          <span className="px-2 font-medium text-slate-700">
            Trang {paginated.page} / {paginated.totalPages}
          </span>
          <button
            type="button"
            disabled={paginated.page >= paginated.totalPages}
            onClick={() => onPageChange(paginated.page + 1)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Sau
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
