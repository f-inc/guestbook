export function publicSiteOrigin(): string {
 const url=new URL(process.env.PUBLIC_SITE_URL || process.env.GUESTBOOK_PUBLIC_URL || "https://events.example.test");
 if (!["https:","http:"].includes(url.protocol) || url.username || url.password || url.pathname!=="/" || url.search || url.hash) throw Error("Configure PUBLIC_SITE_URL as an origin.");
 return url.origin;
}
