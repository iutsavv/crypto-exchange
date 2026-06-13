"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginFormData } from "@/lib/validations/login.schema";
import { apiClient } from "@/lib/api-client";

/* ── SVG Icons ── */
const MailIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="input-icon"
  >
    <path d="M4 7.00005L10.2 11.65C11.2667 12.45 12.7333 12.45 13.8 11.65L20 7" />
    <rect x="3" y="5" width="18" height="14" rx="2" />
  </svg>
);

const LockIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="input-icon"
  >
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0110 0v4" />
  </svg>
);

export default function LoginForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema as never) as Resolver<LoginFormData>,
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setServerError(null);

    try {
      const res = await apiClient.login(data);

      if (res.success) {
        router.replace(res.data?.user?.role === "ADMIN" ? "/admin" : "/home");
      } else {
        setServerError(res.error?.message || "Login failed.");
      }
    } catch {
      setServerError("Unable to connect to server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {/* Server Error */}
      {serverError && (
        <div className="error-text animate-shake" style={{ marginBottom: 16 }}>
          {serverError}
        </div>
      )}

      {/* Email Field */}
      <div className="input-group">
        <MailIcon />
        <input
          type="email"
          placeholder="Email Address"
          className={`input-field ${errors.email ? "error" : ""}`}
          autoComplete="email"
          {...register("email")}
        />
        {errors.email && <p className="error-text">{errors.email.message}</p>}
      </div>

      {/* Password Field */}
      <div className="input-group">
        <LockIcon />
        <input
          type="password"
          placeholder="Password"
          className={`input-field ${errors.password ? "error" : ""}`}
          autoComplete="current-password"
          {...register("password")}
        />
        {errors.password && <p className="error-text">{errors.password.message}</p>}
      </div>

      {/* Submit Button */}
      <button type="submit" className="btn-primary" disabled={isLoading}>
        {isLoading ? <span className="spinner" /> : "LOGIN"}
      </button>

      {/* Forgot Password Link */}
      <div style={{ textAlign: "center", marginTop: 16 }}>
        <a href="#" className="link">
          Forgot Password?
        </a>
      </div>
    </form>
  );
}
