import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "@/context/AuthProvider";
import { LayoutProvider } from "@/context/LayoutProvider";

export const metadata: Metadata = {
  title: "CP Accounts",
  description: "CP Five Star inventory and accounts",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <LayoutProvider>
            <Toaster />
            {children}
          </LayoutProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
