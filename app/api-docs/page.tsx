import { publicSiteOrigin } from "../site-settings";
import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Fragment_Mono, Instrument_Sans, Instrument_Serif } from "next/font/google";
import ApiDocs from "../../packages/frontend/src/api-docs";
const sans = Instrument_Sans({ subsets: ["latin"] });
const serif = Instrument_Serif({ weight: "400", subsets: ["latin"] });
const mono = Fragment_Mono({ weight: "400", subsets: ["latin"], variable: "--docs-mono" });
export const dynamic = "force-static";
export const metadata: Metadata = {
  title: "API documentation · Guestbook",
  description: "Connect to Guestbook. Explore events, live guest lists, and a person’s indexed event history with the read-only integration API.",
  alternates: { canonical: "/api-docs" },
};
export default async function ApiDocsPage() {
  const guide = (await readFile(path.join(process.cwd(), "docs/integration-api.md"), "utf8")).replaceAll("https://events.example.test", publicSiteOrigin());
  return <ApiDocs guide={guide} origin={publicSiteOrigin()} className={`${sans.className} ${mono.variable}`} titleClassName={serif.className} />;
}
