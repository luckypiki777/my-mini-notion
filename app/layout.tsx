import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { themeInitScript } from "@/lib/theme";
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
    // 인라인 스크립트가 하이드레이션 전에 html의 data-theme을 설정하므로
    // 서버 HTML과의 속성 차이는 의도된 것이다.
    <html lang="ko" suppressHydrationWarning>
      <body>
        {/* 첫 페인트 전에 동기 실행되어 저장된 테마를 적용 — 깜빡임 0회 (FR-007) */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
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
