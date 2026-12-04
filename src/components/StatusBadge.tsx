import React from 'react';
import { DeadlineStatus, TaskItem } from '../types/task';

export const StatusBadge: React.FC<{ task: Pick<TaskItem, 'trangThai' | 'isOverdue' | 'isDueSoon' | 'hasIssue' | 'isCompleted' | 'isCancelled'> }> = ({
  task,
}) => {
  const s = task.trangThai.toLowerCase();

  let classes = 'bg-slate-100 text-slate-700 border-slate-200';
  if (task.isCancelled) {
    classes = 'bg-slate-100 text-slate-500 border-slate-200 line-through';
  } else if (task.isCompleted) {
    classes = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (task.isOverdue || task.hasIssue) {
    classes = 'bg-red-50 text-red-700 border-red-200';
  } else if (task.isDueSoon) {
    classes = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (s.includes('đang thực hiện') || s.includes('đang xử lý')) {
    classes = 'bg-blue-50 text-blue-700 border-blue-200';
  } else if (s.includes('chỉ đạo') || s.includes('tạm dừng')) {
    classes = 'bg-orange-50 text-orange-700 border-orange-200';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${classes}`}
    >
      {task.trangThai}
    </span>
  );
};

export const DeadlineBadge: React.FC<{ status: DeadlineStatus; label: string }> = ({
  status,
  label,
}) => {
  const map: Record<DeadlineStatus, string> = {
    overdue: 'bg-red-100 text-red-800 border-red-200',
    due_soon: 'bg-amber-100 text-amber-800 border-amber-200',
    on_track: 'bg-blue-50 text-blue-700 border-blue-200',
    completed_on_time: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    completed_late: 'bg-rose-100 text-rose-800 border-rose-200',
    missing_data: 'bg-slate-100 text-slate-600 border-slate-200',
    cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${map[status]}`}
    >
      {label}
    </span>
  );
};

export const PriorityBadge: React.FC<{ priority: string }> = ({ priority }) => {
  const s = priority.toLowerCase();
  let classes = 'bg-slate-100 text-slate-700';
  if (s.includes('khẩn')) {
    classes = 'bg-red-600 text-white';
  } else if (s === 'cao') {
    classes = 'bg-orange-100 text-orange-800';
  } else if (s.includes('trung bình')) {
    classes = 'bg-blue-50 text-blue-700';
  }

  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${classes}`}>
      {priority}
    </span>
  );
};

export const ProgressBar: React.FC<{ percent: number; isOverdue?: boolean; isCompleted?: boolean }> = ({
  percent,
  isOverdue,
  isCompleted,
}) => {
  const barColor = isCompleted
    ? 'bg-emerald-500'
    : isOverdue
      ? 'bg-red-500'
      : percent >= 70
        ? 'bg-blue-600'
        : 'bg-sky-500';

  return (
    <div className="flex items-center gap-2 min-w-[100px]">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
        />
      </div>
      <span className="w-9 text-right text-xs font-semibold tabular-nums text-slate-700">
        {percent}%
      </span>
    </div>
  );
};
