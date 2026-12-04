import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  CalendarRange,
  FlaskConical,
  Info,
  Kanban,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  Table2,
  Users,
} from 'lucide-react';
import { AiAssistantModal } from './components/AiAssistantModal';
import { AttentionTable } from './components/AttentionTable';
import { CommandOverview } from './components/CommandOverview';
import { DeadlineKanban } from './components/DeadlineKanban';
import { Header } from './components/Header';
import { KpiQuickFilterKey } from './components/KpiCards';
import { ReminderDraftModal } from './components/ReminderDraftModal';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { TasksTable } from './components/TasksTable';
import { TeamPulseGrid } from './components/TeamPulseGrid';
import { appConfig } from './config/env';
import { createDemoDataset } from './data/demoData';
import { fetchGoogleSheetsData } from './services/sheetsClient';
import { DashboardDataset, FilterState, PersonSummary, TaskItem } from './types/task';
import { getPresetDateRange, PeriodPreset } from './utils/dateUtils';
import { DEFAULT_FILTERS, filterAndSortTasks } from './utils/filters';
import {
  buildChartData,
  buildPersonStats,
  buildSmartBriefing,
  computeKpiMetrics,
  getAttentionTasks,
} from './utils/metrics';

type CommandTab = 'overview' | 'team' | 'kanban' | 'table';

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b, 'vi'));
}

