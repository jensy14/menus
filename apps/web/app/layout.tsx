import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Menus SaaS",
  description: "Menús interactivos, pedidos sociales y panel administrativo para restaurantes"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
