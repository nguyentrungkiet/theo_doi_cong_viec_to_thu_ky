import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  Filter,
  Users,
} from 'lucide-react';
import { PersonSummary, TaskItem } from '../types/task';
import { formatDateVi } from '../utils/dateUtils';
import { ProgressBar, StatusBadge } from './StatusBadge';

interface StaffStatsSectionProps {
  personStats: PersonSummary[];
  onSelectTask: (task: TaskItem) => void;
  onFilterByOwner: (owner: string) => void;
}

type StaffViewFilter = 'all' | 'mistakes' | 'active';

function formatElapsedLabel(task: TaskItem): string {
  if (task.elapsedDays === null) return 'Chưa rõ ngày';
  if (task.isCompleted) return `Xong sau ${task.elapsedDays} ngày`;
  return `Đã chạy ${task.elapsedDays} ngày`;
}

function formatDeadlineDelta(task: TaskItem): { text: string; toneClass: string } | null {
  if (task.isCancelled || task.daysUntilDeadline === null) return null;
  if (task.isCompleted) {
    if (task.daysUntilDeadline < 0) {
      return {
        text: `Trễ ${Math.abs(task.daysUntilDeadline)} ngày`,
        toneClass: 'text-rose-700 bg-rose-50 border-rose-200',
      };
    }
    return {
      text: 'Đúng hạn',
      toneClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    };
  }
  if (task.daysUntilDeadline < 0) {
    return {
      text: `Quá hạn ${Math.abs(task.daysUntilDeadline)} ngày`,
      toneClass: 'text-red-700 bg-red-50 border-red-200',
    };
  }
  if (task.daysUntilDeadline === 0) {
    return {
      text: 'Hạn hôm nay',
      toneClass: 'text-amber-800 bg-amber-50 border-amber-200',
    };
  }
  return {
    text: `Còn ${task.daysUntilDeadline} ngày`,
    toneClass:
      task.daysUntilDeadline <= 7
        ? 'text-amber-800 bg-amber-50 border-amber-200'
        : 'text-slate-600 bg-slate-50 border-slate-200',
  };
}

