import type { Metadata } from "next";
import "./globals.css";
import { getSession } from "@/lib/auth";
import { Nav } from "@/components/nav";

export const metadata: Metadata = {
  title: "Ops Console",
  description: "Internal operations console — Power Apps replacement prototype",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  return (
    <html lang="en">
      <body>
        {session?.user && <Nav userName={session.user.name} role={session.user.role} />}
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
