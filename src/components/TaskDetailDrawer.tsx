import React from 'react';
import { Calendar, ExternalLink, FileText, History, User, X } from 'lucide-react';
import { TaskItem, TaskUpdateLog } from '../types/task';
import { formatDateVi } from '../utils/dateUtils';
import { DeadlineBadge, PriorityBadge, ProgressBar, StatusBadge } from './StatusBadge';

interface TaskDetailDrawerProps {
  task: TaskItem | null;
  updates: TaskUpdateLog[];
  onClose: () => void;
}

export const TaskDetailDrawer: React.FC<TaskDetailDrawerProps> = ({
  task,
  updates,
  onClose,
}) => {
  if (!task) return null;

  const taskUpdates = updates
    .filter((u) => u.maCV === task.maCV)
    .sort((a, b) => (b.ngayCapNhat ?? '').localeCompare(a.ngayCapNhat ?? ''));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-[1px]">
      <div
        className="fixed inset-0"
        aria-hidden="true"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-brand-900 px-6 py-4 text-white">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs font-semibold">
                {task.maCV}
              </span>
              <span className="text-xs text-blue-200">{task.loaiCongViec}</span>
            </div>
            <h3 className="mt-1.5 text-base font-bold leading-snug">{task.tenCongViec}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết"
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6 text-sm">
          {/* Status & Progress */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge task={task} />
                <DeadlineBadge status={task.deadlineStatus} label={task.deadlineStatusLabel} />
                <PriorityBadge priority={task.mucUuTien} />
              </div>
              {task.canLanhDaoChiDao && (
                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                  Cần lãnh đạo chỉ đạo
                </span>
              )}
            </div>
            <div className="mt-3">
              <p className="mb-1 text-xs font-medium text-slate-600">Tiến độ thực hiện</p>
              <ProgressBar
                percent={task.tienDo}
                isOverdue={task.isOverdue}
                isCompleted={task.isCompleted}
              />
            </div>
          </div>

          {/* Metadata grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoItem icon={User} label="Người chủ trì" value={task.nguoiChuTri} />
            <InfoItem
              icon={User}
              label="Người phối hợp"
              value={task.nguoiPhoiHop || 'Không có'}
            />
            <InfoItem
              icon={FileText}
              label="Nguồn / Người giao việc"
              value={`${task.nguonGiaoViec} — ${task.nguoiGiaoViec}`}
            />
            <InfoItem icon={FileText} label="Đơn vị phụ trách" value={task.donViPhuTrach} />
            <InfoItem
              icon={Calendar}
              label="Ngày tiếp nhận"
              value={formatDateVi(task.ngayTiepNhan)}
            />
            <InfoItem
              icon={Calendar}
              label="Ngày bắt đầu"
              value={formatDateVi(task.ngayBatDau)}
            />
            <InfoItem
              icon={Calendar}
              label="Hạn hoàn thành"
              value={formatDateVi(task.hanHoanThanh)}
            />
            <InfoItem
              icon={Calendar}
              label="Ngày hoàn thành"
              value={
                task.isCompleted
                  ? formatDateVi(task.ngayHoanThanh)
                  : task.ngayHoanThanh
                    ? formatDateVi(task.ngayHoanThanh)
                    : 'Chưa hoàn thành'
              }
            />
          </div>

          {/* Issues & Next steps */}
          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Vướng mắc hiện tại
              </p>
              <p className={`mt-1 ${task.hasIssue ? 'text-red-700 font-medium' : 'text-slate-600'}`}>
                {task.vuongMac || 'Không có vướng mắc'}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Bước tiếp theo
              </p>
              <p className="mt-1 text-slate-700">{task.buocTiepTheo || 'Chưa cập nhật'}</p>
            </div>
            {task.ghiChu && (
              <div className="rounded-lg border border-slate-200 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Ghi chú
                </p>
                <p className="mt-1 text-slate-700">{task.ghiChu}</p>
              </div>
            )}
          </div>

          {/* Links */}
          {(task.canCuLink || task.linkHoSo) && (
            <div className="flex flex-wrap gap-3">
              {task.canCuLink && (
                <a
                  href={task.canCuLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Văn bản căn cứ
                </a>
              )}
              {task.linkHoSo && (
                <a
                  href={task.linkHoSo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Hồ sơ công việc
                </a>
              )}
            </div>
          )}

          {/* CAP_NHAT History */}
          <div>
            <div className="mb-3 flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              <h4 className="text-sm font-bold text-slate-900">
                Lịch sử cập nhật tiến độ ({taskUpdates.length})
              </h4>
            </div>
            {taskUpdates.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Chưa có nhật ký cập nhật trong sheet CAP_NHAT cho mã công việc này.
              </p>
            ) : (
              <div className="space-y-3">
                {taskUpdates.map((u, idx) => (
                  <div
                    key={`${u.maCV}-${u.ngayCapNhat ?? idx}`}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {formatDateVi(u.ngayCapNhat)} — {u.nguoiCapNhat || 'Chưa rõ'}
                      </span>
                      <span className="rounded bg-blue-100 px-2 py-0.5 font-semibold text-blue-800">
                        {u.trangThai} ({u.tienDo}%)
                      </span>
                    </div>
                    {u.noiDungDaLam && (
                      <p className="mt-1.5 text-slate-700">
                        <strong>Đã làm:</strong> {u.noiDungDaLam}
                      </p>
                    )}
                    {u.buocTiepTheo && (
                      <p className="mt-1 text-slate-600">
                        <strong>Tiếp theo:</strong> {u.buocTiepTheo}
                      </p>
                    )}
                    {u.vuongMac && (
                      <p className="mt-1 text-red-700">
                        <strong>Vướng mắc:</strong> {u.vuongMac}
                      </p>
                    )}
                    {u.linkMinhChung && (
                      <a
                        href={u.linkMinhChung}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Xem minh chứng
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

const InfoItem: React.FC<{
  icon: React.FC<{ className?: string }>;
  label: string;
  value: string;
}> = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-2.5">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-medium text-slate-900">{value}</p>
    </div>
  </div>
);
