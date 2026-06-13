import { z } from "zod";

export const registerSchema = z
  .object({
    email: z
      .string()
      .min(1, "Email is required")
      .email("Please enter a valid email address")
      .max(255, "Email must be at most 255 characters")
      .transform((val) => val.toLowerCase().trim()),
    fullName: z
      .string()
      .min(2, "Full name is required")
      .max(80, "Full name must be at most 80 characters"),
    password: z
      .string()
      .min(12, "Password must be at least 12 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[a-z]/, "Must contain at least one lowercase letter")
      .regex(/[0-9]/, "Must contain at least one digit")
      .regex(/[^A-Za-z0-9]/, "Must contain at least one special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    phoneNumber: z
      .string()
      .min(1, "Phone number is required")
      .regex(
        /^\+[1-9]\d{1,14}$/,
        "Phone must be in E.164 format (e.g., +91XXXXXXXXXX)"
      ),
    referralCode: z
      .string()
      .regex(
        /^[A-Za-z0-9]{8}$/,
        "Referral code must be 8 alphanumeric characters"
      )
      .optional()
      .or(z.literal("")),
    agreeTerms: z.literal(true, {
      message: "You must agree to the terms",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
