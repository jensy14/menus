import type { ReactNode } from "react";
import "../apps/web/app/globals.css";

export const metadata = {
  title: "Menus SaaS",
  description: "Menús interactivos, pedidos y panel administrativo para restaurantes"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
