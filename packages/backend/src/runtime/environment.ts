import { guestbookDatabaseUrl } from './read-only';
/** Guestbook configuration cannot accidentally use the host application's database or provider keys. */
const aliases: Record<string, string> = {
  DB_URL: 'GUESTBOOK_DATABASE_URL',
  DB_RUNTIME_URL: 'GUESTBOOK_DATABASE_RUNTIME_URL',
  GUESTBOOK_KEY: 'GUESTBOOK_WORKSPACE_KEY',
};
const shared = new Set(['NODE_ENV', 'VERCEL']);
const databaseSettings = new Set([
  'DB_URL',
  'DB_RUNTIME_URL',
  'DB_DESTINATION_URL',
  'DB_DESTINATION_RUNTIME_URL',
]);
export function guestbookDatabaseSchema(value: string | undefined): string {
  if (!value) return 'public';
  const schema = new URL(value).searchParams.get('schema') || 'public';
  if (!['public', 'guestbook'].includes(schema))
    throw Error('Unexpected Guestbook database schema.');
  return schema;
}
export function guestbookEnvironmentName(name: string): string {
  return aliases[name] ?? (shared.has(name) ? name : `GUESTBOOK_NATIVE_${name}`);
}
export const guestbookEnvironment = new Proxy<Record<string, string | undefined>>(
  {},
  {
    get: (_target, key) => {
      if (typeof key !== 'string') return undefined;
      const value = process.env[guestbookEnvironmentName(key)];
      if (databaseSettings.has(key)) {
        const destination = key.startsWith('DB_DESTINATION_');
        const primary =
          process.env[
            destination ? 'GUESTBOOK_NATIVE_DB_DESTINATION_URL' : 'GUESTBOOK_DATABASE_URL'
          ];
        const runtime =
          process.env[
            destination
              ? 'GUESTBOOK_NATIVE_DB_DESTINATION_RUNTIME_URL'
              : 'GUESTBOOK_DATABASE_RUNTIME_URL'
          ];
        if (runtime && guestbookDatabaseSchema(primary) !== guestbookDatabaseSchema(runtime))
          throw Error('Guestbook database connections must select the same schema.');
        guestbookDatabaseSchema(value);
      }
      return databaseSettings.has(key) ? guestbookDatabaseUrl(value) : value;
    },
    ownKeys: () => [
      ...new Set([
        ...Object.keys(process.env)
          .filter((key) => key.startsWith('GUESTBOOK_NATIVE_'))
          .map((key) => key.slice('GUESTBOOK_NATIVE_'.length)),
        ...Object.keys(aliases).filter((key) => process.env[aliases[key]!] !== undefined),
        ...[...shared].filter((key) => process.env[key] !== undefined),
      ]),
    ],
    getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
    set: (_target, key, value) => {
      if (typeof key !== 'string' || typeof value !== 'string')
        throw Error('Guestbook settings must be strings.');
      process.env[guestbookEnvironmentName(key)] = value;
      return true;
    },
    deleteProperty: (_target, key) => {
      if (typeof key !== 'string') return false;
      delete process.env[guestbookEnvironmentName(key)];
      return true;
    },
  },
);
