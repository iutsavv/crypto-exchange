"use client";

import { useMemo } from "react";

interface PasswordStrengthMeterProps {
  password: string;
}

interface StrengthCriteria {
  label: string;
  met: boolean;
}

export default function PasswordStrengthMeter({
  password,
}: PasswordStrengthMeterProps) {
  const { score, level, color, criteria } = useMemo(() => {
    const checks: StrengthCriteria[] = [
      { label: "At least 12 characters", met: password.length >= 12 },
      { label: "Uppercase letter (A-Z)", met: /[A-Z]/.test(password) },
      { label: "Lowercase letter (a-z)", met: /[a-z]/.test(password) },
      { label: "Number (0-9)", met: /[0-9]/.test(password) },
      {
        label: "Special character (!@#$...)",
        met: /[^A-Za-z0-9]/.test(password),
      },
    ];

    const metCount = checks.filter((c) => c.met).length;

    let lvl: "weak" | "fair" | "strong" | "very-strong";
    let clr: string;
    if (metCount <= 1) {
      lvl = "weak";
      clr = "var(--accent-red)";
    } else if (metCount <= 2) {
      lvl = "fair";
      clr = "var(--accent-amber)";
    } else if (metCount <= 3) {
      lvl = "strong";
      clr = "var(--accent-blue)";
    } else {
      lvl = "very-strong";
      clr = "var(--accent-green)";
    }

    return { score: metCount, level: lvl, color: clr, criteria: checks };
  }, [password]);

  if (!password) return null;

  const levelLabels: Record<string, string> = {
    weak: "Weak",
    fair: "Fair",
    strong: "Strong",
    "very-strong": "Very Strong",
  };

  return (
    <div
      style={{ marginTop: 8 }}
      role="status"
      aria-label={`Password strength: ${levelLabels[level]}`}
    >
      {/* Strength bar */}
      <div className="strength-meter">
        <div className={`strength-meter-fill ${level}`} />
      </div>

      {/* Label */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 6,
        }}
      >
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
          Password strength
        </span>
        <span style={{ fontSize: 12, fontWeight: 600, color }}>
          {levelLabels[level]}
        </span>
      </div>

      {/* Criteria checklist */}
      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 3 }}>
        {criteria.map((c) => (
          <div
            key={c.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: c.met ? "var(--accent-green)" : "var(--text-muted)",
              transition: "color 0.2s ease",
            }}
          >
            <span style={{ fontSize: 11, width: 16, textAlign: "center" }}>
              {c.met ? "✓" : "○"}
            </span>
            {c.label}
          </div>
        ))}
      </div>
    </div>
  );
}
