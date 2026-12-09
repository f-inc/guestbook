export function guestbookReadOnly(): boolean {
  return process.env.GUESTBOOK_NATIVE_READ_ONLY === 'true';
}

export function guestbookDatabaseUrl(value: string | undefined): string | undefined {
  if (!value || !guestbookReadOnly()) return value;
  const url = new URL(value);
  const options = url.searchParams.get('options');
  url.searchParams.set(
    'options',
    `${options ? `${options} ` : ''}-c default_transaction_read_only=on`,
  );
  return url.href;
}
