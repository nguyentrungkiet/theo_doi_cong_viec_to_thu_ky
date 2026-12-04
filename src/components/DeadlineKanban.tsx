import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Kanban,
  PlayCircle,
  User,
} from 'lucide-react';
import { TaskItem } from '../types/task';
import { formatDateVi } from '../utils/dateUtils';
import { PriorityBadge, ProgressBar } from './StatusBadge';

interface DeadlineKanbanProps {
  tasks: TaskItem[];
  onSelectTask: (task: TaskItem) => void;
}

interface KanbanColumn {
  key: string;
  title: string;
  subtitle: string;
  headerBg: string;
  badgeBg: string;
  icon: React.FC<{ className?: string }>;
  items: TaskItem[];
}

export const DeadlineKanban: React.FC<DeadlineKanbanProps> = ({ tasks, onSelectTask }) => {
  const activeTasks = tasks.filter((t) => !t.isCancelled);

  const overdue = activeTasks.filter((t) => !t.isCompleted && t.isOverdue);
  const urgentOrLeadership = activeTasks.filter(
    (t) => !t.isCompleted && !t.isOverdue && (t.isDueSoon || t.canLanhDaoChiDao)
  );
  const onTrack = activeTasks.filter(
    (t) => !t.isCompleted && !t.isOverdue && !t.isDueSoon && !t.canLanhDaoChiDao
  );
  const completed = activeTasks.filter((t) => t.isCompleted);

  const columns: KanbanColumn[] = [
    {
      key: 'overdue',
      title: 'Quá hạn xử lý',
      subtitle: 'Cần đôn đốc ngay',
      headerBg: 'border-red-200 bg-red-50/80 text-red-900',
      badgeBg: 'bg-red-600 text-white',
      icon: AlertCircle,
      items: overdue,
    },
    {
      key: 'urgent',
      title: 'Sắp hạn / Chờ chỉ đạo',
      subtitle: 'Trong 7 ngày hoặc cần duyệt',
      headerBg: 'border-amber-200 bg-amber-50/80 text-amber-950',
      badgeBg: 'bg-amber-600 text-white',
      icon: Clock,
      items: urgentOrLeadership,
    },
    {
      key: 'ontrack',
      title: 'Đang chạy trong hạn',
      subtitle: 'Triển khai bình thường',
      headerBg: 'border-blue-200 bg-blue-50/80 text-blue-950',
      badgeBg: 'bg-blue-600 text-white',
      icon: PlayCircle,
      items: onTrack,
    },
    {
      key: 'completed',
      title: 'Đã hoàn thành',
      subtitle: 'Đóng hồ sơ / lưu trữ',
      headerBg: 'border-emerald-200 bg-emerald-50/80 text-emerald-950',
      badgeBg: 'bg-emerald-600 text-white',
      icon: CheckCircle2,
      items: completed,
    },
  ];

  return (
    <section aria-label="Bảng tiến độ Kanban" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
            <Kanban className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Bảng tiến độ trực quan ({activeTasks.length} việc hiệu lực)
            </h2>
            <p className="text-xs text-slate-500">
              Phân nhóm công việc theo mức độ khẩn cấp và tình trạng hạn hoàn thành
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => {
          const Icon = col.icon;
          return (
            <div
              key={col.key}
              className="flex flex-col rounded-2xl border border-slate-200 bg-slate-100/60 shadow-sm"
            >
              <div
                className={`flex items-center justify-between rounded-t-2xl border-b px-4 py-3 ${col.headerBg}`}
              >
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wide">{col.title}</h3>
                    <p className="text-[11px] opacity-75">{col.subtitle}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums ${col.badgeBg}`}
                >
                  {col.items.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5 p-3">
                {col.items.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 text-center text-xs text-slate-400">
                    Không có công việc nào
                  </div>
                ) : (
                  col.items.map((task) => (
                    <button
                      key={task.maCV}
                      type="button"
                      onClick={() => onSelectTask(task)}
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-brand-700">
                          {task.maCV}
                        </span>
                        <PriorityBadge priority={task.mucUuTien} />
                      </div>

                      <p className="mt-1.5 text-xs font-semibold leading-snug text-slate-900 line-clamp-2">
                        {task.tenCongViec}
                      </p>

                      <div className="mt-2.5">
                        <ProgressBar
                          percent={task.tienDo}
                          isOverdue={task.isOverdue}
                          isCompleted={task.isCompleted}
                        />
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                          <User className="h-3 w-3 text-slate-400" />
                          {task.nguoiChuTri}
                        </span>
                        <span className="tabular-nums text-slate-500">
                          {task.elapsedDays !== null ? `${task.elapsedDays} ngày` : formatDateVi(task.hanHoanThanh)}
                        </span>
                      </div>

                      {task.errorReasons.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {task.errorReasons.map((r) => (
                            <span
                              key={r}
                              className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
