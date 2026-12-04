import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Loader2,
  Mail,
  Sparkles,
  X,
} from 'lucide-react';
import { generateAiReminder, RemindTone } from '../services/aiClient';
import { PersonSummary } from '../types/task';

interface ReminderDraftModalProps {
  person: PersonSummary | null;
  email?: string;
  onClose: () => void;
}

const TONE_OPTIONS: Array<{ key: RemindTone; label: string }> = [
  { key: 'gentle', label: 'Nhắc nhẹ' },
  { key: 'urgent', label: 'Đôn đốc khẩn' },
  { key: 'leadership', label: 'Ý kiến lãnh đạo' },
];

export const ReminderDraftModal: React.FC<ReminderDraftModalProps> = ({
  person,
  email,
  onClose,
}) => {
  const [tone, setTone] = useState<RemindTone>('gentle');
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [usageInfo, setUsageInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!person) return;
    const defaultTone: RemindTone = person.overdueCount > 0 ? 'urgent' : 'gentle';
    setTone(defaultTone);
    setDraft('');
    setErrorMsg(null);
    setCopied(false);

    let cancelled = false;
    setIsLoading(true);
    void generateAiReminder(person, defaultTone)
      .then((res) => {
        if (cancelled) return;
        setDraft(res.answer);
        setUsageInfo(
          res.usage?.total_tokens
            ? `${res.model} · ${res.usage.total_tokens} tokens`
            : res.model
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMsg(err instanceof Error ? err.message : 'Không thể soạn tin nhắn AI.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [person]);

  if (!person) return null;

  const handleRegenerate = async (nextTone: RemindTone) => {
    setTone(nextTone);
    setIsLoading(true);
    setErrorMsg(null);
    setCopied(false);
    try {
      const res = await generateAiReminder(person, nextTone);
      setDraft(res.answer);
      setUsageInfo(
        res.usage?.total_tokens
          ? `${res.model} · ${res.usage.total_tokens} tokens`
          : res.model
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể soạn tin nhắn AI.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!draft.trim()) return;
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const subject = `[Tổ Thư ký] Đôn đốc tiến độ công việc - ${person.name}`;
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    email || ''
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Soạn tin đôn đốc cho ${person.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-brand-900 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-amber-300" />
            <div>
              <h2 className="text-sm font-bold sm:text-base">
                AI soạn tin đôn đốc: {person.name}
              </h2>
              <p className="text-xs text-blue-100/80">
                {person.inProgressCount + person.pendingCount} việc chưa xong ·{' '}
                {person.mistakeTaskCount} việc cần chú ý
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-blue-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Tone selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-600">Sắc thái:</span>
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleRegenerate(opt.key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    tone === opt.key
                      ? 'bg-brand-700 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {usageInfo && (
              <span className="text-[11px] text-slate-400 tabular-nums">{usageInfo}</span>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-10 text-xs font-medium text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-brand-700" />
              Đang soạn tin nhắn theo công việc của {person.name}...
            </div>
          ) : (
            <textarea
              rows={7}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Nội dung tin nhắn đôn đốc sẽ hiển thị tại đây (bạn có thể chỉnh sửa trực tiếp)..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm leading-relaxed text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={!draft.trim() || isLoading}
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Đã copy (dán vào Zalo)
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy gửi Zalo
                </>
              )}
            </button>

            <a
              href={draft.trim() ? gmailHref : undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!draft.trim()}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 ${
                !draft.trim() ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <Mail className="h-3.5 w-3.5 text-red-600" />
              {email ? `Mở Gmail (${email})` : 'Mở Gmail'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
