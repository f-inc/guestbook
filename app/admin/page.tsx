"use client";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import Admin from "../../packages/frontend/src/admin";
const sans = Instrument_Sans({ subsets: ["latin"] });
const serif = Instrument_Serif({ weight: "400", subsets: ["latin"] });
export default function AdminPage() { return <Admin className={sans.className} titleClassName={serif.className} />; }
