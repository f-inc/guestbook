/** Host-configurable category and reporting rules; no organization-specific defaults. */
export function openEventPhrase(): string {
 const value=(process.env.OPEN_EVENT_PHRASE || "open events").trim().replace(/\s+/g," ");
 if (!value || value.length>80) throw Error("Invalid event category phrase.");
 return value;
}
export function isOpenEvent(title: string): boolean {
 const escaped=openEventPhrase().replace(/[.*+?^$()|[\]\\{}]/g,"\\$&").replace(/ /g,"\\s+");
 return new RegExp("\\b"+escaped+"\\b","i").test(title);
}
export function openEventLabel(): string { return process.env.OPEN_EVENT_LABEL || "Open Events"; }
export function funnelHistoryStart(): string | null {
 const value=process.env.FUNNEL_HISTORY_START_DATE;
 if (!value) return null;
 if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value+"T00:00:00Z")) || new Date(value+"T00:00:00Z").toISOString().slice(0,10)!==value) throw Error("Invalid verified history start.");
 return value;
}
export function reportingTimeZone(): string { return process.env.REPORTING_TIME_ZONE || "UTC"; }
const formatters=new Map<string,Intl.DateTimeFormat>();
export function reportingDay(date: Date): string {
 const zone=reportingTimeZone();
 let formatter=formatters.get(zone);
 if (!formatter) { formatter=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});formatters.set(zone,formatter); }
 return formatter.format(date);
}
