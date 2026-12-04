/**
 * Vercel Serverless Function (/api/sheets) làm proxy chỉ đọc tới Google Apps Script.
 * Giúp giữ bí mật URL Apps Script và API_TOKEN ở phía server khi triển khai thật.
 */
interface VercelRequest {
  method?: string;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Chỉ hỗ trợ phương thức GET (chỉ đọc).' });
    return;
  }

  const targetUrl = (process.env.SHEETS_API_URL || process.env.VITE_SHEETS_API_URL || '').trim();
  if (!targetUrl) {
    res.status(500).json({ error: 'Chưa cấu hình SHEETS_API_URL trên máy chủ.' });
    return;
  }

  const token = (process.env.SHEETS_API_TOKEN || '').trim();
  const urlWithToken = token
    ? `${targetUrl}${targetUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
    : targetUrl;

  try {
    const upstream = await fetch(urlWithToken, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!upstream.ok) {
      res.status(upstream.status).json({
        error: `Google Apps Script trả về mã lỗi HTTP ${upstream.status}.`,
      });
      return;
    }

    const data = await upstream.json();
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60');
    res.status(200).json(data);
  } catch (err) {
    res.status(502).json({
      error:
        err instanceof Error
          ? `Lỗi kết nối tới Google Apps Script: ${err.message}`
          : 'Không thể kết nối tới Google Apps Script.',
    });
  }
}
