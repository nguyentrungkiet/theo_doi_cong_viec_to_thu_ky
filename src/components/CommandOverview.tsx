import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartBucket,
  KpiMetrics,
  MonthlyTrendBucket,
  PersonSummary,
  SmartBriefing,
  TaskItem,
} from '../types/task';
import { formatDateVi } from '../utils/dateUtils';
import { ChartsGrid } from './ChartsGrid';
import { KpiCards, KpiQuickFilterKey } from './KpiCards';
import { ProgressBar } from './StatusBadge';

interface CommandOverviewProps {
  metrics: KpiMetrics;
  briefing: SmartBriefing;
  personStats: PersonSummary[];
  attentionTasks: TaskItem[];
  chartData: {
    byStatus: ChartBucket[];
    byPriority: ChartBucket[];
    byType: ChartBucket[];
    byOwner: ChartBucket[];
    onTimeVsLate: ChartBucket[];
    monthlyTrend: MonthlyTrendBucket[];
  };
  activeQuickFilter: KpiQuickFilterKey | null;
  onQuickFilter: (key: KpiQuickFilterKey) => void;
  onSelectTask: (task: TaskItem) => void;
  onSelectStatus: (status: string) => void;
  onSelectOwner: (owner: string) => void;
  onGoToTeam: () => void;
  onGoToKanban: () => void;
  onOpenAiAssistant: () => void;
}

