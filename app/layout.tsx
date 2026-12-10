import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Календарь отпусков",
  description: "Планирование отпуска: оплачиваемые дни, отпускные, потеря и невыгодные месяцы",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
