"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api-client";

type AdminSection = "dashboard" | "users" | "deposits" | "withdrawals" | "transactions" | "settings";

type Overview = {
  users: number;
  deposits: number;
  withdrawals: number;
  pendingDeposits: number;
  pendingWithdrawals: number;
  suspendedUsers: number;
  walletTotals: { inrBalance: number; usdtBalance: number; naviTokenBalance: number };
};

type AdminUser = {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
  isVerified: boolean;
  isSuspended: boolean;
  createdAt: string;
  wallet: { inrBalance: number; usdtBalance: number; naviTokenBalance: number };
  counts: { deposits: number; withdrawals: number; bankAccounts: number; sessions: number };
};

type AdminDeposit = {
  id: string;
  reference: string;
  userEmail: string;
  amountUsdt: number;
  expectedInr: number;
  plan: string;
  network: string;
  status: string;
  txHash: string | null;
  createdAt: string;
};

type AdminWithdrawal = {
  id: string;
  reference: string;
  userEmail: string;
  walletType: string;
  withdrawalType: string;
  netAmountInr: number;
  status: string;
  requestedAt: string;
  bankAccount: {
    payoutType: "BANK" | "UPI";
    accountHolder: string | null;
    bankName: string | null;
    accountNumberMasked: string | null;
    ifsc: string | null;
    upiPlatform: string | null;
    upiName: string | null;
    upiId: string | null;
  };
};

type AdminTransaction = {
  id: string;
  type: string;
  userEmail: string;
  reference: string;
  amount: number;
  assetAmount: string;
  status: string;
  proof: string | null;
  createdAt: string;
};

const emptyOverview: Overview = {
  users: 0,
  deposits: 0,
  withdrawals: 0,
  pendingDeposits: 0,
  pendingWithdrawals: 0,
  suspendedUsers: 0,
  walletTotals: { inrBalance: 0, usdtBalance: 0, naviTokenBalance: 0 },
};

const sections: Array<{ id: AdminSection; label: string; detail: string }> = [
  { id: "dashboard", label: "Dashboard", detail: "Overview" },
  { id: "users", label: "User Management", detail: "Accounts & wallets" },
  { id: "deposits", label: "Deposit Requests", detail: "TxID proof" },
  { id: "withdrawals", label: "Withdrawal Requests", detail: "Bank payouts" },
  { id: "transactions", label: "Transactions", detail: "All movement" },
  { id: "settings", label: "Site Settings", detail: "QR & banner" },
];

