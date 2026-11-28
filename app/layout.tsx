import Link from "next/link";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin"] });
export const metadata = { title: "Vendor Desk", description: "Automated vendor onboarding with a full audit trail" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={font.className}>
        <header className="nav">
          <Link href="/" className="logo"><span className="mark" />Vendor Desk</Link>
          <Link className="link" href="/dashboard">Dashboard</Link>
          <Link className="link" href="/run">New review</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}