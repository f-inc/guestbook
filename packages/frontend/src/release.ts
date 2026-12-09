declare const __GUESTBOOK_VERSION__: string;
declare const __GUESTBOOK_COMMIT__: string;
export const guestbookFrontendRelease = {
  version: typeof __GUESTBOOK_VERSION__ === 'string' ? __GUESTBOOK_VERSION__ : 'development',
  sourceCommit: typeof __GUESTBOOK_COMMIT__ === 'string' ? __GUESTBOOK_COMMIT__ : 'development',
};
