import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "./nav";
import "./globals.css";

// Every page reads the local database, so nothing is prerendered at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ghostline",
  description: "Turn what you know into content in your own voice.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row md:px-6">
          <aside className="md:w-48 md:shrink-0">
            <Link href="/" className="mb-4 block px-3 text-lg font-semibold tracking-tight">
              Ghostline
            </Link>
            <Nav />
          </aside>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}
