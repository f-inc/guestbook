const openCampusMessages: Record<string, string> = {
  declined:
    "sorry, couldn't accept your registration to open campus this time!\n\nI had to prioritize the 10 registrations with registration answers that looked more aligned to what we were looking for!",
  going: "you're in! please see the event page for the time and location.",
};

/** A shared bulk message is safe only when every target is Open Campus. */
export function guestStatusDefaultMessage(
  status: string,
  events: readonly ({ title?: string | null } | null | undefined)[],
): string {
  if (!events.length || !events.every((event) => /\bopen\s+campus\b/i.test(event?.title ?? "")))
    return "";
  return openCampusMessages[status] ?? "";
}
