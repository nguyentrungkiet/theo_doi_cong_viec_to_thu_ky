import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { askAiAssistant, generateAiBriefing } from '../services/aiClient';
import { PersonSummary, SmartBriefing, TaskItem } from '../types/task';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  personStats: PersonSummary[];
  briefing: SmartBriefing;
  initialMode?: 'ask' | 'briefing';
}

const QUICK_QUESTIONS = [
  'Ai đang có sai sót, quá hạn hoặc vướng mắc?',
  'Hôm nay lãnh đạo cần chỉ đạo gấp những việc nào?',
  'Thống kê nhanh mỗi người đang làm việc gì, tới đâu, mấy ngày rồi?',
  'Những việc nào có nguy cơ trễ hạn trong 7 ngày tới?',
];

function stripMarkdownForCopy(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .trim();
}

function renderInlineFormatted(text: string): React.ReactNode[] {
  // Tách **in đậm** và mã công việc (CV-001, DEMO-2026-004, ...)
  const parts = text.split(/(\*\*[^*]+\*\*|\b(?:CV|DEMO)-[A-Za-z0-9-]+\b)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const inner = part.slice(2, -2);
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {renderInlineFormatted(inner)}
        </strong>
      );
    }
    if (/^(?:CV|DEMO)-[A-Za-z0-9-]+$/.test(part)) {
      return (
        <span
          key={idx}
          className="inline-block rounded bg-brand-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-brand-700"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedAiResponse: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-700">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1.5" />;
        }

        const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <h4
              key={idx}
              className="mt-3 border-b border-slate-200 pb-1 text-sm font-bold text-brand-900 first:mt-0"
            >
              {renderInlineFormatted(headingMatch[1])}
            </h4>
          );
        }

        const numberedMatch = line.match(/^(\d+)\.\s+(.+)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="mt-2 flex items-start gap-2 pt-1">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-bold text-brand-800">
                {numberedMatch[1]}
              </span>
              <div className="flex-1 font-medium text-slate-900">
                {renderInlineFormatted(numberedMatch[2])}
              </div>
            </div>
          );
        }

        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-3">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
              <div className="flex-1">{renderInlineFormatted(bulletMatch[1])}</div>
            </div>
          );
        }

        return <p key={idx}>{renderInlineFormatted(line)}</p>;
      })}
    </div>
  );
};

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  tasks,
  personStats,
  briefing,
  initialMode = 'ask',
}) => {
  const [mode, setMode] = useState<'ask' | 'briefing'>(initialMode);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [usageInfo, setUsageInfo] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleAsk = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setMode('ask');
    setQuestion(trimmed);
    setIsLoading(true);
    setErrorMsg(null);
    setCopied(false);

    try {
      const res = await askAiAssistant(trimmed, tasks, personStats, briefing);
      setAnswer(res.answer);
      setUsageInfo(
        res.usage?.total_tokens
          ? `${res.model} · ${res.usage.total_tokens} tokens`
          : res.model
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gọi Trợ lý AI.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateBriefing = async () => {
    setMode('briefing');
    setIsLoading(true);
    setErrorMsg(null);
    setCopied(false);

    try {
      const res = await generateAiBriefing(tasks, personStats, briefing);
      setAnswer(res.answer);
      setUsageInfo(
        res.usage?.total_tokens
          ? `${res.model} · ${res.usage.total_tokens} tokens`
          : res.model
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tạo báo cáo giao ban.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!answer) return;
    await navigator.clipboard.writeText(stripMarkdownForCopy(answer));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Trợ lý AI Điều hành"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-brand-900 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
              <Sparkles className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold">Trợ lý AI Điều hành</h2>
              <p className="text-xs text-blue-100/80">
                Phân tích trực tiếp dữ liệu Tổ Thư ký đang hiển thị
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setMode('ask')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'ask'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            Hỏi–Đáp điều hành
          </button>
          <button
            type="button"
            onClick={() => void handleGenerateBriefing()}
            disabled={isLoading}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'briefing'
                ? 'bg-brand-700 text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Tạo báo cáo giao ban
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {mode === 'ask' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void handleAsk(q)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAsk(question);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Nhập câu hỏi cho Trợ lý AI (vd: Ai đang chậm nhất tuần này?)..."
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <button
                  type="submit"
                  disabled={isLoading || !question.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-800 disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Hỏi AI
                </button>
              </form>
            </div>
          )}

          {isLoading && (
            <div className="flex items-center justify-center gap-2.5 rounded-xl border border-brand-100 bg-brand-50/60 p-8 text-sm font-medium text-brand-800">
              <Loader2 className="h-5 w-5 animate-spin" />
              Đang tổng hợp dữ liệu và phân tích...
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold">Không thể kết nối Trợ lý AI</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {!isLoading && answer && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {mode === 'briefing' ? 'Bản tóm tắt giao ban' : 'Phản hồi từ Trợ lý AI'}
                </span>
                <div className="flex items-center gap-2">
                  {usageInfo && (
                    <span className="text-[11px] text-slate-400 tabular-nums">{usageInfo}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Đã copy
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
              <FormattedAiResponse content={answer} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
