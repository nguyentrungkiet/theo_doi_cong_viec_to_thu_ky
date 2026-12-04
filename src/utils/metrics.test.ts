import { describe, expect, it } from 'vitest';
import { diffDaysIso, formatDateVi, getPresetDateRange, parseDateToIso } from './dateUtils';
import { DEFAULT_FILTERS, filterAndSortTasks } from './filters';
import { buildPersonStats, buildSmartBriefing, computeKpiMetrics, normalizeCongViecRow } from './metrics';
import { RawCongViecRow } from '../types/task';

function makeRawTask(overrides: Partial<RawCongViecRow> = {}): RawCongViecRow {
  return {
    MaCV: 'CV-TEST',
    TenCongViec: 'Nhiệm vụ kiểm thử',
    LoaiCongViec: 'Báo cáo định kỳ',
    NguonGiaoViec: 'Viện trưởng',
    NguoiGiaoViec: 'Viện trưởng',
    CanCu_Link: '',
    NgayTiepNhan: '2026-11-01',
    DonViPhuTrach: 'Tổ Thư ký',
    NguoiChuTri: 'Hương',
    NguoiPhoiHop: '',
    NgayBatDau: '2026-11-02',
    HanHoanThanh: '2026-12-10',
    NgayHoanThanh: '',
    TrangThai: 'Đang thực hiện',
    MucUuTien: 'Cao',
    'TienDo_%': 50,
    VuongMac: '',
    BuocTiepTheo: '',
    CanLanhDaoChiDao: 'Không',
    NgayCapNhatGanNhat: '2026-12-01',
    LinkHoSo: '',
    GhiChu: '',
    ...overrides,
  };
}

describe('dateUtils', () => {
  it('parses dd/MM/yyyy and YYYY-MM-DD and formats dd/MM/yyyy', () => {
    expect(parseDateToIso('04/12/2026')).toBe('2026-12-04');
    expect(parseDateToIso('2026-12-04T09:30:00Z')).toBe('2026-12-04');
    expect(parseDateToIso('')).toBeNull();
    expect(formatDateVi('2026-12-04')).toBe('04/12/2026');
    expect(formatDateVi(null)).toBe('Thiếu dữ liệu');

    const refDate = new Date(2026, 11, 4); // 2026-12-04 (Friday)
    expect(getPresetDateRange('week', refDate)).toEqual({
      dateFrom: '2026-11-30',
      dateTo: '2026-12-06',
    });
    expect(getPresetDateRange('month', refDate)).toEqual({
      dateFrom: '2026-12-01',
      dateTo: '2026-12-31',
    });
    expect(getPresetDateRange('quarter', refDate)).toEqual({
      dateFrom: '2026-10-01',
      dateTo: '2026-12-31',
    });
  });
});

