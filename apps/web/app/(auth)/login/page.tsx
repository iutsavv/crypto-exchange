"use client";

import { useState } from "react";
import LoginForm from "@/components/auth/LoginForm";
import RegisterForm from "@/components/auth/RegisterForm";

/* ── Logo Icon (NaviPay style) ── */
const LogoIcon = () => (
  <svg
    width="40"
    height="40"
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Left leg of N */}
    <rect x="8" y="10" width="6" height="20" fill="#38bdf8" />
    {/* Diagonal of N */}
    <path d="M14 10 L26 30 L20 30 L8 10 Z" fill="#64748b" opacity="0.8" />
    {/* Right leg of N */}
    <rect x="20" y="10" width="6" height="20" fill="#38bdf8" />
    {/* Green dot */}
    <circle cx="28" cy="10" r="2.5" fill="#22c55e" />
  </svg>
);

export default function LoginPage() {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");

  return (
    <div className="auth-card animate-fadeIn">
      {/* ── Header ── */}
      <div className="auth-header">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <LogoIcon />
          <h1
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: "white",
              letterSpacing: "-0.02em",
            }}
          >
            Navi<span style={{ color: "#22c55e" }}>Pay</span>
          </h1>
        </div>
        <p className="auth-header-subtitle">
          Secure Crypto Exchange Platform
        </p>
      </div>

      <div style={{ backgroundColor: "white" }}>
        {/* ── Tabs ── */}
        <div className="auth-tabs">
          <button
            className={`auth-tab ${activeTab === "login" ? "active" : ""}`}
            onClick={() => setActiveTab("login")}
            role="tab"
            aria-selected={activeTab === "login"}
            id="tab-login"
          >
            Login
          </button>
          <button
            className={`auth-tab ${activeTab === "register" ? "active" : ""}`}
            onClick={() => setActiveTab("register")}
            role="tab"
            aria-selected={activeTab === "register"}
            id="tab-register"
          >
            Register
          </button>
        </div>

        {/* ── Form Content ── */}
        <div className="auth-body">
          {activeTab === "login" ? (
            <div key="login" className="animate-fadeIn">
              <LoginForm />
            </div>
          ) : (
            <div key="register" className="animate-fadeIn">
              <RegisterForm />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
