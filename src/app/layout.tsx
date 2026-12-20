import type { Metadata } from "next";
import { Schibsted_Grotesk, PT_Sans, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";
import { AppStoreProvider } from "@/lib/store";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"], weight: ["600", "700"] });
const ptSans = PT_Sans({ variable: "--font-pt-sans", subsets: ["latin"], weight: ["400", "700"] });
const splineMono = Spline_Sans_Mono({ variable: "--font-spline-mono", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "Proof Over Pedigree",
  description: "Blind, evidence-backed skill verification and shortlisting.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${schibsted.variable} ${ptSans.variable} ${splineMono.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased">
        <AppStoreProvider>{children}</AppStoreProvider>
      </body>
    </html>
  );
}
