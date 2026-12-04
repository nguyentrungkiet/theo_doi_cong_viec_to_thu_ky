import { PersonSummary, SmartBriefing, TaskItem } from '../types/task';

export type AiMode = 'ask' | 'briefing' | 'remind';
export type RemindTone = 'gentle' | 'urgent' | 'leadership';

export interface AiResponse {
  answer: string;
  model: string;
  usage: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  } | null;
}

/**
 * Nén dữ liệu công việc & nhân sự về dạng tối giản để tiết kiệm token khi gửi OpenAI.
 */
function buildCompactContext(
  tasks: TaskItem[],
  personStats: PersonSummary[],
  briefing?: SmartBriefing
) {
  const activeTasks = tasks.filter((t) => !t.isCancelled).slice(0, 80);

  return {
    tongQuan: briefing
      ? {
          chiSoVanHanh: briefing.healthScore,
          quaHan: briefing.overdueCount,
          sapDenHan: briefing.dueSoonCount,
          choChiDao: briefing.needsLeadershipCount,
          nhanSuCoSaiSot: briefing.mistakePeopleCount,
        }
      : undefined,
    nhanSu: personStats.map((p) => ({
      ten: p.name,
      tongViec: p.totalActiveTasks,
      dangLam: p.inProgressCount,
      xong: p.completedCount,
      tienDoTB: p.avgProgress,
      lauNhatNgay: p.maxElapsedDays,
      saiSot: p.mistakeTaskCount,
    })),
    congViec: activeTasks.map((t) => ({
      ma: t.maCV,
      ten: t.tenCongViec,
      chuTri: t.nguoiChuTri,
      trangThai: t.trangThai,
      tienDo: t.tienDo,
      daChayNgay: t.elapsedDays,
      han: t.hanHoanThanh,
      conHoacTreNgay: t.daysUntilDeadline,
      choChiDao: t.canLanhDaoChiDao || undefined,
      vuongMac: t.vuongMac || undefined,
      saiSot: t.errorReasons.length > 0 ? t.errorReasons : undefined,
      buocTiepTheo: !t.isCompleted && t.buocTiepTheo ? t.buocTiepTheo : undefined,
    })),
  };
}

async function postAiRequest(payload: Record<string, unknown>): Promise<AiResponse> {
  const response = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Endpoint /api/ai chưa hoạt động ở môi trường hiện tại (nếu chạy local, hãy dùng `vercel dev` hoặc triển khai trên Vercel và cấu hình OPENAI_API_KEY).'
    );
  }

  const data = (await response.json()) as Partial<AiResponse> & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Lỗi máy chủ AI (HTTP ${response.status}).`);
  }

  if (!data.answer) {
    throw new Error('Máy chủ AI không trả về nội dung.');
  }

  return {
    answer: data.answer,
    model: data.model || 'gpt-4o-mini',
    usage: data.usage ?? null,
  };
}

export async function askAiAssistant(
  question: string,
  tasks: TaskItem[],
  personStats: PersonSummary[],
  briefing?: SmartBriefing
): Promise<AiResponse> {
  return postAiRequest({
    mode: 'ask',
    question,
    context: buildCompactContext(tasks, personStats, briefing),
  });
}

export async function generateAiBriefing(
  tasks: TaskItem[],
  personStats: PersonSummary[],
  briefing?: SmartBriefing
): Promise<AiResponse> {
  return postAiRequest({
    mode: 'briefing',
    context: buildCompactContext(tasks, personStats, briefing),
  });
}

export async function generateAiReminder(
  person: PersonSummary,
  tone: RemindTone
): Promise<AiResponse> {
  const relevantTasks = person.tasks.filter((t) => !t.isCompleted).slice(0, 10);
  const compactPersonContext = {
    nhanSu: person.name,
    vaiTro: person.vaiTro,
    tongViecChuaXong: relevantTasks.length,
    congViec: relevantTasks.map((t) => ({
      ma: t.maCV,
      ten: t.tenCongViec,
      tienDo: t.tienDo,
      daChayNgay: t.elapsedDays,
      han: t.hanHoanThanh,
      conHoacTreNgay: t.daysUntilDeadline,
      vuongMac: t.vuongMac || undefined,
      saiSot: t.errorReasons.length > 0 ? t.errorReasons : undefined,
      buocTiepTheo: t.buocTiepTheo || undefined,
    })),
  };

  return postAiRequest({
    mode: 'remind',
    targetPerson: person.name,
    tone,
    context: compactPersonContext,
  });
}
