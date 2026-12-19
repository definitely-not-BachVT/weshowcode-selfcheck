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

// Runs before first paint so the page never flashes the wrong theme. Saved choice: "light", "dark" or "system" (default).
// ?theme=dark|light|system in the URL sets and saves it (until the toggle exists).
const THEME_SCRIPT = `(function(){try{var q=new URLSearchParams(location.search).get("theme");if(q==="light"||q==="dark"||q==="system")localStorage.setItem("theme",q);var t=localStorage.getItem("theme")||"system";var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){document.documentElement.dataset.theme="light"}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <header className="border-b border-header-line bg-header">
          <nav className="mx-auto flex min-h-[76px] max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-3">
            <Link href="/competitions" className="inline-flex min-h-11 items-center whitespace-nowrap font-display text-lg font-bold">
              Hustlyspace Reviewer
            </Link>
            <ul className="flex flex-wrap gap-x-6 gap-y-1 text-[15px] font-medium text-text">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="inline-flex min-h-11 items-center hover:text-foreground">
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
