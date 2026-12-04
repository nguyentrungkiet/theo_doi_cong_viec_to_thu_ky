import React from 'react';
import { AlertTriangle, Calendar, Eye, User } from 'lucide-react';
import { TaskItem } from '../types/task';
import { formatDateVi } from '../utils/dateUtils';
import { ProgressBar, StatusBadge } from './StatusBadge';

interface AttentionTableProps {
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
}

const ReasonBadges: React.FC<{ task: TaskItem }> = ({ task }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <span className="font-mono text-xs font-semibold text-brand-700">{task.maCV}</span>
    {task.isOverdue && (
      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">
        Quá hạn
      </span>
    )}
    {task.isDueSoon && (
      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
        Sắp đến hạn
      </span>
    )}
    {task.canLanhDaoChiDao && (
      <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[11px] font-semibold text-orange-800">
        Chờ chỉ đạo
      </span>
    )}
    {task.hasIssue && (
      <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-semibold text-rose-800">
        Có vướng mắc
      </span>
    )}
  </div>
);

export const AttentionTable: React.FC<AttentionTableProps> = ({ tasks, onSelectTask }) => {
  return (
    <section
      aria-label="Công việc cần theo dõi"
      className="rounded-xl border border-amber-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/70 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Công việc cần theo dõi ({tasks.length})
            </h2>
            <p className="text-xs text-slate-600">
              Gồm công việc quá hạn, sắp đến hạn trong 7 ngày, đang có vướng mắc hoặc chờ lãnh đạo chỉ đạo
            </p>
          </div>
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="px-6 py-8 text-center text-sm text-slate-500">
          Không có công việc nào thuộc diện cần theo dõi khẩn trong kỳ lọc hiện tại.
        </div>
      ) : (
        <>
          {/* Mobile Card View (< md) */}
          <div className="divide-y divide-slate-200 md:hidden">
            {tasks.map((task) => (
              <div
                key={task.maCV}
                onClick={() => onSelectTask(task)}
                className="cursor-pointer space-y-2.5 p-4 transition active:bg-amber-50/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <ReasonBadges task={task} />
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
                    Hạn:{' '}
                    <strong
                      className={
                        task.isOverdue
                          ? 'text-red-600'
                          : task.isDueSoon
                            ? 'text-amber-700'
                            : 'text-slate-800'
                      }
                    >
                      {formatDateVi(task.hanHoanThanh)}
                    </strong>
                  </span>
                </div>

                <ProgressBar
                  percent={task.tienDo}
                  isOverdue={task.isOverdue}
                  isCompleted={task.isCompleted}
                />

                {task.hasIssue && (
                  <p className="rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                    <strong>Vướng mắc:</strong> {task.vuongMac}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3 sm:px-6">Công việc & Lý do chú ý</th>
                  <th className="px-4 py-3">Người chủ trì</th>
                  <th className="px-4 py-3">Hạn hoàn thành</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Tiến độ</th>
                  <th className="px-4 py-3">Vướng mắc</th>
                  <th className="px-4 py-3 text-right sm:px-6">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {tasks.map((task) => (
                  <tr
                    key={task.maCV}
                    onClick={() => onSelectTask(task)}
                    className="cursor-pointer transition hover:bg-amber-50/40"
                  >
                    <td className="px-4 py-3 sm:px-6">
                      <ReasonBadges task={task} />
                      <p className="mt-1 font-medium text-slate-900 line-clamp-2">
                        {task.tenCongViec}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                      {task.nguoiChuTri}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                      <span
                        className={
                          task.isOverdue
                            ? 'font-semibold text-red-600'
                            : task.isDueSoon
                              ? 'font-semibold text-amber-700'
                              : 'text-slate-600'
                        }
                      >
                        {formatDateVi(task.hanHoanThanh)}
                      </span>
                      {task.elapsedDays !== null && (
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Đã chạy {task.elapsedDays} ngày
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge task={task} />
                    </td>
                    <td className="px-4 py-3">
                      <ProgressBar
                        percent={task.tienDo}
                        isOverdue={task.isOverdue}
                        isCompleted={task.isCompleted}
                      />
                    </td>
                    <td className="max-w-xs px-4 py-3 text-xs text-slate-600">
                      {task.hasIssue ? (
                        <span className="text-red-700 line-clamp-2">{task.vuongMac}</span>
                      ) : (
                        <span className="text-slate-400">Không có</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right sm:px-6">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTask(task);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};
