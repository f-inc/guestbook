/** No paging parameters preserves the original complete-directory response. */
export function eventDirectoryPage(params: URLSearchParams): { limit: number; offset: number } | null {
  if (!params.has('limit') && !params.has('offset')) return null;
  const limit = Number(params.get('limit') ?? '50');
  const offset = Number(params.get('offset') ?? '0');
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 100000 || params.getAll('limit').length > 1 || params.getAll('offset').length > 1 || [...params.keys()].some(key => !['limit', 'offset'].includes(key))) throw Error('Invalid event directory page.');
  return { limit, offset };
}
