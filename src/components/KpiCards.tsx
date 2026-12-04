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

interface KpiCardsProps {
  metrics: KpiMetrics;
}

export const KpiCards: React.FC<KpiCardsProps> = ({ metrics }) => {
  const cards = [
    {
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
      title: 'Đang thực hiện',
      value: metrics.inProgressCount,
      subtitle: 'Công việc đang triển khai xử lý',
      icon: Loader2,
      accent: 'border-l-blue-600',
      iconBg: 'bg-blue-50 text-blue-700',
      valueColor: 'text-blue-700',
    },
    {
      title: 'Đã hoàn thành',
      value: metrics.completedCount,
      subtitle: `Tỷ lệ: ${metrics.completionRate}% (${metrics.filterPeriodLabel})`,
      icon: CheckCircle2,
      accent: 'border-l-emerald-600',
      iconBg: 'bg-emerald-50 text-emerald-700',
      valueColor: 'text-emerald-700',
    },
    {
      title: 'Quá hạn',
      value: metrics.overdueCount,
      subtitle: 'Hạn hoàn thành trước hôm nay',
      icon: AlertCircle,
      accent: 'border-l-red-600',
      iconBg: 'bg-red-50 text-red-700',
      valueColor: metrics.overdueCount > 0 ? 'text-red-600' : 'text-slate-900',
    },
    {
      title: 'Sắp đến hạn (7 ngày)',
      value: metrics.dueSoonCount,
      subtitle: 'Từ hôm nay đến hết 7 ngày tới',
      icon: Clock,
      accent: 'border-l-amber-500',
      iconBg: 'bg-amber-50 text-amber-700',
      valueColor: metrics.dueSoonCount > 0 ? 'text-amber-700' : 'text-slate-900',
    },
    {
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className={`rounded-xl border border-slate-200 border-l-4 ${card.accent} bg-white p-4 shadow-sm transition hover:shadow-md`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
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
            </div>
          );
        })}
      </div>
    </section>
  );
};
