import type { ReactNode } from "react";
import "../apps/web/app/globals.css";

export const metadata = {
  title: "Botana Social Menu",
  description: "Empanadas artesanales y pedidos sociales para restaurantes y food parks"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
