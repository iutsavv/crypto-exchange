"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api-client";

type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  avatarSeed: string;
  role: "USER" | "ADMIN";
  isVerified: boolean;
  isTwoFAEnabled: boolean;
};

type Wallet = {
  inrBalance: number;
  usdtBalance: number;
  naviTokenBalance: number;
};

type BankAccount = {
  id: string;
  payoutType: "BANK" | "UPI";
  accountHolder: string | null;
  bankName: string | null;
  accountNumberMasked: string | null;
  ifsc: string | null;
  upiPlatform: string | null;
  upiName: string | null;
  upiId: string | null;
  isDefault: boolean;
};

type Deposit = {
  id: string;
  reference: string;
  amountUsdt: number;
  expectedInr: number;
  status: string;
  createdAt: string;
};

type Withdrawal = {
  id: string;
  reference: string;
  amountInr: number;
  netAmountInr: number;
  status: string;
  requestedAt: string;
};

const defaultWallet: Wallet = {
  inrBalance: 0,
  usdtBalance: 0,
  naviTokenBalance: 0,
};

const BankIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const DownloadIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 4v12M8 12l4 4 4-4M4 20h16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const UploadIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 20V8M8 12l4-4 4 4M4 4h16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const GiftIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const UsersIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const HeadphonesIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1v-6h3v4zM3 19a2 2 0 0 0 2 2h1v-6H3v4z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LogoutIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function formatInr(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

function uid(id: string) {
  return `SP${id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export default function ProfileContent() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(apiClient.getCachedUser());
  const [wallet, setWallet] = useState<Wallet>(defaultWallet);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [supportLink, setSupportLink] = useState({
    url: "mailto:support@navipay.com",
    label: "support@navipay.com",
  });
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setMessage(null);

    const [meRes, walletRes, accountsRes, depositsRes, withdrawalsRes, configRes] = await Promise.all([
      apiClient.me(),
      apiClient.getWallet(),
      apiClient.listBankAccounts(),
      apiClient.listDeposits(),
      apiClient.listWithdrawals(),
      apiClient.getDepositConfig(),
    ]);

    if (meRes.success) {
      setUser(meRes.data);
      setFullName(meRes.data.fullName);
    }
    if (walletRes.success) setWallet(walletRes.data);
    if (accountsRes.success) setAccounts(accountsRes.data);
    if (depositsRes.success) setDeposits(depositsRes.data);
    if (withdrawalsRes.success) setWithdrawals(withdrawalsRes.data);
    if (configRes.success) {
      setSupportLink({
        url: configRes.data.supportUrl ?? "mailto:support@navipay.com",
        label: configRes.data.supportLabel ?? "support@navipay.com",
      });
    }

    if (!meRes.success) {
      setMessage({ type: "error", text: meRes.error?.message ?? "Please login again." });
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadProfile();
    }, 0);
    return () => window.clearTimeout(id);
  }, [loadProfile]);

  const stats = useMemo(() => {
    const confirmedDeposits = deposits.filter((deposit) => deposit.status === "CONFIRMED");
    const activeWithdrawals = withdrawals.filter((withdrawal) =>
      ["PENDING", "PROCESSING"].includes(withdrawal.status)
    );

    return {
      depositTotal: confirmedDeposits.reduce((sum, deposit) => sum + deposit.expectedInr, 0),
      withdrawalTotal: withdrawals
        .filter((withdrawal) => withdrawal.status === "COMPLETED")
        .reduce((sum, withdrawal) => sum + withdrawal.netAmountInr, 0),
      pendingWithdrawals: activeWithdrawals.length,
      defaultAccount: accounts.find((account) => account.isDefault) ?? accounts[0],
    };
  }, [accounts, deposits, withdrawals]);

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);

    const res = await apiClient.updateProfile({
      fullName,
      avatarSeed: fullName,
    });

    if (res.success) {
      setUser(res.data);
      setMessage({ type: "success", text: "Profile updated." });
    } else {
      setMessage({ type: "error", text: res.error?.message ?? "Unable to update profile." });
    }

    setSaving(false);
  }

  async function handleLogout() {
    await apiClient.logout();
    router.replace("/login");
  }

  const displayName = user?.fullName || "User";
  const referralCode = user ? `NAVI${user.id.replace(/-/g, "").slice(0, 6).toUpperCase()}` : "NAVIUSER";
  const activity = [
    ...deposits.slice(0, 3).map((deposit) => ({
      id: deposit.id,
      title: `Deposit ${deposit.reference}`,
      amount: `${formatNumber(deposit.amountUsdt)} USDT`,
      status: deposit.status,
      date: deposit.createdAt,
    })),
    ...withdrawals.slice(0, 3).map((withdrawal) => ({
      id: withdrawal.id,
      title: `Withdrawal ${withdrawal.reference}`,
      amount: formatInr(withdrawal.netAmountInr),
      status: withdrawal.status,
      date: withdrawal.requestedAt,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 4);

  return (
    <div className="profile-page">
      <section className="profile-hero" />

      <div className="profile-container">
        {message ? <div className={`profile-message ${message.type}`}>{message.text}</div> : null}

        <div className="profile-user-card">
          <div className="profile-user-header">
            <div className="profile-avatar-wrap">
              <span className="profile-avatar-initials">{initials(displayName)}</span>
            </div>
            <div className="profile-user-info">
              <h2>{loading ? "Loading profile..." : displayName}</h2>
              <p>{user?.email ?? "Signed in account"}</p>
              <span className="profile-uid">UID: {user ? uid(user.id) : "..."}</span>
            </div>
            <div className="profile-status-stack">
              <span className={user?.isVerified ? "profile-status verified" : "profile-status"}>
                {user?.isVerified ? "Verified" : "Unverified"}
              </span>
              {user?.role === "ADMIN" ? <span className="profile-status admin">Admin</span> : null}
            </div>
          </div>

          <div className="profile-balances">
            <div className="profile-balance-item">
              <span className="profile-balance-label">INR WALLET</span>
              <strong className="profile-balance-value">{formatInr(wallet.inrBalance)}</strong>
            </div>
            <div className="profile-balance-item">
              <span className="profile-balance-label">USDT</span>
              <strong className="profile-balance-value">{formatNumber(wallet.usdtBalance)}</strong>
            </div>
            <div className="profile-balance-item">
              <span className="profile-balance-label">NAVITOKENS</span>
              <strong className="profile-balance-value">{formatNumber(wallet.naviTokenBalance)} PT</strong>
            </div>
          </div>
        </div>

        <form className="profile-edit-card home-panel" onSubmit={handleProfileSave}>
          <div>
            <span className="profile-section-kicker section-eyebrow">ACCOUNT DETAILS</span>
            <h3>Profile name</h3>
          </div>
          <div className="profile-edit-row">
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Enter your full name"
              minLength={2}
              maxLength={80}
              required
            />
            <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
          </div>
        </form>

        <div className="profile-grid">
          <button className="profile-action-card" type="button">
            <div className="profile-action-icon bg-purple"><BankIcon /></div>
            <span>Bank Accounts</span>
            <small>{accounts.length} linked</small>
          </button>

          <Link href="/deposit" className="profile-action-card">
            <div className="profile-action-icon bg-green"><DownloadIcon /></div>
            <span>Deposit History</span>
            <small>{formatInr(stats.depositTotal)} confirmed</small>
          </Link>

          <Link href="/withdraw" className="profile-action-card">
            <div className="profile-action-icon bg-orange"><UploadIcon /></div>
            <span>Withdrawals</span>
            <small>{stats.pendingWithdrawals} active requests</small>
          </Link>

          <button className="profile-action-card" type="button">
            <div className="profile-action-icon bg-pink"><GiftIcon /></div>
            <span>Refer & Earn</span>
            <small>{referralCode}</small>
          </button>

          <button className="profile-action-card" type="button">
            <div className="profile-action-icon bg-purple-dark"><UsersIcon /></div>
            <span>Team & Earnings</span>
            <small>{formatInr(0)} earned</small>
          </button>

          <a className="profile-action-card" href={supportLink.url} target="_blank" rel="noreferrer">
            <div className="profile-action-icon bg-blue"><HeadphonesIcon /></div>
            <span>Help Center</span>
            <small>{supportLink.label}</small>
          </a>
        </div>

        <div className="profile-details-grid">
          <section className="profile-panel home-panel">
            <div className="profile-panel-heading">
              <span className="profile-section-kicker section-eyebrow">PAYOUT ACCOUNT</span>
              <h3>Default payout</h3>
            </div>
            {stats.defaultAccount ? (
              <div className="profile-bank-box">
                <strong>{stats.defaultAccount.payoutType === "UPI" ? `${stats.defaultAccount.upiPlatform} UPI` : stats.defaultAccount.bankName}</strong>
                <span>{stats.defaultAccount.payoutType === "UPI" ? stats.defaultAccount.upiName : stats.defaultAccount.accountHolder}</span>
                <small>
                  {stats.defaultAccount.payoutType === "UPI"
                    ? stats.defaultAccount.upiId
                    : `${stats.defaultAccount.accountNumberMasked} · ${stats.defaultAccount.ifsc}`}
                </small>
              </div>
            ) : (
              <div className="profile-empty-box">
                <strong>No payout account linked</strong>
                <span>Add bank or UPI details from the withdrawal page before requesting payout.</span>
              </div>
            )}
          </section>

          <section className="profile-panel home-panel">
            <div className="profile-panel-heading">
              <span className="profile-section-kicker section-eyebrow">RECENT ACTIVITY</span>
              <h3>Latest movement</h3>
            </div>
            {activity.length > 0 ? (
              <div className="profile-activity-list">
                {activity.map((item) => (
                  <div className="profile-activity-row" key={item.id}>
                    <div>
                      <strong>{item.title}</strong>
                      <small>{formatDate(item.date)}</small>
                    </div>
                    <div>
                      <span>{item.amount}</span>
                      <small>{item.status}</small>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="profile-empty-box">
                <strong>No activity yet</strong>
                <span>Your deposits and withdrawals will appear here.</span>
              </div>
            )}
          </section>
        </div>

        <button className="profile-signout-btn" type="button" onClick={handleLogout}>
          <LogoutIcon />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
