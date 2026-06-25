import { Inter } from "next/font/google";
import type { ReactNode } from "react";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-admin"
});

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className={inter.variable}>{children}</div>;
}
