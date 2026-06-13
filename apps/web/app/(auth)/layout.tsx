import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | CryptoExchange",
  description: "Sign in to your CryptoExchange account to trade securely.",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Animated background with floating orbs */}
      <div className="auth-bg grid-bg" aria-hidden="true" />

      <main
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          padding: "24px 16px",
        }}
      >
        <div className="animate-fadeIn" style={{ width: "100%", maxWidth: 460 }}>
          {children}
        </div>
      </main>
    </>
  );
}