export const StaffStatsSection: React.FC<StaffStatsSectionProps> = ({
  personStats,
  onSelectTask,
  onFilterByOwner,
}) => {
  const [viewFilter, setViewFilter] = useState<StaffViewFilter>('all');
  const [expandedNames, setExpandedNames] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const p of personStats) {
      if (p.mistakeTaskCount > 0) {
        initial[p.name] = true;
      }
    }
    return initial;
  });

  const filteredStats = useMemo(() => {
    if (viewFilter === 'mistakes') {
      return personStats.filter((p) => p.mistakeTaskCount > 0);
    }
    if (viewFilter === 'active') {
      return personStats.filter((p) => p.inProgressCount + p.pendingCount > 0);
    }
    return personStats;
  }, [personStats, viewFilter]);

  const peopleWithMistakesCount = useMemo(
    () => personStats.filter((p) => p.mistakeTaskCount > 0).length,
    [personStats]
  );

  const peopleWithActiveCount = useMemo(
    () => personStats.filter((p) => p.inProgressCount + p.pendingCount > 0).length,
    [personStats]
  );

  const allExpanded =
    filteredStats.length > 0 && filteredStats.every((p) => Boolean(expandedNames[p.name]));

  const togglePerson = (name: string) => {
    setExpandedNames((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const toggleExpandAll = () => {
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = { ...expandedNames };
    for (const p of filteredStats) {
      updated[p.name] = nextState;
    }
    setExpandedNames(updated);
  };

  return (
    <section
      aria-label="Thống kê theo từng người"
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Thống kê theo từng người ({personStats.length})
            </h2>
            <p className="text-xs text-slate-500">
              Theo dõi ai đang làm việc gì, tiến độ tới đâu, đã chạy mấy ngày và các sai sót / tồn tại
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 print:hidden">
          <button
            type="button"
            onClick={() => setViewFilter('all')}
            className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition ${
              viewFilter === 'all'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Tất cả ({personStats.length})
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('mistakes')}
            className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition ${
              viewFilter === 'mistakes'
                ? 'bg-rose-600 text-white shadow-sm'
                : peopleWithMistakesCount > 0
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Có sai sót / tồn tại ({peopleWithMistakesCount})
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('active')}
            className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition ${
              viewFilter === 'active'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Đang có việc ({peopleWithActiveCount})
          </button>
          {filteredStats.length > 0 && (
            <button
              type="button"
              onClick={toggleExpandAll}
              className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
            </button>
          )}
        </div>
      </div>

      {filteredStats.length === 0 ? (
        <div className="px-6 py-8 text-center text-sm text-slate-500">
          Không có nhân sự nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {filteredStats.map((person) => {
            const isExpanded = Boolean(expandedNames[person.name]);
            const hasMistakes = person.mistakeTaskCount > 0;

            return (
              <div key={person.name} className="bg-white">
                {/* Summary Row */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-expanded={isExpanded}
                  onClick={() => togglePerson(person.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      togglePerson(person.name);
                    }
                  }}
                  className={`flex cursor-pointer flex-col gap-3 px-4 py-3.5 transition sm:px-6 lg:flex-row lg:items-center lg:justify-between ${
                    hasMistakes ? 'hover:bg-rose-50/40' : 'hover:bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-start gap-2.5 lg:min-w-[230px]">
                    <span className="mt-0.5 text-slate-400">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{person.name}</span>
                        {person.vaiTro && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {person.vaiTro}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {person.totalActiveTasks} việc
                        {person.cancelledCount > 0 ? ` (${person.cancelledCount} đã hủy)` : ''}
                        {' · '}
                        <span className="text-blue-700">{person.inProgressCount} đang làm</span>
                        {person.pendingCount > 0 && ` · ${person.pendingCount} chờ/tạm dừng`}
                        {' · '}
                        <span className="text-emerald-700">{person.completedCount} xong</span>
                      </p>
                    </div>
                  </div>

                  {/* Progress + Elapsed + Mistakes Summary */}
                  <div className="flex flex-wrap items-center gap-4 pl-6 lg:flex-1 lg:justify-end lg:pl-0">
                    <div className="w-32">
                      <div className="mb-0.5 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Tiến độ TB</span>
                        <span className="font-semibold text-slate-700 tabular-nums">
                          {person.avgProgress}%
                        </span>
                      </div>
                      <ProgressBar
                        percent={person.avgProgress}
                        isOverdue={person.overdueCount > 0}
                        isCompleted={
                          person.totalActiveTasks > 0 &&
                          person.completedCount === person.totalActiveTasks
                        }
                      />
                    </div>

                    <div className="min-w-[92px] text-xs">
                      <span className="block text-[11px] text-slate-500">Lâu nhất</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {person.maxElapsedDays !== null ? `${person.maxElapsedDays} ngày` : '—'}
                      </span>
                    </div>

                    <div className="flex min-w-[180px] flex-wrap items-center gap-1.5">
                      {!hasMistakes ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Không sai sót
                        </span>
                      ) : (
                        <>
                          {person.overdueCount > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                              <AlertOctagon className="h-3 w-3" />
                              Quá hạn: {person.overdueCount}
                            </span>
                          )}
                          {person.completedLateCount > 0 && (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                              Trễ hạn: {person.completedLateCount}
                            </span>
                          )}
                          {person.hasIssueCount > 0 && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              Vướng mắc: {person.hasIssueCount}
                            </span>
                          )}
                          {person.missingDataCount > 0 && (
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              Thiếu dữ liệu: {person.missingDataCount}
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFilterByOwner(person.name);
                      }}
                      title="Lọc bảng công việc chi tiết theo người này"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 print:hidden"
                    >
                      <Filter className="h-3 w-3" />
                      Lọc bảng
                    </button>
                  </div>
                </div>

                {/* Expanded Task List for this Person */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6">
                    {person.tasks.length === 0 ? (
                      <p className="py-2 text-xs text-slate-500">
                        Chưa có công việc nào được giao trong kỳ lọc hiện tại.
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                          <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                            <tr>
                              <th className="px-3 py-2.5">Công việc đang làm</th>
                              <th className="px-3 py-2.5">Tới đâu</th>
                              <th className="px-3 py-2.5">Mấy ngày rồi</th>
                              <th className="px-3 py-2.5">Sai sót / Vướng mắc</th>
                              <th className="px-3 py-2.5 text-right">Chi tiết</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {person.tasks.map((task) => {
                              const deadlineDelta = formatDeadlineDelta(task);
                              return (
                                <tr
                                  key={task.maCV}
                                  onClick={() => onSelectTask(task)}
                                  className="cursor-pointer transition hover:bg-brand-50/40"
                                >
                                  <td className="max-w-sm px-3 py-2.5">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono font-semibold text-brand-700">
                                        {task.maCV}
                                      </span>
                                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                                        {task.loaiCongViec}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 font-medium text-slate-900 line-clamp-2">
                                      {task.tenCongViec}
                                    </p>
                                    {task.buocTiepTheo && !task.isCompleted && (
                                      <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                                        Tiếp theo: {task.buocTiepTheo}
                                      </p>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <div className="space-y-1.5">
                                      <StatusBadge task={task} />
                                      <div className="w-28">
                                        <ProgressBar
                                          percent={task.tienDo}
                                          isOverdue={task.isOverdue}
                                          isCompleted={task.isCompleted}
                                        />
                                      </div>
                                    </div>
                                  </td>
                                  <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                                    <div className="font-semibold text-slate-800">
                                      {formatElapsedLabel(task)}
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-slate-500">
                                      Hạn: {formatDateVi(task.hanHoanThanh)}
                                    </div>
                                    {deadlineDelta && (
                                      <span
                                        className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${deadlineDelta.toneClass}`}
                                      >
                                        {deadlineDelta.text}
                                      </span>
                                    )}
                                  </td>
                                  <td className="max-w-xs px-3 py-2.5">
                                    {task.errorReasons.length === 0 ? (
                                      <span className="text-emerald-700 font-medium">
                                        Bình thường
                                      </span>
                                    ) : (
                                      <div className="space-y-1">
                                        <div className="flex flex-wrap gap-1">
                                          {task.errorReasons.map((reason) => (
                                            <span
                                              key={reason}
                                              className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800"
                                            >
                                              {reason}
                                            </span>
                                          ))}
                                        </div>
                                        {task.hasIssue && (
                                          <p className="text-[11px] text-rose-700 line-clamp-2">
                                            {task.vuongMac}
                                          </p>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                  <td className="whitespace-nowrap px-3 py-2.5 text-right">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onSelectTask(task);
                                      }}
                                      className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                      <Eye className="h-3 w-3" />
                                      Xem
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
