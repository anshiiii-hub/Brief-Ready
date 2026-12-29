import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BriefReady — Clarity before commitment",
  description: "Evidence-backed scope review for freelancers and agencies.",
  icons: { icon: "/icon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