describe('metrics calculation rules', () => {
  const today = '2026-12-04';

  it('classifies overdue, due soon (within 7 days), on-time and late completion accurately', () => {
    const overdue = normalizeCongViecRow(
      makeRawTask({ MaCV: 'CV-1', HanHoanThanh: '2026-12-03', TrangThai: 'Đang thực hiện' }),
      today
    );
    expect(overdue.isOverdue).toBe(true);
    expect(overdue.deadlineStatus).toBe('overdue');

    const dueToday = normalizeCongViecRow(
      makeRawTask({ MaCV: 'CV-2', HanHoanThanh: '2026-12-04', TrangThai: 'Chờ xử lý' }),
      today
    );
    expect(dueToday.isDueSoon).toBe(true);
    expect(dueToday.isOverdue).toBe(false);

    const dueDay7 = normalizeCongViecRow(
      makeRawTask({ MaCV: 'CV-3', HanHoanThanh: '2026-12-11', TrangThai: 'Đang thực hiện' }),
      today
    );
    expect(dueDay7.isDueSoon).toBe(true);

    const onTime = normalizeCongViecRow(
      makeRawTask({
        MaCV: 'CV-4',
        HanHoanThanh: '2026-12-01',
        NgayHoanThanh: '2026-12-01',
        TrangThai: 'Hoàn thành',
      }),
      today
    );
    expect(onTime.deadlineStatus).toBe('completed_on_time');

    const late = normalizeCongViecRow(
      makeRawTask({
        MaCV: 'CV-5',
        HanHoanThanh: '2026-12-01',
        NgayHoanThanh: '2026-12-02',
        TrangThai: 'Hoàn thành',
      }),
      today
    );
    expect(late.deadlineStatus).toBe('completed_late');
  });

  it('marks missing date as missing_data without guessing', () => {
    const missingDue = normalizeCongViecRow(
      makeRawTask({ MaCV: 'CV-6', HanHoanThanh: '', TrangThai: 'Đang thực hiện' }),
      today
    );
    expect(missingDue.deadlineStatus).toBe('missing_data');
    expect(missingDue.deadlineStatusLabel).toBe('Thiếu dữ liệu');

    const completedMissingDate = normalizeCongViecRow(
      makeRawTask({
        MaCV: 'CV-7',
        HanHoanThanh: '2026-12-01',
        NgayHoanThanh: '',
        TrangThai: 'Hoàn thành',
      }),
      today
    );
    expect(completedMissingDate.deadlineStatus).toBe('missing_data');
    expect(completedMissingDate.deadlineStatusLabel).toBe('Thiếu dữ liệu');
  });

  it('excludes cancelled tasks from totalActiveTasks and completionRate', () => {
    const tasks = [
      normalizeCongViecRow(
        makeRawTask({
          MaCV: 'CV-A',
          TrangThai: 'Hoàn thành',
          HanHoanThanh: '2026-12-01',
          NgayHoanThanh: '2026-12-01',
        }),
        today
      ),
      normalizeCongViecRow(
        makeRawTask({ MaCV: 'CV-B', TrangThai: 'Đang thực hiện', HanHoanThanh: '2026-12-20' }),
        today
      ),
      normalizeCongViecRow(
        makeRawTask({ MaCV: 'CV-C', TrangThai: 'Hủy', HanHoanThanh: '2026-11-15' }),
        today
      ),
    ];

    const kpi = computeKpiMetrics(tasks);
    expect(kpi.totalActiveTasks).toBe(2);
    expect(kpi.cancelledCount).toBe(1);
    expect(kpi.completedCount).toBe(1);
    expect(kpi.completionRate).toBe(50);
  });

  it('filters by search query and sorts by deadline', () => {
    const tasks = [
      normalizeCongViecRow(
        makeRawTask({ MaCV: 'CV-02', TenCongViec: 'Báo cáo tài chính', HanHoanThanh: '2026-12-15' }),
        today
      ),
      normalizeCongViecRow(
        makeRawTask({ MaCV: 'CV-01', TenCongViec: 'Họp giao ban', HanHoanThanh: '2026-12-05' }),
        today
      ),
    ];

    const sorted = filterAndSortTasks(tasks, DEFAULT_FILTERS);
    expect(sorted.map((t) => t.maCV)).toEqual(['CV-01', 'CV-02']);

    const searched = filterAndSortTasks(tasks, { ...DEFAULT_FILTERS, search: 'tài chính' });
    expect(searched.map((t) => t.maCV)).toEqual(['CV-02']);
  });

  it('computes elapsed days, mistake flags, and per-person statistics accurately', () => {
    expect(diffDaysIso('2026-11-20', '2026-12-04')).toBe(14);
    expect(diffDaysIso('2026-12-04', '2026-12-02')).toBe(-2);
    expect(diffDaysIso(null, '2026-12-04')).toBeNull();

    const tasks = [
      normalizeCongViecRow(
        makeRawTask({
          MaCV: 'CV-101',
          NguoiChuTri: 'Hương',
          NgayBatDau: '2026-11-20',
          HanHoanThanh: '2026-12-02',
          TrangThai: 'Đang thực hiện',
          'TienDo_%': 70,
          VuongMac: 'Thiếu số liệu',
        }),
        today
      ),
      normalizeCongViecRow(
        makeRawTask({
          MaCV: 'CV-102',
          NguoiChuTri: 'Tiến',
          NgayBatDau: '2026-11-24',
          HanHoanThanh: '2026-12-10',
          NgayHoanThanh: '2026-12-03',
          TrangThai: 'Hoàn thành',
          'TienDo_%': 100,
        }),
        today
      ),
      normalizeCongViecRow(
        makeRawTask({
          MaCV: 'CV-103',
          NguoiChuTri: 'Hương',
          NgayBatDau: '2026-11-01',
          HanHoanThanh: '2026-12-01',
          TrangThai: 'Hủy',
        }),
        today
      ),
    ];

    expect(tasks[0].elapsedDays).toBe(14);
    expect(tasks[0].daysUntilDeadline).toBe(-2);
    expect(tasks[0].hasMistake).toBe(true);
    expect(tasks[0].errorReasons).toEqual(['Quá hạn 2 ngày', 'Có vướng mắc']);

    expect(tasks[1].elapsedDays).toBe(9); // 2026-11-24 to 2026-12-03
    expect(tasks[1].hasMistake).toBe(false);

    const personStats = buildPersonStats(tasks, [
      { HoTen: 'Hương', VaiTro: 'Thư ký tổng hợp' },
      { HoTen: 'Tiến', VaiTro: 'Thư ký chuyên môn' },
      { HoTen: 'Tới', VaiTro: 'Thư ký hành chính' },
    ]);

    expect(personStats.map((p) => p.name)).toEqual(['Hương', 'Tiến', 'Tới']);
    expect(personStats[0]).toMatchObject({
      name: 'Hương',
      totalActiveTasks: 1,
      cancelledCount: 1,
      overdueCount: 1,
      hasIssueCount: 1,
      mistakeTaskCount: 1,
      maxElapsedDays: 14,
      avgProgress: 70,
      healthRiskCount: 1,
      healthCompletedCount: 0,
    });
    expect(personStats[1]).toMatchObject({
      name: 'Tiến',
      totalActiveTasks: 1,
      completedCount: 1,
      mistakeTaskCount: 0,
      avgProgress: 100,
      healthCompletedCount: 1,
    });
    expect(personStats[2]).toMatchObject({
      name: 'Tới',
      totalActiveTasks: 0,
      mistakeTaskCount: 0,
    });

    const briefing = buildSmartBriefing(tasks, personStats);
    expect(briefing.overdueCount).toBe(1);
    expect(briefing.mistakePeopleCount).toBe(1);
    expect(briefing.longestOpenTask?.maCV).toBe('CV-101');
    expect(briefing.healthScore).toBe(50);
  });
});
