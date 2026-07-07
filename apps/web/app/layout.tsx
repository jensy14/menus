import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Menus",
  description: "Pedidos desde la mesa y gestión de restaurantes"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
