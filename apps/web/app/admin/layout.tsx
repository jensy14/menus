import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { getAdminContext } from "../../lib/admin-context";
import { redirect } from "next/navigation";
import { AdminLayoutClient } from "../../components/admin-layout-client";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-admin"
});

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const context = await getAdminContext();
  if (!context) {
    redirect("/login");
  }

  return (
    <div className={inter.variable}>
      <AdminLayoutClient
        session={context.session}
        restaurantName={context.session.name}
        brandVenueId={context.activeVenueId}
      >
        {children}
      </AdminLayoutClient>
    </div>
  );
}
