import type { ReactNode } from "react";
import "../apps/web/app/globals.css";

export const metadata = {
  title: "Menus Social",
  description: "Menús digitales sociales para restaurantes y food parks"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
