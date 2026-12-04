import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Filter,
  Sparkles,
  Users,
} from 'lucide-react';
import { PersonSummary, TaskItem } from '../types/task';
import { ProgressBar, StatusBadge } from './StatusBadge';

interface TeamPulseGridProps {
  personStats: PersonSummary[];
  onSelectTask: (task: TaskItem) => void;
  onFilterByOwner: (owner: string) => void;
  onOpenReminder: (person: PersonSummary) => void;
}

type TeamFilter = 'all' | 'mistakes' | 'active';

const ProgressRing: React.FC<{ percent: number; hasRisk: boolean; allDone: boolean }> = ({
  percent,
  hasRisk,
  allDone,
}) => {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor = allDone
    ? '#10b981'
    : hasRisk
      ? '#ef4444'
      : '#2563eb';

  return (
    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="4.5"
        />
        <circle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-slate-800 tabular-nums">
        {clamped}%
      </span>
    </div>
  );
};

export const TeamPulseGrid: React.FC<TeamPulseGridProps> = ({
  personStats,
  onSelectTask,
  onFilterByOwner,
  onOpenReminder,
}) => {
  const [filter, setFilter] = useState<TeamFilter>('all');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    if (filter === 'mistakes') return personStats.filter((p) => p.mistakeTaskCount > 0);
    if (filter === 'active') return personStats.filter((p) => p.inProgressCount + p.pendingCount > 0);
    return personStats;
  }, [personStats, filter]);

  const mistakePeopleCount = useMemo(
    () => personStats.filter((p) => p.mistakeTaskCount > 0).length,
    [personStats]
  );

  const activePeopleCount = useMemo(
    () => personStats.filter((p) => p.inProgressCount + p.pendingCount > 0).length,
    [personStats]
  );

  return (
    <section aria-label="Điều phối nhân sự trực quan" className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Điều phối nhân sự ({personStats.length} thành viên)
            </h2>
            <p className="text-xs text-slate-500">
              Mỗi thẻ thể hiện tổng quan tải việc, tiến độ trung bình, số ngày chạy lâu nhất và các sai sót cần xử lý
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition ${
              filter === 'all'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Tất cả ({personStats.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('mistakes')}
            className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition ${
              filter === 'mistakes'
                ? 'bg-rose-600 text-white shadow-sm'
                : mistakePeopleCount > 0
                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Có sai sót ({mistakePeopleCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`min-h-[32px] rounded-lg px-3 py-1 text-xs font-medium transition ${
              filter === 'active'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Đang có việc ({activePeopleCount})
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-sm">
          Không có nhân sự nào phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((person) => {
            const hasMistakes = person.mistakeTaskCount > 0;
            const allDone =
              person.totalActiveTasks > 0 && person.completedCount === person.totalActiveTasks;
            const isExpanded = Boolean(expandedCards[person.name]);
            const visibleTasks = isExpanded ? person.tasks : person.tasks.slice(0, 3);
            const hiddenCount = person.tasks.length - visibleTasks.length;

            return (
              <article
                key={person.name}
                className={`flex flex-col rounded-2xl border bg-white shadow-sm transition hover:shadow-md ${
                  hasMistakes ? 'border-rose-200' : 'border-slate-200'
                }`}
              >
                {/* Card Header */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-t-2xl border-b px-4 py-3.5 ${
                    hasMistakes
                      ? 'border-rose-100 bg-rose-50/40'
                      : 'border-slate-100 bg-slate-50/60'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ProgressRing
                      percent={person.avgProgress}
                      hasRisk={person.overdueCount > 0}
                      allDone={allDone}
                    />
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-bold text-slate-900">{person.name}</h3>
                      <p className="truncate text-[11px] text-slate-500">
                        {person.vaiTro || 'Thành viên Tổ Thư ký'}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-slate-700">
                          {person.totalActiveTasks} việc
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-blue-700">{person.inProgressCount} đang làm</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-emerald-700">{person.completedCount} xong</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    {hasMistakes ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                        <AlertOctagon className="h-3 w-3" />
                        {person.mistakeTaskCount} sai sót
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Ổn định
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 tabular-nums">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {person.maxElapsedDays !== null
                        ? `Lâu nhất ${person.maxElapsedDays} ngày`
                        : 'Chưa có việc'}
                    </span>
                  </div>
                </div>

                {/* Task Mini-Cards */}
                <div className="flex-1 space-y-2.5 p-4">
                  {person.tasks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-400">
                      Chưa được giao công việc nào trong kỳ lọc
                    </div>
                  ) : (
                    <>
                      {visibleTasks.map((task) => (
                        <button
                          key={task.maCV}
                          type="button"
                          onClick={() => onSelectTask(task)}
                          className={`w-full rounded-xl border p-2.5 text-left transition ${
                            task.hasMistake
                              ? 'border-rose-200 bg-rose-50/30 hover:bg-rose-50/70'
                              : 'border-slate-200/80 bg-slate-50/50 hover:border-brand-300 hover:bg-brand-50/30'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[11px] font-bold text-brand-700">
                                {task.maCV}
                              </span>
                              <StatusBadge task={task} />
                            </div>
                            <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                              {task.elapsedDays !== null ? `${task.elapsedDays} ngày` : '—'}
                            </span>
                          </div>

                          <p className="mt-1 text-xs font-semibold text-slate-900 line-clamp-1">
                            {task.tenCongViec}
                          </p>

                          <div className="mt-1.5">
                            <ProgressBar
                              percent={task.tienDo}
                              isOverdue={task.isOverdue}
                              isCompleted={task.isCompleted}
                            />
                          </div>

                          {task.errorReasons.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {task.errorReasons.map((reason) => (
                                <span
                                  key={reason}
                                  className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800"
                                >
                                  {reason}
                                </span>
                              ))}
                            </div>
                          )}
                        </button>
                      ))}

                      {hiddenCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCards((prev) => ({ ...prev, [person.name]: true }))
                          }
                          className="w-full rounded-lg border border-slate-200 py-1.5 text-xs font-semibold text-brand-700 hover:bg-slate-50"
                        >
                          Xem thêm {hiddenCount} công việc
                        </button>
                      )}
                      {isExpanded && person.tasks.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCards((prev) => ({ ...prev, [person.name]: false }))
                          }
                          className="w-full rounded-lg border border-slate-200 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Thu gọn bớt
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* Card Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5 text-xs">
                  <span className="text-slate-500">
                    {person.overdueCount > 0
                      ? `${person.overdueCount} quá hạn`
                      : person.hasIssueCount > 0
                        ? `${person.hasIssueCount} vướng mắc`
                        : 'Đúng tiến độ'}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {person.inProgressCount + person.pendingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenReminder(person)}
                        className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
                      >
                        <Sparkles className="h-3 w-3 text-amber-600" />
                        AI Đôn đốc
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onFilterByOwner(person.name)}
                      className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:text-brand-800"
                    >
                      <Filter className="h-3 w-3" />
                      Tra cứu
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
