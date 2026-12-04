import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { KpiMetrics } from '../types/task';

export type KpiQuickFilterKey =
  | 'all'
  | 'in_progress'
  | 'completed'
  | 'overdue'
  | 'due_soon'
  | 'needs_attention';

interface KpiCardsProps {
  metrics: KpiMetrics;
  activeQuickFilter?: KpiQuickFilterKey | null;
  onQuickFilter?: (key: KpiQuickFilterKey) => void;
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  metrics,
  activeQuickFilter,
  onQuickFilter,
}) => {
  const cards: Array<{
    key: KpiQuickFilterKey;
    title: string;
    value: number;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
    accent: string;
    iconBg: string;
    valueColor: string;
  }> = [
    {
      key: 'all',
      title: 'Tổng số công việc',
      value: metrics.totalActiveTasks,
      subtitle:
        metrics.cancelledCount > 0
          ? `Không tính ${metrics.cancelledCount} việc đã hủy`
          : 'Đang hiệu lực (không tính Hủy)',
      icon: ClipboardList,
      accent: 'border-l-brand-600',
      iconBg: 'bg-brand-50 text-brand-700',
      valueColor: 'text-slate-900',
    },
    {
      key: 'in_progress',
      title: 'Đang thực hiện',
      value: metrics.inProgressCount,
      subtitle: 'Công việc đang triển khai xử lý',
      icon: Loader2,
      accent: 'border-l-blue-600',
      iconBg: 'bg-blue-50 text-blue-700',
      valueColor: 'text-blue-700',
    },
    {
      key: 'completed',
      title: 'Đã hoàn thành',
      value: metrics.completedCount,
      subtitle: `Tỷ lệ: ${metrics.completionRate}% (${metrics.filterPeriodLabel})`,
      icon: CheckCircle2,
      accent: 'border-l-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-700',
      valueColor: 'text-emerald-700',
    },
    {
      key: 'overdue',
      title: 'Quá hạn',
      value: metrics.overdueCount,
      subtitle: 'Hạn hoàn thành trước hôm nay',
      icon: AlertCircle,
      accent: 'border-l-red-600',
      iconBg: 'bg-red-50 text-red-700',
      valueColor: metrics.overdueCount > 0 ? 'text-red-600' : 'text-slate-900',
    },
    {
      key: 'due_soon',
      title: 'Sắp đến hạn (7 ngày)',
      value: metrics.dueSoonCount,
      subtitle: 'Từ hôm nay đến hết 7 ngày tới',
      icon: Clock,
      accent: 'border-l-amber-500',
      iconBg: 'bg-amber-50 text-amber-700',
      valueColor: metrics.dueSoonCount > 0 ? 'text-amber-700' : 'text-slate-900',
    },
    {
      key: 'needs_attention',
      title: 'Chờ lãnh đạo chỉ đạo',
      value: metrics.needsLeadershipCount,
      subtitle: 'Cần ý kiến chỉ đạo của lãnh đạo Viện',
      icon: UserCheck,
      accent: 'border-l-orange-500',
      iconBg: 'bg-orange-50 text-orange-700',
      valueColor: metrics.needsLeadershipCount > 0 ? 'text-orange-700' : 'text-slate-900',
    },
  ];

  return (
    <section aria-label="Chỉ số tổng quan">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          const isActive = activeQuickFilter === card.key && card.key !== 'all';
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => onQuickFilter?.(card.key)}
              title="Nhấn để lọc nhanh danh sách bên dưới"
              className={`group rounded-xl border border-l-4 ${card.accent} p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                isActive
                  ? 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/30'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 group-hover:text-brand-700">
                  {card.title}
                </p>
                <div className={`rounded-lg p-1.5 ${card.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className={`mt-2 text-3xl font-bold tabular-nums ${card.valueColor}`}>
                {card.value}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{card.subtitle}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
