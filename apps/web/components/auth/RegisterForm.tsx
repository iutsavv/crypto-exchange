"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  registerSchema,
  type RegisterFormData,
} from "@/lib/validations/register.schema";
import { apiClient } from "@/lib/api-client";
import PasswordStrengthMeter from "./PasswordStrengthMeter";

/* ── SVG Icons ── */
const MailIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="input-icon">
    <path d="M4 7.00005L10.2 11.65C11.2667 12.45 12.7333 12.45 13.8 11.65L20 7" />
    <rect x="3" y="5" width="18" height="14" rx="2" />
  </svg>
);

const UserIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="input-icon">
    <circle cx="12" cy="7" r="4" />
    <path d="M5.5 21a6.5 6.5 0 0 1 13 0" />
  </svg>
);

const LockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="input-icon">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0110 0v4" />
  </svg>
);

const PhoneIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="input-icon">
    <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
    <path d="M12 18h.01" />
  </svg>
);

const GiftIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="input-icon">
    <rect x="3" y="8" width="18" height="4" rx="1" />
    <path d="M12 8v13" /><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
  </svg>
);

export default function RegisterForm() {
  const router = useRouter();
  const [showReferral, setShowReferral] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema as never) as Resolver<RegisterFormData>,
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
      referralCode: "",
    },
  });

  const passwordValue = watch("password");

  const onSubmit = async (data: RegisterFormData) => {
    setIsLoading(true);
    setServerError(null);
    setServerSuccess(null);

    try {
      const res = await apiClient.register({
        ...data,
        referralCode: data.referralCode || undefined,
      });

      if (res.success) {
        // Auto-login after registration so the user gets tokens
        const loginRes = await apiClient.login({
          email: data.email,
          password: data.password,
        });

        if (loginRes.success) {
          setServerSuccess("Registration successful! Opening your account...");
          router.replace("/home");
        } else {
          // Registration succeeded but auto-login failed — send to login
          setServerSuccess("Registration successful! Please log in.");
          router.replace("/login");
        }
      } else {
        setServerError(res.error?.message || "Registration failed.");
      }
    } catch {
      setServerError("Unable to connect to server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Server Messages */}
      {serverError && <div className="error-text animate-shake">{serverError}</div>}
      {serverSuccess && <div style={{ color: "var(--brand-teal)", fontSize: 13 }}>{serverSuccess}</div>}

      {/* Email */}
      <div className="input-group">
        <UserIcon />
        <input
          type="text"
          placeholder="Full Name"
          className={`input-field ${errors.fullName ? "error" : ""}`}
          autoComplete="name"
          {...register("fullName")}
        />
        {errors.fullName && <p className="error-text">{errors.fullName.message}</p>}
      </div>

      <div className="input-group">
        <MailIcon />
        <input
          type="email"
          placeholder="Email Address"
          className={`input-field ${errors.email ? "error" : ""}`}
          {...register("email")}
        />
        {errors.email && <p className="error-text">{errors.email.message}</p>}
      </div>

      {/* Password */}
      <div>
        <div className="input-group" style={{ marginBottom: 4 }}>
          <LockIcon />
          <input
            type="password"
            placeholder="Password"
            className={`input-field ${errors.password ? "error" : ""}`}
            {...register("password")}
          />
        </div>
        {errors.password && <p className="error-text">{errors.password.message}</p>}
        <PasswordStrengthMeter password={passwordValue || ""} />
      </div>

      {/* Confirm Password */}
      <div className="input-group">
        <LockIcon />
        <input
          type="password"
          placeholder="Confirm Password"
          className={`input-field ${errors.confirmPassword ? "error" : ""}`}
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && <p className="error-text">{errors.confirmPassword.message}</p>}
      </div>

      {/* Phone Number */}
      <div className="input-group">
        <PhoneIcon />
        <input
          type="tel"
          placeholder="Phone Number (+91...)"
          className={`input-field ${errors.phoneNumber ? "error" : ""}`}
          {...register("phoneNumber")}
        />
        {errors.phoneNumber && <p className="error-text">{errors.phoneNumber.message}</p>}
      </div>

      {/* Referral Code */}
      <div>
        {!showReferral ? (
          <button
            type="button"
            onClick={() => setShowReferral(true)}
            className="link"
            style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
          >
            + Have a referral code?
          </button>
        ) : (
          <div className="input-group animate-fadeIn">
            <GiftIcon />
            <input
              type="text"
              placeholder="Referral Code"
              className={`input-field ${errors.referralCode ? "error" : ""}`}
              maxLength={8}
              {...register("referralCode")}
            />
            {errors.referralCode && <p className="error-text">{errors.referralCode.message}</p>}
          </div>
        )}
      </div>

      {/* Terms & Conditions */}
      <div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 12, color: "var(--text-body)" }}>
          <input type="checkbox" className="custom-checkbox" {...register("agreeTerms")} />
          <span>I agree to the <a href="#" className="link" style={{ color: "var(--brand-teal)" }}>Terms of Service</a></span>
        </label>
        {errors.agreeTerms && <p className="error-text">{errors.agreeTerms.message}</p>}
      </div>

      {/* Submit Button */}
      <button type="submit" className="btn-primary" disabled={isLoading}>
        {isLoading ? <span className="spinner" /> : "REGISTER"}
      </button>
    </form>
  );
}