export const CommandOverview: React.FC<CommandOverviewProps> = ({
  metrics,
  briefing,
  personStats,
  attentionTasks,
  chartData,
  activeQuickFilter,
  onQuickFilter,
  onSelectTask,
  onSelectStatus,
  onSelectOwner,
  onGoToTeam,
  onGoToKanban,
  onOpenAiAssistant,
}) => {
  const stackedData = personStats
    .filter((p) => p.totalActiveTasks > 0)
    .map((p) => ({
      name: p.name,
      'Hoàn thành': p.healthCompletedCount,
      'Trong hạn': p.healthOnTrackCount,
      'Sắp hạn': p.healthDueSoonCount,
      'Quá hạn / Sai sót': p.healthRiskCount,
    }));

  const topHotspots = attentionTasks.slice(0, 4);

  const healthColor =
    briefing.healthScore >= 80
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : briefing.healthScore >= 60
        ? 'text-amber-700 bg-amber-50 border-amber-200'
        : 'text-rose-700 bg-rose-50 border-rose-200';

  return (
    <div className="space-y-6">
      {/* 1. Smart Executive Briefing Banner */}
      <section
        aria-label="Tóm tắt điều hành thông minh"
        className="relative overflow-hidden rounded-2xl border border-brand-200/80 bg-gradient-to-r from-brand-50/90 via-white to-amber-50/50 p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
                  Tóm tắt điều hành thông minh
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${healthColor}`}
                >
                  <Activity className="h-3.5 w-3.5" />
                  Chỉ số vận hành: {briefing.healthScore}%
                </span>
              </div>
              <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
                {briefing.headline}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">{briefing.subline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={onOpenAiAssistant}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Hỏi AI / Báo cáo giao ban
            </button>
            {briefing.longestOpenTask && (
              <button
                type="button"
                onClick={() => onSelectTask(briefing.longestOpenTask!)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                Xem việc lâu nhất ({briefing.longestOpenTask.maCV})
              </button>
            )}
            <button
              type="button"
              onClick={onGoToTeam}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-800"
            >
              Điều phối nhân sự ({briefing.mistakePeopleCount} cần chú ý)
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. KPI Cards */}
      <KpiCards
        metrics={metrics}
        activeQuickFilter={activeQuickFilter}
        onQuickFilter={onQuickFilter}
      />

      {/* 3. Visual Command Split: Stacked Staff Health Chart + Action Hotspot Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Staff Workload & Health Stacked Bar */}
        <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                Sức khỏe & Tải công việc theo từng người
              </h3>
              <p className="text-xs text-slate-500">
                Nhìn nhanh ai đang hoàn thành tốt, ai có việc quá hạn hoặc sai sót (nhấn vào thanh để lọc)
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToTeam}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
            >
              Chi tiết từng người
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-72 w-full flex-1">
            {stackedData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400">
                Chưa có dữ liệu công việc trong kỳ lọc hiện tại
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stackedData}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={92}
                    tick={{ fontSize: 12, fontWeight: 600, fill: '#1e293b' }}
                  />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar
                    dataKey="Hoàn thành"
                    stackId="a"
                    fill="#10b981"
                    cursor="pointer"
                    onClick={(data) => data?.name && onSelectOwner(String(data.name))}
                  />
                  <Bar
                    dataKey="Trong hạn"
                    stackId="a"
                    fill="#2563eb"
                    cursor="pointer"
                    onClick={(data) => data?.name && onSelectOwner(String(data.name))}
                  />
                  <Bar
                    dataKey="Sắp hạn"
                    stackId="a"
                    fill="#f59e0b"
                    cursor="pointer"
                    onClick={(data) => data?.name && onSelectOwner(String(data.name))}
                  />
                  <Bar
                    dataKey="Quá hạn / Sai sót"
                    stackId="a"
                    fill="#ef4444"
                    radius={[0, 4, 4, 0]}
                    cursor="pointer"
                    onClick={(data) => data?.name && onSelectOwner(String(data.name))}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Right: Top Action Hotspot Cards */}
        <section className="flex flex-col rounded-xl border border-amber-200/80 bg-white p-4 shadow-sm sm:p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                  Điểm nóng cần xử lý ({attentionTasks.length})
                </h3>
                <p className="text-xs text-slate-500">Ưu tiên việc quá hạn, vướng mắc, chờ chỉ đạo</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToKanban}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
            >
              Mở Kanban
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {topHotspots.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-emerald-200 bg-emerald-50/50 p-6 text-center text-xs font-medium text-emerald-700">
              Tuyệt vời! Hiện không có công việc nào thuộc diện điểm nóng khẩn.
            </div>
          ) : (
            <div className="space-y-2.5">
              {topHotspots.map((task) => (
                <button
                  key={task.maCV}
                  type="button"
                  onClick={() => onSelectTask(task)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-left transition hover:border-amber-300 hover:bg-amber-50/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-brand-700">
                        {task.maCV}
                      </span>
                      {task.isOverdue && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Quá hạn {task.daysUntilDeadline !== null ? `${Math.abs(task.daysUntilDeadline)}n` : ''}
                        </span>
                      )}
                      {task.canLanhDaoChiDao && (
                        <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800">
                          Chờ chỉ đạo
                        </span>
                      )}
                      {task.hasIssue && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">
                          Vướng mắc
                        </span>
                      )}
                    </div>
                    {task.elapsedDays !== null && (
                      <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {task.elapsedDays} ngày
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs font-semibold text-slate-900 line-clamp-1">
                    {task.tenCongViec}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                      <User className="h-3 w-3 text-slate-400" />
                      <strong className="font-semibold text-slate-800">{task.nguoiChuTri}</strong>
                      {' · '}
                      Hạn {formatDateVi(task.hanHoanThanh)}
                    </span>
                    <div className="w-24">
                      <ProgressBar
                        percent={task.tienDo}
                        isOverdue={task.isOverdue}
                        isCompleted={task.isCompleted}
                      />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 4. Interactive Analytics Charts */}
      <ChartsGrid
        byStatus={chartData.byStatus}
        byPriority={chartData.byPriority}
        byType={chartData.byType}
        byOwner={chartData.byOwner}
        onTimeVsLate={chartData.onTimeVsLate}
        monthlyTrend={chartData.monthlyTrend}
        onSelectStatus={onSelectStatus}
        onSelectOwner={onSelectOwner}
      />
    </div>
  );
};
