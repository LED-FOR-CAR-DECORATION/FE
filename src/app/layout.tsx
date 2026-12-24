import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/features/auth/context/AuthContext";
import { CartProvider } from "@/features/cart/context/CartContext";
import { GalleryProvider } from "@/features/character/context/GalleryContext";
import MembershipCelebration from "@/features/membership/components/MembershipCelebration";
import ContextualHelpWidget from "@/features/guide/components/ContextualHelpWidget";
import QueryProvider from "@/lib/query/QueryProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lumintra",
  description: "Lumintra - bảng LED trang trí và các nhân vật kỹ thuật số cho xe",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning className={`${inter.variable} font-sans antialiased`}>
      <body suppressHydrationWarning className="min-h-screen bg-gray-50 flex flex-col text-gray-900">
        <QueryProvider>
          <AuthProvider>
            <CartProvider>
              <GalleryProvider>
                {children}
                <MembershipCelebration />
                <Suspense fallback={null}>
                  <ContextualHelpWidget />
                </Suspense>
              </GalleryProvider>
            </CartProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
