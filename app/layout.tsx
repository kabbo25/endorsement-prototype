import type { Metadata } from "next";
import { Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import RoleNav from "@/components/RoleNav";

const bengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali", "latin"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "এনডোর্সমেন্ট প্রোটোটাইপ — THROWAWAY",
  description: "EARN Beneficiary Endorsement — throwaway client-demo prototype",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="bn" className={bengali.variable}>
      <body>
        <StoreProvider>
          <RoleNav />
          <main>{children}</main>
        </StoreProvider>
      </body>
    </html>
  );
}