function formatInr(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function AdminPanel() {
  const router = useRouter();
  const [section, setSection] = useState<AdminSection>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<Overview>(emptyOverview);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [deposits, setDeposits] = useState<AdminDeposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<AdminWithdrawal[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [query, setQuery] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [homeBannerDataUrl, setHomeBannerDataUrl] = useState<string | null>(null);
  const [supportDraft, setSupportDraft] = useState({
    supportUrl: "mailto:support@navipay.com",
    supportLabel: "support@navipay.com",
  });
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [walletDrafts, setWalletDrafts] = useState<Record<string, { inr: string; usdt: string; token: string }>>({});

  const currentSection = sections.find((item) => item.id === section) ?? sections[0];
  const adminCount = useMemo(() => users.filter((user) => user.role === "ADMIN").length, [users]);

  const loadAdminData = useCallback(async (search = "") => {
    setLoading(true);
    setAccessDenied(false);
    setMessage(null);

    const [overviewRes, usersRes, depositsRes, withdrawalsRes, transactionsRes, settingsRes] = await Promise.all([
      apiClient.getAdminOverview(),
      apiClient.listAdminUsers(search),
      apiClient.listAdminDeposits(),
      apiClient.listAdminWithdrawals(),
      apiClient.listAdminTransactions(),
      apiClient.getAdminSettings(),
    ]);

    if (overviewRes.success) setOverview(overviewRes.data);
    if (usersRes.success) {
      setUsers(usersRes.data);
      setWalletDrafts(
        Object.fromEntries(
          usersRes.data.map((user: AdminUser) => [
            user.id,
            {
              inr: String(user.wallet.inrBalance),
              usdt: String(user.wallet.usdtBalance),
              token: String(user.wallet.naviTokenBalance),
            },
          ])
        )
      );
    }
    if (depositsRes.success) setDeposits(depositsRes.data);
    if (withdrawalsRes.success) setWithdrawals(withdrawalsRes.data);
    if (transactionsRes.success) setTransactions(transactionsRes.data);
    if (settingsRes.success) {
      setQrDataUrl(settingsRes.data.depositQrDataUrl ?? null);
      setHomeBannerDataUrl(settingsRes.data.homeBannerDataUrl ?? null);
      setSupportDraft({
        supportUrl: settingsRes.data.supportUrl ?? "mailto:support@navipay.com",
        supportLabel: settingsRes.data.supportLabel ?? "support@navipay.com",
      });
    }

    if (!overviewRes.success) {
      setAccessDenied(["FORBIDDEN", "UNAUTHORIZED"].includes(overviewRes.error?.code));
      setMessage({ type: "error", text: overviewRes.error?.message ?? "Login with an ADMIN account." });
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => void loadAdminData(), 0);
    return () => window.clearTimeout(id);
  }, [loadAdminData]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadAdminData(query);
  }

  async function updateUser(user: AdminUser, patch: { role?: "USER" | "ADMIN"; isVerified?: boolean; isSuspended?: boolean }) {
    setSavingId(user.id);
    const res = await apiClient.updateAdminUser(user.id, patch);
    if (res.success) {
      setUsers((current) => current.map((item) => (item.id === user.id ? res.data : item)));
      setMessage({ type: "success", text: `${user.email} updated.` });
      void refreshOverview();
    } else {
      setMessage({ type: "error", text: res.error?.message ?? "Unable to update user." });
    }
    setSavingId("");
  }

  async function saveWallet(user: AdminUser) {
    const draft = walletDrafts[user.id];
    setSavingId(user.id);
    const res = await apiClient.updateAdminWallet(user.id, {
      inrBalance: Number(draft?.inr ?? 0),
      usdtBalance: Number(draft?.usdt ?? 0),
      naviTokenBalance: Number(draft?.token ?? 0),
    });

    if (res.success) {
      setUsers((current) => current.map((item) => (item.id === user.id ? { ...item, wallet: res.data } : item)));
      setMessage({ type: "success", text: `${user.email} wallet updated.` });
      void refreshOverview();
    } else {
      setMessage({ type: "error", text: res.error?.message ?? "Unable to update wallet." });
    }
    setSavingId("");
  }

  async function adjustWallet(user: AdminUser, wallet: "inr" | "usdt" | "token", direction: "credit" | "debit") {
    const rawAmount = window.prompt(`${direction === "credit" ? "Credit" : "Debit"} ${wallet.toUpperCase()} amount`);
    if (!rawAmount) return;
    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage({ type: "error", text: "Enter a valid positive amount." });
      return;
    }

    const reason = window.prompt("Reason for this wallet adjustment");
    if (!reason) return;

    setSavingId(user.id);
    const res = await apiClient.adjustAdminWallet(user.id, {
      wallet,
      amount: direction === "credit" ? amount : -amount,
      reason,
    });

    if (res.success) {
      setUsers((current) => current.map((item) => (item.id === user.id ? { ...item, wallet: res.data } : item)));
      setWalletDrafts((current) => ({
        ...current,
        [user.id]: { inr: String(res.data.inrBalance), usdt: String(res.data.usdtBalance), token: String(res.data.naviTokenBalance) },
      }));
      setMessage({ type: "success", text: `${wallet.toUpperCase()} ${direction} saved for ${user.email}.` });
      void loadTransactions();
      void refreshOverview();
    } else {
      setMessage({ type: "error", text: res.error?.message ?? "Unable to adjust wallet." });
    }
    setSavingId("");
  }

  async function loadTransactions() {
    const res = await apiClient.listAdminTransactions();
    if (res.success) setTransactions(res.data);
  }

  async function refreshOverview() {
    const res = await apiClient.getAdminOverview();
    if (res.success) setOverview(res.data);
  }

  async function confirmDeposit(deposit: AdminDeposit) {
    setSavingId(deposit.id);
    const res = await apiClient.adminConfirmDeposit(deposit.id, deposit.txHash ?? undefined);
    if (res.success) {
      setDeposits((current) => current.map((item) => (item.id === deposit.id ? { ...item, status: "CONFIRMED" } : item)));
      setMessage({ type: "success", text: `${deposit.reference} confirmed and wallet credited.` });
      void refreshOverview();
      void loadTransactions();
    } else {
      setMessage({ type: "error", text: res.error?.message ?? "Unable to confirm deposit." });
    }
    setSavingId("");
  }

  async function updateWithdrawal(withdrawal: AdminWithdrawal, status: "PROCESSING" | "COMPLETED" | "REJECTED") {
    const rejectionReason = status === "REJECTED" ? window.prompt("Reason for rejection") ?? "" : undefined;
    if (status === "REJECTED" && !rejectionReason) return;

    setSavingId(withdrawal.id);
    const res = await apiClient.adminUpdateWithdrawal(withdrawal.id, { status, rejectionReason });
    if (res.success) {
      setWithdrawals((current) => current.map((item) => (item.id === withdrawal.id ? { ...item, status } : item)));
      setMessage({ type: "success", text: `${withdrawal.reference} moved to ${status}.` });
      void refreshOverview();
      void loadTransactions();
    } else {
      setMessage({ type: "error", text: res.error?.message ?? "Unable to update withdrawal." });
    }
    setSavingId("");
  }

  async function handleQrUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const result = String(reader.result);
      const res = await apiClient.updateDepositQr(result);
      if (res.success) {
        setQrDataUrl(res.data.depositQrDataUrl);
        setMessage({ type: "success", text: "Deposit QR updated for all users." });
      } else {
        setMessage({ type: "error", text: res.error?.message ?? "Unable to upload QR." });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleBannerUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const result = await imageFileToDataUrl(file, {
        maxWidth: 1600,
        maxHeight: 700,
        quality: 0.82,
      });
      const res = await apiClient.updateHomeBanner(result);
      if (res.success) {
        setHomeBannerDataUrl(res.data.homeBannerDataUrl);
        setMessage({ type: "success", text: "Home banner updated for all users." });
      } else {
        setMessage({ type: "error", text: res.error?.message ?? "Unable to upload banner." });
      }
    } catch {
      setMessage({ type: "error", text: "Unable to read this image. Please choose a PNG, JPG, or WebP file." });
    } finally {
      event.target.value = "";
    }
  }

  async function handleLogout() {
    await apiClient.logout();
    router.replace("/login");
  }

  async function handleSupportSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingId("support-link");
    const res = await apiClient.updateSupportLink(supportDraft);
    if (res.success) {
      setSupportDraft({
        supportUrl: res.data.supportUrl,
        supportLabel: res.data.supportLabel,
      });
      setMessage({ type: "success", text: "Support redirect updated for users." });
    } else {
      setMessage({ type: "error", text: res.error?.message ?? "Unable to update support link." });
    }
    setSavingId("");
  }

  if (accessDenied) {
    return (
      <div className="admin-page admin-page-locked">
        <section className="admin-access-card">
          <span className="admin-access-mark">N</span>
          <span className="admin-eyebrow">SECURE ADMIN AREA</span>
          <h1>Admin access only</h1>
          <p>This control center is hidden from regular users and requires an ADMIN account.</p>
          <div className="admin-credential-box">
            <span>Admin login</span>
            <strong>admin@navipay.local</strong>
            <small>Password: NaviAdmin@2026!</small>
          </div>
          <Link href="/login" className="admin-login-link">Login as admin</Link>
        </section>
      </div>
    );
  }

  return (
    <div className={`admin-app-shell ${sidebarOpen ? "sidebar-open" : ""}`}>
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <span className="dashboard-logo-mark">N</span>
          <div><strong>NaviPay</strong><small>Admin</small></div>
        </div>
        <nav className="admin-side-nav" aria-label="Admin navigation">
          {sections.map((item) => (
            <button
              key={item.id}
              type="button"
              className={section === item.id ? "active" : ""}
              onClick={() => {
                setSection(item.id);
                setSidebarOpen(false);
              }}
            >
              <span>{item.label}</span>
              <small>{item.detail}</small>
            </button>
          ))}
        </nav>
        <button type="button" className="admin-sidebar-logout" onClick={handleLogout}>
          Log out
        </button>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="admin-hamburger" onClick={() => setSidebarOpen((value) => !value)} aria-label="Toggle admin menu">
            <span /><span /><span />
          </button>
          <div>
            <span className="admin-eyebrow">ADMIN CONTROL CENTER</span>
            <h1>{currentSection.label}</h1>
          </div>
          <button type="button" className="admin-refresh" onClick={() => loadAdminData(query)} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </header>

        {message ? <div className={`admin-message ${message.type}`}>{message.text}</div> : null}

        {section === "dashboard" ? (
          <>
            <section className="admin-stats admin-stats-dashboard">
              <article><span>Total Users</span><strong>{overview.users}</strong><small>{adminCount} admins · {overview.suspendedUsers} suspended</small></article>
              <article><span>Total Balance</span><strong>{formatInr(overview.walletTotals.inrBalance)}</strong><small>{formatNumber(overview.walletTotals.usdtBalance)} USDT · {formatNumber(overview.walletTotals.naviTokenBalance)} PT</small></article>
              <article><span>Deposit Requests</span><strong>{overview.pendingDeposits}</strong><small>{overview.deposits} total deposits</small></article>
              <article><span>Withdrawal Requests</span><strong>{overview.pendingWithdrawals}</strong><small>{overview.withdrawals} total withdrawals</small></article>
            </section>
            <section className="admin-panel">
              <div className="admin-panel-title"><strong>Latest Transactions</strong><small>Deposit, withdrawal, manual and bonus movement</small></div>
              <TransactionRows transactions={transactions.slice(0, 8)} />
            </section>
          </>
        ) : null}

        {section === "users" ? (
          <section className="admin-panel">
            <div className="admin-toolbar">
              <div className="admin-panel-title"><strong>User Management</strong><small>Roles, suspension, verification and balances</small></div>
              <form className="admin-search" onSubmit={handleSearch}>
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search users" />
                <button type="submit">Search</button>
              </form>
            </div>
            <div className="admin-table">
              {users.map((user) => {
                const draft = walletDrafts[user.id] ?? { inr: "0", usdt: "0", token: "0" };
                return (
                  <article className="admin-user-row" key={user.id}>
                    <div className="admin-user-main">
                      <strong>{user.email}</strong>
                      <small>{user.id} · Joined {formatDate(user.createdAt)}</small>
                      <div className="admin-user-badges">
                        <span className={user.role === "ADMIN" ? "admin-badge admin" : "admin-badge"}>{user.role}</span>
                        <span className={user.isVerified ? "admin-badge verified" : "admin-badge muted"}>{user.isVerified ? "Verified" : "Unverified"}</span>
                        <span className={user.isSuspended ? "admin-badge danger" : "admin-badge muted"}>{user.isSuspended ? "Suspended" : "Active"}</span>
                        <span className="admin-badge muted">{user.counts.bankAccounts} banks</span>
                      </div>
                    </div>
                    <div className="admin-wallet-edit">
                      <label>INR<input value={draft.inr} onChange={(event) => setWalletDrafts({ ...walletDrafts, [user.id]: { ...draft, inr: event.target.value } })} /></label>
                      <label>USDT<input value={draft.usdt} onChange={(event) => setWalletDrafts({ ...walletDrafts, [user.id]: { ...draft, usdt: event.target.value } })} /></label>
                      <label>PT<input value={draft.token} onChange={(event) => setWalletDrafts({ ...walletDrafts, [user.id]: { ...draft, token: event.target.value } })} /></label>
                      <button type="button" onClick={() => saveWallet(user)} disabled={savingId === user.id}>Save Wallet</button>
                      <div className="admin-wallet-adjust">
                        <button type="button" onClick={() => adjustWallet(user, "inr", "credit")}>+ INR</button>
                        <button type="button" onClick={() => adjustWallet(user, "inr", "debit")}>- INR</button>
                        <button type="button" onClick={() => adjustWallet(user, "usdt", "credit")}>+ USDT</button>
                        <button type="button" onClick={() => adjustWallet(user, "token", "credit")}>+ PT</button>
                      </div>
                    </div>
                    <div className="admin-row-actions">
                      <button type="button" onClick={() => updateUser(user, { isVerified: !user.isVerified })}>{user.isVerified ? "Unverify" : "Verify"}</button>
                      <button type="button" onClick={() => updateUser(user, { role: user.role === "ADMIN" ? "USER" : "ADMIN" })}>{user.role === "ADMIN" ? "Make User" : "Make Admin"}</button>
                      <button type="button" onClick={() => updateUser(user, { isSuspended: !user.isSuspended })}>{user.isSuspended ? "Unsuspend" : "Suspend"}</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {section === "deposits" ? (
          <section className="admin-panel">
            <div className="admin-panel-title"><strong>Deposit Requests</strong><small>Review amount, network, address proof and submitted TxID</small></div>
            <div className="admin-table">
              {deposits.map((deposit) => (
                <article className="admin-record-row admin-deposit-row" key={deposit.id}>
                  <div><strong>{deposit.reference}</strong><small>{deposit.userEmail} · {deposit.network} · {formatDate(deposit.createdAt)}</small></div>
                  <div className="admin-record-amount"><strong>{formatNumber(deposit.amountUsdt)} USDT</strong><small>{formatInr(deposit.expectedInr)}</small></div>
                  <div className="admin-proof-box"><span>TxID Proof</span><strong>{deposit.txHash || "Not submitted"}</strong></div>
                  <span className={`admin-status ${deposit.status.toLowerCase()}`}>{deposit.status}</span>
                  <button type="button" onClick={() => confirmDeposit(deposit)} disabled={savingId === deposit.id || deposit.status === "CONFIRMED"}>Confirm</button>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {section === "withdrawals" ? (
          <section className="admin-panel">
            <div className="admin-panel-title"><strong>Withdrawal Requests</strong><small>Full account and bank details for payouts</small></div>
            <div className="admin-table">
              {withdrawals.map((withdrawal) => (
                <article className="admin-record-row admin-withdraw-row" key={withdrawal.id}>
                  <div><strong>{withdrawal.reference}</strong><small>{withdrawal.userEmail} · {formatDate(withdrawal.requestedAt)}</small></div>
                  <div className="admin-record-amount"><strong>{formatInr(withdrawal.netAmountInr)}</strong><small>{withdrawal.walletType} · {withdrawal.withdrawalType}</small></div>
                  <div className="admin-proof-box">
                    <span>{withdrawal.bankAccount.payoutType === "UPI" ? "UPI Account" : "Bank Account"}</span>
                    {withdrawal.bankAccount.payoutType === "UPI" ? (
                      <>
                        <strong>{withdrawal.bankAccount.upiPlatform} · {withdrawal.bankAccount.upiId}</strong>
                        <small>{withdrawal.bankAccount.upiName}</small>
                      </>
                    ) : (
                      <>
                        <strong>{withdrawal.bankAccount.bankName} · {withdrawal.bankAccount.accountNumberMasked}</strong>
                        <small>{withdrawal.bankAccount.accountHolder} · {withdrawal.bankAccount.ifsc}</small>
                      </>
                    )}
                  </div>
                  <span className={`admin-status ${withdrawal.status.toLowerCase()}`}>{withdrawal.status}</span>
                  <div className="admin-row-actions compact">
                    <button type="button" onClick={() => updateWithdrawal(withdrawal, "PROCESSING")} disabled={withdrawal.status !== "PENDING"}>Process</button>
                    <button type="button" onClick={() => updateWithdrawal(withdrawal, "COMPLETED")} disabled={["COMPLETED", "REJECTED"].includes(withdrawal.status)}>Complete</button>
                    <button type="button" onClick={() => updateWithdrawal(withdrawal, "REJECTED")} disabled={["COMPLETED", "REJECTED"].includes(withdrawal.status)}>Reject</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {section === "transactions" ? (
          <section className="admin-panel">
            <div className="admin-panel-title"><strong>Transactions</strong><small>Deposits, withdrawals, bonus and manual wallet entries</small></div>
            <TransactionRows transactions={transactions} />
          </section>
        ) : null}

        {section === "settings" ? (
          <section className="admin-settings-grid">
            <div className="admin-panel admin-qr-panel">
              <div className="admin-panel-title"><strong>Deposit Payment QR</strong><small>Upload the QR users will scan on the deposit payment screen</small></div>
              <label className="admin-upload-box">
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleQrUpload} />
                <span>Upload QR image</span>
                <small>PNG, JPG or WebP. This QR shows to all users.</small>
              </label>
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrDataUrl} alt="Current deposit QR" className="admin-qr-preview" />
              ) : (
                <div className="admin-empty-state">No custom QR uploaded yet.</div>
              )}
            </div>
            <div className="admin-panel admin-qr-panel">
              <div className="admin-panel-title"><strong>Home Banner</strong><small>Upload the banner image users will see on the home page</small></div>
              <label className="admin-upload-box">
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleBannerUpload} />
                <span>Upload banner image</span>
                <small>Wide PNG, JPG or WebP. This banner shows to all users.</small>
              </label>
              {homeBannerDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={homeBannerDataUrl} alt="Current home banner" className="admin-banner-preview" />
              ) : (
                <div className="admin-empty-state">No custom home banner uploaded yet.</div>
              )}
            </div>
            <form className="admin-panel admin-settings-form" onSubmit={handleSupportSave}>
              <div className="admin-panel-title"><strong>Help Center Redirect</strong><small>Choose where the profile Help Center card sends users</small></div>
              <div className="admin-setting-fields">
                <label>
                  Redirect link
                  <input
                    value={supportDraft.supportUrl}
                    onChange={(event) => setSupportDraft({ ...supportDraft, supportUrl: event.target.value })}
                    placeholder="https://wa.me/919999999999 or https://t.me/navipay"
                    required
                  />
                </label>
                <label>
                  Display label
                  <input
                    value={supportDraft.supportLabel}
                    onChange={(event) => setSupportDraft({ ...supportDraft, supportLabel: event.target.value })}
                    placeholder="WhatsApp Support"
                    required
                  />
                </label>
                <button type="submit" disabled={savingId === "support-link"}>
                  {savingId === "support-link" ? "Saving..." : "Save support link"}
                </button>
              </div>
            </form>
          </section>
        ) : null}
      </main>
    </div>
  );
}

function imageFileToDataUrl(
  file: File,
  options: { maxWidth: number; maxHeight: number; quality: number }
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Invalid image"));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read image"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("Unable to load image"));
      image.onload = () => {
        const scale = Math.min(options.maxWidth / image.width, options.maxHeight / image.height, 1);
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Canvas unavailable"));
          return;
        }

        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", options.quality));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function TransactionRows({ transactions }: { transactions: AdminTransaction[] }) {
  return (
    <div className="admin-table">
      {transactions.map((tx) => (
        <article className="admin-record-row admin-transaction-row" key={tx.id}>
          <div><strong>{tx.reference}</strong><small>{tx.userEmail} · {formatDate(tx.createdAt)}</small></div>
          <span className="admin-badge">{tx.type}</span>
          <div className="admin-record-amount"><strong>{formatInr(Math.abs(tx.amount))}</strong><small>{tx.assetAmount}</small></div>
          <span className={`admin-status ${tx.status.toLowerCase()}`}>{tx.status}</span>
          <div className="admin-proof-box"><span>Proof / note</span><strong>{tx.proof || "No proof"}</strong></div>
        </article>
      ))}
    </div>
  );
}
