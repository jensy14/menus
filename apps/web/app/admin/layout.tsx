import { Manrope } from "next/font/google";
import type { ReactNode } from "react";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--admin-font-sans"
});

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className={manrope.className}>{children}</div>;
}
