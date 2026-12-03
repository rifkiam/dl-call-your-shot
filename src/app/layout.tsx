import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Call Your Shot — Night Shift",
  description: "A live audience prediction companion for Night Shift.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
