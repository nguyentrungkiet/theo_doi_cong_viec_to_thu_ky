const DEFAULT_SPREADSHEET_ID = '1etj8yGnjGTbNyw0hCPD5lGpBXhzZZIWAfxX6snW8yNo';

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
}

const useApiProxy =
  ((import.meta.env.VITE_USE_API_PROXY as string | undefined) ?? 'false').toLowerCase() === 'true';

const directSheetsUrl = (import.meta.env.VITE_SHEETS_API_URL as string | undefined)?.trim() || '';

export const appConfig = {
  sheetsApiUrl: useApiProxy ? '/api/sheets' : directSheetsUrl,
  useApiProxy,
  autoRefreshSeconds: parsePositiveInt(
    import.meta.env.VITE_AUTO_REFRESH_SECONDS as string | undefined,
    300
  ),
  enableDemoFallback:
    ((import.meta.env.VITE_ENABLE_DEMO_FALLBACK as string | undefined) ?? 'true').toLowerCase() !==
    'false',
  spreadsheetId:
    (import.meta.env.VITE_SPREADSHEET_ID as string | undefined)?.trim() || DEFAULT_SPREADSHEET_ID,
};

export function getSpreadsheetUrl(spreadsheetId = appConfig.spreadsheetId): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
}
