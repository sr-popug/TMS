/**
 * Короткое, но информативное описание ошибки Prisma/драйвера
 * без многокилобайтного текста запроса.
 */
export function describeError(error: unknown): string {
  if (!error) return 'неизвестная ошибка';
  if (typeof error === 'string') return error;

  const e = error as {
    code?: string;
    message?: string;
    meta?: {
      driverAdapterError?: { message?: string; name?: string };
    };
  };

  const driver = e.meta?.driverAdapterError;
  const driverText = driver?.message || driver?.name || '';

  if (e.code && driverText) return `${e.code}: ${driverText}`;
  if (e.code) {
    const firstLine = e.message?.split('\n')[0]?.trim() ?? '';
    return firstLine ? `${e.code}: ${firstLine}` : e.code;
  }
  if (driverText) return driverText;

  return e.message || String(error);
}