export function App() {
  const [dataset, setDataset] = useState<DashboardDataset | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState<boolean>(
    appConfig.autoRefreshSeconds > 0
  );

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [activeQuickFilter, setActiveQuickFilter] = useState<KpiQuickFilterKey | null>(null);
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('all');
  const [activeTab, setActiveTab] = useState<CommandTab>('overview');
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [selectedTask, setSelectedTask] = useState<TaskItem | null>(null);
  const [isAiOpen, setIsAiOpen] = useState<boolean>(false);
  const [reminderPerson, setReminderPerson] = useState<PersonSummary | null>(null);

  const loadData = useCallback(async (forceDemo = false) => {
    setIsLoading(true);
    setErrorMsg(null);

    if (forceDemo || !appConfig.sheetsApiUrl) {
      setDataset(createDemoDataset());
      setIsLoading(false);
      return;
    }

    try {
      const liveData = await fetchGoogleSheetsData(appConfig.sheetsApiUrl);
      setDataset(liveData);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi không xác định khi tải dữ liệu Google Sheets.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  // Tự động làm mới định kỳ khi đang kết nối Google Sheets thật
  useEffect(() => {
    if (
      !autoRefreshEnabled ||
      appConfig.autoRefreshSeconds <= 0 ||
      !appConfig.sheetsApiUrl ||
      dataset?.source !== 'google_sheets'
    ) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void loadData(false);
    }, appConfig.autoRefreshSeconds * 1000);

    return () => window.clearInterval(intervalId);
  }, [autoRefreshEnabled, dataset?.source, loadData]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 360);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleFilterChange = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
      setActiveQuickFilter(null);
      if (key === 'dateFrom' || key === 'dateTo') {
        setPeriodPreset('all');
      }
      setPage(1);
    },
    []
  );

  const handlePeriodPreset = useCallback((preset: PeriodPreset) => {
    const { dateFrom, dateTo } = getPresetDateRange(preset);
    setPeriodPreset(preset);
    setFilters((prev) => ({ ...prev, dateFrom, dateTo }));
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setActiveQuickFilter(null);
    setPeriodPreset('all');
    setPage(1);
  }, []);

  const handleKpiQuickFilter = useCallback((key: KpiQuickFilterKey) => {
    setActiveQuickFilter(key === 'all' ? null : key);
    setFilters((prev) => {
      const base: FilterState = {
        ...DEFAULT_FILTERS,
        dateFrom: prev.dateFrom,
        dateTo: prev.dateTo,
        dateField: prev.dateField,
      };
      switch (key) {
        case 'in_progress':
          return { ...base, trangThai: 'Đang thực hiện' };
        case 'completed':
          return { ...base, trangThai: 'Hoàn thành' };
        case 'overdue':
          return { ...base, tinhTrangHan: 'overdue' };
        case 'due_soon':
          return { ...base, tinhTrangHan: 'due_soon' };
        case 'needs_attention':
          return { ...base, onlyNeedsAttention: true };
        case 'all':
        default:
          return base;
      }
    });
    setPage(1);
    setActiveTab('table');
  }, []);

  const handleChartStatusSelect = useCallback((status: string) => {
    setActiveQuickFilter(null);
    setFilters((prev) => ({ ...DEFAULT_FILTERS, dateFrom: prev.dateFrom, dateTo: prev.dateTo, dateField: prev.dateField, trangThai: status }));
    setPage(1);
    setActiveTab('table');
  }, []);

  const handleChartOwnerSelect = useCallback((owner: string) => {
    setActiveQuickFilter(null);
    setFilters((prev) => ({ ...DEFAULT_FILTERS, dateFrom: prev.dateFrom, dateTo: prev.dateTo, dateField: prev.dateField, nguoiChuTri: owner }));
    setPage(1);
    setActiveTab('table');
  }, []);

  // Lọc theo khoảng thời gian để tính KPI & biểu đồ theo đúng kỳ lọc đang áp dụng
  const periodFilteredTasks = useMemo(() => {
    if (!dataset) return [];
    if (!filters.dateFrom && !filters.dateTo) return dataset.tasks;
    return dataset.tasks.filter((task) => {
      const target =
        filters.dateField === 'ngayTiepNhan' ? task.ngayTiepNhan : task.hanHoanThanh;
      if (!target) return false;
      if (filters.dateFrom && target < filters.dateFrom) return false;
      if (filters.dateTo && target > filters.dateTo) return false;
      return true;
    });
  }, [dataset, filters.dateField, filters.dateFrom, filters.dateTo]);

  const kpiMetrics = useMemo(
    () => computeKpiMetrics(periodFilteredTasks, filters),
    [periodFilteredTasks, filters]
  );

  const chartData = useMemo(() => buildChartData(periodFilteredTasks), [periodFilteredTasks]);

  const attentionTasks = useMemo(
    () => getAttentionTasks(periodFilteredTasks),
    [periodFilteredTasks]
  );

  const personStats = useMemo(
    () => buildPersonStats(periodFilteredTasks, dataset?.staff ?? []),
    [periodFilteredTasks, dataset?.staff]
  );

  const smartBriefing = useMemo(
    () => buildSmartBriefing(periodFilteredTasks, personStats),
    [periodFilteredTasks, personStats]
  );

  const filteredTableTasks = useMemo(
    () => (dataset ? filterAndSortTasks(dataset.tasks, filters) : []),
    [dataset, filters]
  );

  const filterOptions = useMemo(() => {
    if (!dataset) {
      return { trangThai: [], nguoiChuTri: [], loaiCongViec: [], mucUuTien: [] };
    }
    return {
      trangThai: uniqueSorted([
        ...dataset.categories.trangThai,
        ...dataset.tasks.map((t) => t.trangThai),
      ]),
      nguoiChuTri: uniqueSorted([
        ...dataset.staff.map((s) => s.HoTen),
        ...dataset.tasks.map((t) => t.nguoiChuTri),
      ]),
      loaiCongViec: uniqueSorted([
        ...dataset.categories.loaiCongViec,
        ...dataset.tasks.map((t) => t.loaiCongViec),
      ]),
      mucUuTien: uniqueSorted([
        ...dataset.categories.mucUuTien,
        ...dataset.tasks.map((t) => t.mucUuTien),
      ]),
    };
  }, [dataset]);

  if (isLoading && !dataset) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <Loader2 className="h-10 w-10 animate-spin text-brand-700" />
        <p className="mt-3 text-sm font-semibold text-slate-700">
          Đang tải dữ liệu công việc Tổ Thư ký...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <Header
        source={dataset?.source ?? 'demo'}
        hasMockData={dataset?.hasMockData ?? true}
        syncedAt={dataset?.syncedAt ?? new Date().toISOString()}
        isLoading={isLoading}
        autoRefreshEnabled={autoRefreshEnabled}
        autoRefreshSeconds={appConfig.autoRefreshSeconds}
        onToggleAutoRefresh={() => setAutoRefreshEnabled((v) => !v)}
        onRefresh={() => void loadData(false)}
        onSwitchToDemo={() => void loadData(true)}
        onOpenAiAssistant={() => setIsAiOpen(true)}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {/* Thông báo lỗi kết nối Google Sheets (không tự giả kết quả kết nối) */}
        {errorMsg && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold">Không thể tải dữ liệu từ Google Sheets</p>
                <p className="mt-0.5 text-xs text-red-700">{errorMsg}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void loadData(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Thử lại
              </button>
              {appConfig.enableDemoFallback && dataset?.source !== 'demo' && (
                <button
                  type="button"
                  onClick={() => void loadData(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  Mở chế độ Demo
                </button>
              )}
            </div>
          </div>
        )}

        {/* Nhãn Dữ liệu thử nghiệm / Chế độ Demo */}
        {dataset && (dataset.source === 'demo' || dataset.hasMockData) && (
          <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 sm:items-center">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 sm:mt-0" />
              <span>
                <strong>Dữ liệu thử nghiệm:</strong>{' '}
                {dataset.source === 'demo'
                  ? 'Website đang chạy ở Chế độ Demo với dữ liệu mẫu [GIẢ LẬP] (chưa cấu hình VITE_SHEETS_API_URL).'
                  : 'Bảng tính Google Sheets hiện đang chứa các bản ghi có nhãn [GIẢ LẬP], không phải dữ liệu vận hành chính thức.'}
              </span>
            </div>
            {appConfig.sheetsApiUrl && dataset.source === 'demo' && (
              <button
                type="button"
                onClick={() => void loadData(false)}
                className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-200/80 px-2.5 py-1 font-semibold text-amber-950 hover:bg-amber-300"
              >
                <Info className="h-3.5 w-3.5" />
                Kết nối dữ liệu thật
              </button>
            )}
          </div>
        )}

        {dataset && dataset.tasks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <p className="text-base font-semibold text-slate-700">
              Bảng tính chưa có dữ liệu công việc nào
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Hãy kiểm tra sheet CONG_VIEC hoặc DATA_DASHBOARD trong Google Sheets rồi nhấn “Làm mới dữ liệu”.
            </p>
          </div>
        ) : dataset ? (
          <>
            {/* Thanh điều hướng Trung tâm điều hành & chọn kỳ báo cáo */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm lg:flex-row lg:items-center lg:justify-between print:hidden">
              <nav aria-label="Góc nhìn điều hành" className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      key: 'overview',
                      label: 'Trung tâm điều hành',
                      icon: LayoutDashboard,
                      badge: smartBriefing.overdueCount > 0 ? smartBriefing.overdueCount : null,
                      badgeClass: 'bg-red-100 text-red-700',
                    },
                    {
                      key: 'team',
                      label: 'Điều phối nhân sự',
                      icon: Users,
                      badge:
                        smartBriefing.mistakePeopleCount > 0
                          ? smartBriefing.mistakePeopleCount
                          : null,
                      badgeClass: 'bg-rose-100 text-rose-700',
                    },
                    {
                      key: 'kanban',
                      label: 'Bảng tiến độ',
                      icon: Kanban,
                      badge: null,
                      badgeClass: '',
                    },
                    {
                      key: 'table',
                      label: 'Tra cứu & Xuất dữ liệu',
                      icon: Table2,
                      badge: filteredTableTasks.length,
                      badgeClass: 'bg-slate-100 text-slate-700',
                    },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`inline-flex min-h-[36px] items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        isActive
                          ? 'bg-brand-700 text-white shadow-sm'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                      {tab.badge !== null && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                            isActive ? 'bg-white/20 text-white' : tab.badgeClass
                          }`}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 lg:border-t-0 lg:pt-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <CalendarRange className="h-4 w-4 text-brand-700" />
                  <span>Kỳ:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { key: 'all', label: 'Toàn bộ' },
                      { key: 'week', label: 'Tuần này' },
                      { key: 'month', label: 'Tháng này' },
                      { key: 'quarter', label: 'Quý này' },
                    ] as const
                  ).map((item) => {
                    const isActive =
                      periodPreset === item.key && !filters.dateFrom && !filters.dateTo
                        ? item.key === 'all'
                        : periodPreset === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handlePeriodPreset(item.key)}
                        className={`min-h-[30px] rounded-md px-2.5 py-1 text-xs font-medium transition ${
                          isActive
                            ? 'bg-brand-100 font-semibold text-brand-800'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {activeTab === 'overview' && (
              <CommandOverview
                metrics={kpiMetrics}
                briefing={smartBriefing}
                personStats={personStats}
                attentionTasks={attentionTasks}
                chartData={chartData}
                activeQuickFilter={activeQuickFilter}
                onQuickFilter={handleKpiQuickFilter}
                onSelectTask={setSelectedTask}
                onSelectStatus={handleChartStatusSelect}
                onSelectOwner={handleChartOwnerSelect}
                onGoToTeam={() => setActiveTab('team')}
                onGoToKanban={() => setActiveTab('kanban')}
                onOpenAiAssistant={() => setIsAiOpen(true)}
              />
            )}

            {activeTab === 'team' && (
              <TeamPulseGrid
                personStats={personStats}
                onSelectTask={setSelectedTask}
                onFilterByOwner={handleChartOwnerSelect}
                onOpenReminder={setReminderPerson}
              />
            )}

            {activeTab === 'kanban' && (
              <DeadlineKanban tasks={periodFilteredTasks} onSelectTask={setSelectedTask} />
            )}

            {activeTab === 'table' && (
              <div className="space-y-6">
                <AttentionTable tasks={attentionTasks} onSelectTask={setSelectedTask} />
                <TasksTable
                  tasks={filteredTableTasks}
                  filters={filters}
                  onFilterChange={handleFilterChange}
                  onResetFilters={handleResetFilters}
                  page={page}
                  pageSize={pageSize}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                  }}
                  options={filterOptions}
                  onSelectTask={setSelectedTask}
                />
              </div>
            )}
          </>
        ) : null}
      </main>

      <TaskDetailDrawer
        task={selectedTask}
        updates={dataset?.updates ?? []}
        onClose={() => setSelectedTask(null)}
      />

      <AiAssistantModal
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        tasks={periodFilteredTasks}
        personStats={personStats}
        briefing={smartBriefing}
      />

      <ReminderDraftModal
        person={reminderPerson}
        email={
          reminderPerson
            ? dataset?.staff.find((s) => s.HoTen === reminderPerson.name)?.Email
            : undefined
        }
        onClose={() => setReminderPerson(null)}
      />

      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Về đầu trang"
          className="fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-brand-800 text-white shadow-lg transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 print:hidden"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

export default App;
