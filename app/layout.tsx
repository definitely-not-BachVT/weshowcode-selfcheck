import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Hustlyspace Reviewer · AI Self-Check",
  description: "Self-check your submission against the public rubric before the deadline.",
};

const NAV = [
  { href: "/competitions", label: "Competitions" },
  { href: "/organizer", label: "Organizer" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/workspace", label: "Workspace" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen antialiased">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex min-h-[76px] max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-3">
            <Link href="/competitions" className="whitespace-nowrap font-display text-lg font-bold">
              Hustlyspace Reviewer
            </Link>
            <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[15px] font-medium text-slate-600">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="hover:text-navy-900">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main className="mx-auto max-w-[1200px] px-6 py-10">{children}</main>
      </body>
    </html>
  );
}
