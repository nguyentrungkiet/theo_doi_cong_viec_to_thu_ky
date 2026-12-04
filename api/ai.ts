/**
 * Vercel Serverless Function (/api/ai) kết nối OpenAI API an toàn ở phía server.
 * Giữ bí mật OPENAI_API_KEY, không bao giờ lộ ra trình duyệt.
 */
interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

type AiMode = 'ask' | 'briefing' | 'remind';
type RemindTone = 'gentle' | 'urgent' | 'leadership';

interface AiRequestBody {
  mode?: AiMode;
  question?: string;
  tone?: RemindTone;
  targetPerson?: string;
  context?: unknown;
}

const SYSTEM_BASE = `Bạn là Trợ lý Điều hành thông minh của Lãnh đạo Viện Công nghệ số & Tổ Thư ký.
Quy tắc bắt buộc:
1. Chỉ dựa trên dữ liệu JSON được cung cấp. Tuyệt đối KHÔNG bịa mã việc, tên người, số ngày hay số liệu không có trong JSON.
2. Trả lời bằng tiếng Việt rõ ràng, súc tích, văn phong chuyên nghiệp, dùng gạch đầu dòng khi liệt kê.
3. Khi nhắc đến công việc, luôn kèm mã (ví dụ: CV-001), người chủ trì, % tiến độ và số ngày nếu có.`;

function buildUserPrompt(body: AiRequestBody): { prompt: string; maxTokens: number } {
  const contextStr = JSON.stringify(body.context ?? {});

  if (body.mode === 'remind') {
    const toneGuide: Record<RemindTone, string> = {
      gentle: 'Giọng điệu nhẹ nhàng, lịch sự, mang tính hỗ trợ hỏi thăm tiến độ và vướng mắc.',
      urgent: 'Giọng điệu khẩn trương, dứt khoát, yêu cầu phản hồi mốc hoàn thành cụ thể ngay trong ngày.',
      leadership:
        'Giọng điệu truyền đạt ý kiến chỉ đạo của Lãnh đạo Viện, yêu cầu báo cáo giải trình rõ nguyên nhân chậm/vướng mắc.',
    };
    const tone = body.tone && toneGuide[body.tone] ? body.tone : 'gentle';
    return {
      maxTokens: 320,
      prompt: `Hãy soạn 1 tin nhắn ngắn gọn (khoảng 4-7 dòng, sẵn sàng gửi qua Zalo hoặc Email) gửi cho "${body.targetPerson || 'cán bộ phụ trách'}".
Sắc thái: ${toneGuide[tone]}
Yêu cầu định dạng: TUYỆT ĐỐI KHÔNG dùng ký tự Markdown như **, *, #, _. Chỉ dùng văn bản thuần, xuống dòng rõ ràng để dán trực tiếp vào Zalo/Email.
Chỉ nêu các công việc đang quá hạn, sắp đến hạn, có vướng mắc hoặc đang thực hiện của người này trong dữ liệu sau:
${contextStr}`,
    };
  }

  if (body.mode === 'briefing') {
    return {
      maxTokens: 550,
      prompt: `Hãy lập bản Tóm tắt Giao ban Điều hành (ngắn gọn, chuyên nghiệp) từ dữ liệu sau:
${contextStr}

Cấu trúc gồm 3 phần ngắn (dùng tiêu đề ### cho 3 phần):
### 1. Toàn cảnh nhanh
### 2. Điểm nóng & Sai sót theo từng người
### 3. Đề xuất việc Lãnh đạo cần chỉ đạo ngay`,
    };
  }

  return {
    maxTokens: 500,
    prompt: `Câu hỏi của Lãnh đạo: "${body.question || 'Tóm tắt tình hình công việc hiện tại'}"
Trả lời ngắn gọn, gom nhóm hợp lý (không lặp lại tên người chủ trì ở từng dòng nếu đang liệt kê cho 1 người).

Dữ liệu hiện tại:
${contextStr}`,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Chỉ hỗ trợ phương thức POST.' });
    return;
  }

  const apiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) {
    res.status(503).json({
      error: 'Chưa cấu hình OPENAI_API_KEY trên máy chủ (Vercel Environment Variables).',
    });
    return;
  }

  const body: AiRequestBody =
    typeof req.body === 'string'
      ? (JSON.parse(req.body) as AiRequestBody)
      : ((req.body as AiRequestBody) ?? {});

  const mode: AiMode = body.mode === 'briefing' || body.mode === 'remind' ? body.mode : 'ask';
  if (mode === 'ask' && !String(body.question ?? '').trim()) {
    res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi.' });
    return;
  }

  const model = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
  const { prompt, maxTokens } = buildUserPrompt({ ...body, mode });

  try {
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: SYSTEM_BASE },
          { role: 'user', content: prompt },
        ],
      }),
    });

    const data = (await openaiRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      error?: { message?: string };
    };

    if (!openaiRes.ok) {
      res.status(openaiRes.status).json({
        error: data.error?.message || `OpenAI API trả về lỗi HTTP ${openaiRes.status}.`,
      });
      return;
    }

    const answer = data.choices?.[0]?.message?.content?.trim();
    if (!answer) {
      res.status(502).json({ error: 'OpenAI không trả về nội dung phản hồi.' });
      return;
    }

    res.status(200).json({
      answer,
      model,
      usage: data.usage ?? null,
    });
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? `Lỗi kết nối tới OpenAI API: ${err.message}`
          : 'Không thể kết nối tới OpenAI API.',
    });
  }
}
