import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Toast } from "@/components/Toast";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export const metadata: Metadata = {
  title: "미니 노션",
  description: "나만의 가벼운 업무 정리 공간 — 개인용 미니 노션",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>
        <StoreProvider>
          <div
            style={{
              height: "100vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            {children}
          </div>
          <Toast />
          <ConfirmDialog />
        </StoreProvider>
      </body>
    </html>
  );
}
