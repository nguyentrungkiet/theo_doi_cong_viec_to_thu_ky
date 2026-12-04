import React from 'react';
import {
  AlertTriangle,
  Building2,
  Clock,
  ExternalLink,
  FlaskConical,
  Printer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { formatDateTimeVi } from '../utils/dateUtils';
import { getSpreadsheetUrl } from '../config/env';

interface HeaderProps {
  source: 'google_sheets' | 'demo';
  hasMockData: boolean;
  syncedAt: string;
  isLoading: boolean;
  autoRefreshEnabled: boolean;
  autoRefreshSeconds: number;
  onToggleAutoRefresh: () => void;
  onRefresh: () => void;
  onSwitchToDemo?: () => void;
  onOpenAiAssistant?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  source,
  hasMockData,
  syncedAt,
  isLoading,
  autoRefreshEnabled,
  autoRefreshSeconds,
  onToggleAutoRefresh,
  onRefresh,
  onSwitchToDemo,
  onOpenAiAssistant,
}) => {
  const showTestBadge = source === 'demo' || hasMockData;

  return (
    <header className="bg-brand-900 text-white shadow-md">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <Building2 className="h-6 w-6 text-amber-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  Viện Công nghệ số
                </span>
                {showTestBadge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-300/40">
                    <FlaskConical className="h-3.5 w-3.5" />
                    Dữ liệu thử nghiệm
                  </span>
                )}
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    source === 'google_sheets'
                      ? 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-300/30'
                      : 'bg-slate-400/20 text-slate-200 ring-1 ring-white/20'
                  }`}
                >
                  {source === 'google_sheets' ? 'Nguồn: Google Sheets' : 'Chế độ Demo'}
                </span>
              </div>
              <h1 className="mt-1 text-lg font-bold tracking-tight sm:text-xl">
                Hệ thống Theo dõi Công việc Tổ Thư ký
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-blue-100/80">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  Đồng bộ gần nhất: <strong className="font-medium text-white">{formatDateTimeVi(syncedAt)}</strong>
                </span>
                {autoRefreshSeconds > 0 && (
                  <button
                    type="button"
                    onClick={onToggleAutoRefresh}
                    className="inline-flex min-h-[32px] items-center rounded-md bg-white/10 px-2.5 py-1 text-xs underline decoration-blue-300/50 underline-offset-2 hover:bg-white/20 hover:text-white"
                  >
                    Tự làm mới ({Math.round(autoRefreshSeconds / 60)} phút):{' '}
                    {autoRefreshEnabled ? 'Đang bật' : 'Đang tắt'}
                  </button>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 print:hidden">
            {onOpenAiAssistant && (
              <button
                type="button"
                onClick={onOpenAiAssistant}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold text-amber-200 ring-1 ring-amber-300/40 transition hover:bg-white/25 hover:text-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Trợ lý AI
              </button>
            )}

            {source === 'google_sheets' && onSwitchToDemo && (
              <button
                type="button"
                onClick={onSwitchToDemo}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                Xem chế độ Demo
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20"
            >
              <Printer className="h-3.5 w-3.5" />
              In báo cáo
            </button>

            <a
              href={getSpreadsheetUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Mở Google Sheets
            </a>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Đang đồng bộ...' : 'Làm mới dữ liệu'}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
