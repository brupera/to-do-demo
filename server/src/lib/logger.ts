const EMAIL = /([^\s"'<>:@\\])[^\s"'<>:@\\]*@([^\s"'<>:@\\]+)/g;

/**
 * Writes one JSON line. Emails are masked wherever they appear, including inside error messages.
 * Callers must never pass passwords or tokens.
 */
export function log(
  level: 'info' | 'warn' | 'error',
  event: string,
  details: Record<string, unknown> = {},
): void {
  const entry = { time: new Date().toISOString(), level, event, ...details };
  console.log(JSON.stringify(entry).replace(EMAIL, '$1***@$2'));
}
