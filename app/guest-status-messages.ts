/** Hosts can supply event-specific copy through statusDefaultMessage. */
export function guestStatusDefaultMessage(_status: string, _events: readonly ({ title?: string | null } | null | undefined)[]): string { return ""; }
