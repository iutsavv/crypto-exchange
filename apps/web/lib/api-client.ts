const API_BASE = process.env["NEXT_PUBLIC_API_URL"] || "http://localhost:4000";

/** In-memory access token storage (NOT localStorage — XSS safe) */
let accessToken: string | null = null;
let currentUser: {
  id: string;
  email: string;
  fullName: string;
  avatarSeed: string;
  role: "USER" | "ADMIN";
  isVerified: boolean;
  isTwoFAEnabled: boolean;
} | null = null;

/**
 * Typed API client for the crypto exchange backend.
 * Stores access token in memory (closure), refresh token in httpOnly cookie.
 */
export const apiClient = {
  /**
   * Register a new user.
   */
  async register(data: {
    email: string;
    fullName: string;
    password: string;
    confirmPassword: string;
    phoneNumber: string;
    referralCode?: string;
  }) {
    return apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  /**
   * Login and receive access token.
   */
  async login(data: { email: string; password: string }) {
    const res = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });

    if (res.success && res.data?.accessToken) {
      accessToken = res.data.accessToken;
      currentUser = res.data.user ?? null;
    }

    return res;
  },

  /**
   * Refresh the access token using the httpOnly cookie.
   */
  async refresh() {
    const res = await apiFetch("/api/auth/refresh", {
      method: "POST",
    });

    if (res.success && res.data?.accessToken) {
      accessToken = res.data.accessToken;
      if (res.data.user) {
        currentUser = res.data.user;
      }
    }

    return res;
  },

  /**
   * Logout and clear tokens.
   */
  async logout() {
    const res = await apiFetch("/api/auth/logout", {
      method: "POST",
    });
    accessToken = null;
    currentUser = null;
    return res;
  },

  /** Get current access token (for authenticated requests) */
  getAccessToken() {
    return accessToken;
  },

  getCachedUser() {
    return currentUser;
  },

  async me() {
    const res = await apiFetch("/api/auth/me");
    if (res.success) {
      currentUser = res.data;
    }
    return res;
  },

  async updateProfile(data: { fullName: string; avatarSeed?: string }) {
    const res = await apiFetch("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    if (res.success) {
      currentUser = res.data;
    }
    return res;
  },

  // ── Deposit & Wallet ──

  /** Fetch deposit configuration (plans, networks, limits). */
  async getDepositConfig() {
    return apiFetch("/api/config");
  },

  /** Get wallet balances for the authenticated user. */
  async getWallet() {
    return apiFetch("/api/wallet");
  },

  /** Create a new deposit order. */
  async createDeposit(data: {
    amountUsdt: number;
    plan: string;
    network: string;
  }) {
    return apiFetch("/api/deposits", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  /** Get a single deposit by ID. */
  async getDeposit(depositId: string) {
    return apiFetch(`/api/deposits/${depositId}`);
  },

  /** List all deposits for the authenticated user. */
  async listDeposits() {
    return apiFetch("/api/deposits");
  },

  /** Submit a transaction hash for a pending deposit. */
  async submitTxHash(depositId: string, txHash: string) {
    return apiFetch(`/api/deposits/${depositId}/tx-hash`, {
      method: "POST",
      body: JSON.stringify({ txHash }),
    });
  },

  /** Confirm a deposit (dev/admin). */
  async confirmDeposit(depositId: string, txHash?: string) {
    return apiFetch(`/api/deposits/${depositId}/confirm`, {
      method: "POST",
      body: JSON.stringify({ txHash }),
    });
  },

  // ── Withdrawals & Bank Accounts ──

  /** Fetch withdrawal configuration (rates, limits, fees). */
  async getWithdrawalConfig() {
    return apiFetch("/api/withdrawals/config");
  },

  /** List saved bank accounts for the authenticated user. */
  async listBankAccounts() {
    return apiFetch("/api/bank-accounts");
  },

  /** Save a bank account for withdrawals. */
  async createBankAccount(data: {
    payoutType: "BANK" | "UPI";
    accountHolder?: string;
    bankName?: string;
    accountNumber?: string;
    ifsc?: string;
    upiPlatform?: string;
    upiName?: string;
    upiId?: string;
    isDefault?: boolean;
  }) {
    return apiFetch("/api/bank-accounts", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  /** List withdrawal requests for the authenticated user. */
  async listWithdrawals() {
    return apiFetch("/api/withdrawals");
  },

  /** Create a withdrawal request and deduct the selected wallet balance. */
  async createWithdrawal(data: {
    walletType: "inr" | "token";
    withdrawalType: "standard" | "cdm";
    bankAccountId: string;
    amountInr: number;
  }) {
    return apiFetch("/api/withdrawals", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  /** Update withdrawal status (dev/admin). */
  async updateWithdrawalStatus(
    withdrawalId: string,
    data: { status: "PROCESSING" | "COMPLETED" | "REJECTED"; rejectionReason?: string }
  ) {
    return apiFetch(`/api/withdrawals/${withdrawalId}/status`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // ── Admin ──

  async getAdminOverview() {
    return apiFetch("/api/admin/overview");
  },

  async listAdminUsers(q?: string) {
    const params = q ? `?q=${encodeURIComponent(q)}` : "";
    return apiFetch(`/api/admin/users${params}`);
  },

  async updateAdminUser(
    userId: string,
    data: { role?: "USER" | "ADMIN"; isVerified?: boolean; isSuspended?: boolean }
  ) {
    return apiFetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async updateAdminWallet(
    userId: string,
    data: { inrBalance?: number; usdtBalance?: number; naviTokenBalance?: number }
  ) {
    return apiFetch(`/api/admin/users/${userId}/wallet`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  async adjustAdminWallet(
    userId: string,
    data: { wallet: "inr" | "usdt" | "token"; amount: number; reason: string }
  ) {
    return apiFetch(`/api/admin/users/${userId}/wallet-adjustment`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async listAdminDeposits(status?: string) {
    const params = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch(`/api/admin/deposits${params}`);
  },

  async adminConfirmDeposit(depositId: string, txHash?: string) {
    return apiFetch(`/api/admin/deposits/${depositId}/confirm`, {
      method: "POST",
      body: JSON.stringify({ txHash }),
    });
  },

  async listAdminWithdrawals(status?: string) {
    const params = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiFetch(`/api/admin/withdrawals${params}`);
  },

  async adminUpdateWithdrawal(
    withdrawalId: string,
    data: { status: "PROCESSING" | "COMPLETED" | "REJECTED"; rejectionReason?: string }
  ) {
    return apiFetch(`/api/admin/withdrawals/${withdrawalId}/status`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async listAdminAuditLogs() {
    return apiFetch("/api/admin/audit-logs");
  },

  async listAdminTransactions() {
    return apiFetch("/api/admin/transactions");
  },

  async getAdminSettings() {
    return apiFetch("/api/admin/settings");
  },

  async updateDepositQr(qrDataUrl: string) {
    return apiFetch("/api/admin/settings/deposit-qr", {
      method: "POST",
      body: JSON.stringify({ qrDataUrl }),
    });
  },

  async updateHomeBanner(bannerDataUrl: string) {
    return apiFetch("/api/admin/settings/home-banner", {
      method: "POST",
      body: JSON.stringify({ bannerDataUrl }),
    });
  },

  async updateSupportLink(data: { supportUrl: string; supportLabel?: string }) {
    return apiFetch("/api/admin/settings/support-link", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
};

/**
 * Internal fetch wrapper with auth headers and error handling.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function apiFetch(path: string, options: RequestInit = {}): Promise<any> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  // Only set Content-Type when there's a body to send
  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: "include", // Send httpOnly cookies
    });

    const raw = await response.text();
    const data = raw ? safeJson(raw) : {};

    // If 401 and we have a token, try refreshing
    if (response.status === 401 && path !== "/api/auth/refresh") {
      const refreshRes = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });

      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        if (refreshData.success) {
          accessToken = refreshData.data.accessToken;
          // Retry original request with new token
          headers["Authorization"] = `Bearer ${accessToken}`;
          const retryRes = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers,
            credentials: "include",
          });
          const retryRaw = await retryRes.text();
          return retryRaw ? safeJson(retryRaw) : {};
        }
      }

      // Refresh failed — clear token
      accessToken = null;
      currentUser = null;
    }

    if (!response.ok && (!data || Object.keys(data).length === 0)) {
      return {
        success: false,
        error: {
          code: `HTTP_${response.status}`,
          message: response.status === 413
            ? "The uploaded image is too large. Please choose a smaller image."
            : `Server returned ${response.status}. Please try again.`,
        },
      };
    }

    return data;
  } catch {
    return {
      success: false,
      error: {
        code: "NETWORK_ERROR",
        message: "Unable to connect to the server. Please check your connection.",
      },
    };
  }
}

function safeJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
