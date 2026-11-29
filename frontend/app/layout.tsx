import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EduVideo AI — Teach visually",
  description: "Turn your lesson ideas into engaging educational videos.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
