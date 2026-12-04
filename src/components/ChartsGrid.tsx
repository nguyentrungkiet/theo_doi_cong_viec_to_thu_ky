import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartBucket, MonthlyTrendBucket } from '../types/task';

interface ChartsGridProps {
  byStatus: ChartBucket[];
  byPriority: ChartBucket[];
  byType: ChartBucket[];
  byOwner: ChartBucket[];
  onTimeVsLate: ChartBucket[];
  monthlyTrend: MonthlyTrendBucket[];
  onSelectStatus?: (status: string) => void;
  onSelectOwner?: (owner: string) => void;
}

const DEFAULT_PALETTE = [
  '#1e40af',
  '#2563eb',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ea580c',
  '#8b5cf6',
  '#64748b',
];

const ChartCard: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => (
  <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className="mb-3">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
    </div>
    <div className="h-64 w-full">{children}</div>
  </div>
);

const EmptyChart: React.FC = () => (
  <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400">
    Chưa có dữ liệu trong kỳ lọc hiện tại
  </div>
);

export const ChartsGrid: React.FC<ChartsGridProps> = ({
  byStatus,
  byPriority,
  byType,
  byOwner,
  onTimeVsLate,
  monthlyTrend,
  onSelectStatus,
  onSelectOwner,
}) => {
  const hasOnTimeData = onTimeVsLate.some((d) => d.value > 0);

  return (
    <section aria-label="Biểu đồ phân tích công việc">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900">Phân tích tổng hợp</h2>
        <span className="text-xs text-slate-500">Số liệu tự động cập nhật theo bộ lọc</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {/* 1. Số lượng công việc theo trạng thái */}
        <ChartCard
          title="Công việc theo trạng thái"
          subtitle="Nhấn vào cột để lọc danh sách bên dưới"
        >
          {byStatus.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byStatus}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={126}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip formatter={(val: number) => [`${val} việc`, 'Số lượng']} />
                <Bar
                  dataKey="value"
                  radius={[0, 6, 6, 0]}
                  cursor={onSelectStatus ? 'pointer' : undefined}
                  onClick={(data) => {
                    if (data?.name && onSelectStatus) {
                      onSelectStatus(String(data.name));
                    }
                  }}
                >
                  {byStatus.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 2. Công việc theo mức ưu tiên */}
        <ChartCard title="Công việc theo mức ưu tiên" subtitle="Không tính công việc đã hủy">
          {byPriority.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byPriority}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={84}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip formatter={(val: number) => [`${val} việc`, 'Số lượng']} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {byPriority.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 3. Công việc theo loại công việc */}
        <ChartCard title="Công việc theo loại việc" subtitle="Không tính công việc đã hủy">
          {byType.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byType}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={118}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip formatter={(val: number) => [`${val} việc`, 'Số lượng']} />
                <Bar dataKey="value" fill="#1d4ed8" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 4. Khối lượng công việc theo người chủ trì */}
        <ChartCard
          title="Khối lượng theo người chủ trì"
          subtitle="Nhấn vào cột để lọc theo nhân sự"
        >
          {byOwner.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byOwner} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip formatter={(val: number) => [`${val} việc`, 'Đang phụ trách']} />
                <Bar
                  dataKey="value"
                  fill="#0284c7"
                  radius={[6, 6, 0, 0]}
                  cursor={onSelectOwner ? 'pointer' : undefined}
                  onClick={(data) => {
                    if (data?.name && onSelectOwner) {
                      onSelectOwner(String(data.name));
                    }
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 5. Tỷ lệ hoàn thành đúng hạn và trễ hạn */}
        <ChartCard
          title="Tỷ lệ hoàn thành đúng hạn & trễ hạn"
          subtitle="Dựa trên các việc đã hoàn thành có đủ ngày"
        >
          {!hasOnTimeData ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={onTimeVsLate}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {onTimeVsLate.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => [`${val} việc`, 'Số lượng']} />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 6. Xu hướng tiếp nhận/hoàn thành theo tháng */}
        <ChartCard
          title="Xu hướng tiếp nhận & hoàn thành theo tháng"
          subtitle="Theo ngày tiếp nhận và ngày hoàn thành"
        >
          {monthlyTrend.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 8, right: 16, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Legend verticalAlign="bottom" height={28} wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="tiepNhan"
                  name="Tiếp nhận"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="hoanThanh"
                  name="Hoàn thành"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </section>
  );
};
