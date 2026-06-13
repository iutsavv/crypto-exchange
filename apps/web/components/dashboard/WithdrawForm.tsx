"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api-client";

type WalletTab = "inr" | "token";
type WithdrawalType = "standard" | "cdm";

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

type Withdrawal = {
  id: string;
  reference: string;
  walletType: WalletTab;
  withdrawalTypeLabel: string;
  amountInr: number;
  tokenAmount: number | null;
  netAmountInr: number;
  status: string;
  requestedAt: string;
  bankAccount: BankAccount | null;
};

type WithdrawalConfig = {
  rates: Record<WithdrawalType, { label: string; rateInr: number; processingWindow: string }>;
  minAmountInr: number;
  maxAmountInr: number;
  feeInr: number;
};

const defaultWallet: Wallet = {
  inrBalance: 0,
  usdtBalance: 0,
  naviTokenBalance: 0,
};

const defaultConfig: WithdrawalConfig = {
  rates: {
    standard: { label: "Standard", rateInr: 95.69, processingWindow: "2-24 business hours" },
    cdm: { label: "CDM Withdrawal", rateInr: 95.69, processingWindow: "Same business day" },
  },
  minAmountInr: 500,
  maxAmountInr: 1000000,
  feeInr: 0,
};

const WalletEmoji = () => (
  <span style={{ fontSize: 18 }} aria-hidden="true">₹</span>
);

const TokenEmoji = () => (
  <span style={{ fontSize: 18 }} aria-hidden="true">PT</span>
);

const BankIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h14m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PlusCircleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 8v8m-4-4h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const InfoIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 16v-4m0-4h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ClockIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="currentColor" />
    <path d="M12 6v6l4 2" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2s-7 3-7 9v5l7 4 7-4v-5c0-6-7-9-7-9Z" fill="currentColor" />
    <path d="m9 12 2 2 4-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 4,
  }).format(value);
}

export default function WithdrawForm() {
  const [walletTab, setWalletTab] = useState<WalletTab>("inr");
  const [withdrawType, setWithdrawType] = useState<WithdrawalType>("standard");
  const [amount, setAmount] = useState("500");
  const [wallet, setWallet] = useState<Wallet>(defaultWallet);
  const [config, setConfig] = useState<WithdrawalConfig>(defaultConfig);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [payoutType, setPayoutType] = useState<"BANK" | "UPI">("BANK");
  const [accountForm, setAccountForm] = useState({
    accountHolder: "",
    bankName: "",
    accountNumber: "",
    ifsc: "",
    upiPlatform: "",
    upiName: "",
    upiId: "",
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingAccount, setSavingAccount] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const rate = config.rates[withdrawType]?.rateInr ?? 95.69;
  const numAmount = Number.parseFloat(amount) || 0;
  const tokenEquivalent = numAmount > 0 ? numAmount / rate : 0;
  const selectedBalance = walletTab === "inr" ? wallet.inrBalance : wallet.naviTokenBalance * rate;
  const hasEnoughBalance = numAmount > 0 && selectedBalance >= numAmount;
  const canSubmit =
    !submitting &&
    selectedAccountId.length > 0 &&
    numAmount >= config.minAmountInr &&
    numAmount <= config.maxAmountInr &&
    hasEnoughBalance;

  const selectedAccount = useMemo(
    () => accounts.find((account) => account.id === selectedAccountId),
    [accounts, selectedAccountId]
  );

  useEffect(() => {
    void loadWithdrawalData();
  }, []);

  async function loadWithdrawalData() {
    setLoading(true);
    setMessage(null);

    const [configRes, walletRes, accountsRes, withdrawalsRes] = await Promise.all([
      apiClient.getWithdrawalConfig(),
      apiClient.getWallet(),
      apiClient.listBankAccounts(),
      apiClient.listWithdrawals(),
    ]);

    if (configRes.success) {
      setConfig(configRes.data);
    }

    if (walletRes.success) {
      setWallet(walletRes.data);
    }

    if (accountsRes.success) {
      setAccounts(accountsRes.data);
      const defaultAccount =
        accountsRes.data.find((account: BankAccount) => account.isDefault) ?? accountsRes.data[0];
      setSelectedAccountId(defaultAccount?.id ?? "");
    }

    if (withdrawalsRes.success) {
      setWithdrawals(withdrawalsRes.data);
    }

    if (!walletRes.success || !accountsRes.success || !withdrawalsRes.success) {
      setMessage({
        type: "error",
        text: walletRes.error?.message ?? "Please login again to load withdrawal data.",
      });
    }

    setLoading(false);
  }

  async function handleCreateAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingAccount(true);
    setMessage(null);

    const res =
      payoutType === "UPI"
        ? await apiClient.createBankAccount({
            payoutType: "UPI",
            upiPlatform: accountForm.upiPlatform,
            upiName: accountForm.upiName,
            upiId: accountForm.upiId.toLowerCase(),
            isDefault: accounts.length === 0,
          })
        : await apiClient.createBankAccount({
            payoutType: "BANK",
            accountHolder: accountForm.accountHolder,
            bankName: accountForm.bankName,
            accountNumber: accountForm.accountNumber,
            ifsc: accountForm.ifsc.toUpperCase(),
            isDefault: accounts.length === 0,
          });

    if (res.success) {
      const nextAccounts = [res.data, ...accounts];
      setAccounts(nextAccounts);
      setSelectedAccountId(res.data.id);
      setShowAccountForm(false);
      setAccountForm({ accountHolder: "", bankName: "", accountNumber: "", ifsc: "", upiPlatform: "", upiName: "", upiId: "" });
      setMessage({ type: "success", text: `${payoutType === "UPI" ? "UPI" : "Bank"} account saved.` });
    } else {
      setMessage({
        type: "error",
        text: res.error?.message ?? "Unable to save bank account.",
      });
    }

    setSavingAccount(false);
  }

  async function handleWithdraw() {
    if (!canSubmit) {
      setMessage({ type: "error", text: "Enter a valid amount and select a payout account." });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    const res = await apiClient.createWithdrawal({
      walletType: walletTab,
      withdrawalType: withdrawType,
      bankAccountId: selectedAccountId,
      amountInr: numAmount,
    });

    if (res.success) {
      setWithdrawals([res.data, ...withdrawals]);
      setMessage({
        type: "success",
        text: `Withdrawal ${res.data.reference} created and balance deducted.`,
      });
      const walletRes = await apiClient.getWallet();
      if (walletRes.success) {
        setWallet(walletRes.data);
      }
    } else {
      setMessage({
        type: "error",
        text: res.error?.message ?? "Withdrawal failed. Please try again.",
      });
    }

    setSubmitting(false);
  }

  return (
    <div className="withdraw-page">
      <section className="withdraw-hero">
        <div className="withdraw-hero-orb withdraw-orb-1" />
        <div className="withdraw-hero-orb withdraw-orb-2" />
        <div className="withdraw-hero-container">
          <div className="withdraw-balance-grid">
            <button
              type="button"
              className={`withdraw-balance-card${walletTab === "inr" ? " active" : ""}`}
              onClick={() => setWalletTab("inr")}
            >
              <WalletEmoji />
              <span className="withdraw-balance-eyebrow">INR WALLET</span>
              <strong className="withdraw-balance-amount">{formatInr(wallet.inrBalance)}</strong>
              <span className="withdraw-balance-sub">Withdrawable</span>
            </button>
            <button
              type="button"
              className={`withdraw-balance-card${walletTab === "token" ? " active" : ""}`}
              onClick={() => setWalletTab("token")}
            >
              <TokenEmoji />
              <span className="withdraw-balance-eyebrow">NAVITOKENS</span>
              <strong className="withdraw-balance-amount">{formatNumber(wallet.naviTokenBalance)}</strong>
              <span className="withdraw-balance-sub">Value {formatInr(wallet.naviTokenBalance * rate)}</span>
            </button>
          </div>
        </div>
      </section>

      <div className="withdraw-container">
        <div className="withdraw-card">
          <div className="withdraw-card-title">
            <BankIcon />
            <h2>Withdraw Funds</h2>
          </div>

          {message ? (
            <div className={`withdraw-message ${message.type}`}>{message.text}</div>
          ) : null}

          <div className="withdraw-tabs">
            <button
              type="button"
              className={`withdraw-tab${walletTab === "inr" ? " active" : ""}`}
              onClick={() => setWalletTab("inr")}
            >
              INR Wallet
            </button>
            <button
              type="button"
              className={`withdraw-tab${walletTab === "token" ? " active" : ""}`}
              onClick={() => setWalletTab("token")}
            >
              NaviToken
            </button>
          </div>

          <div className="withdraw-field">
            <span className="withdraw-label">Withdrawal Type</span>
            <div className="withdraw-type-row">
              <button
                type="button"
                className={`withdraw-type-btn${withdrawType === "standard" ? " selected" : ""}`}
                onClick={() => setWithdrawType("standard")}
              >
                Standard
              </button>
              <button
                type="button"
                className={`withdraw-type-btn${withdrawType === "cdm" ? " selected" : ""}`}
                onClick={() => setWithdrawType("cdm")}
              >
                CDM Withdrawal
              </button>
            </div>
          </div>

          <div className="withdraw-field">
            <span className="withdraw-label">Enter Amount</span>
            <div className="withdraw-amount-wrap">
              <span className="withdraw-amount-prefix">₹</span>
              <input
                type="number"
                min={config.minAmountInr}
                max={config.maxAmountInr}
                className="withdraw-amount-input"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0"
              />
            </div>
            <div className="withdraw-amount-meta">
              <span className="withdraw-amount-min">Min: {formatInr(config.minAmountInr)}</span>
              <span className="withdraw-amount-equiv">
                {walletTab === "token"
                  ? `${formatNumber(tokenEquivalent)} PT @ ${rate}`
                  : `Available ${formatInr(wallet.inrBalance)}`}
              </span>
            </div>
            {numAmount > 0 && !hasEnoughBalance ? (
              <p className="withdraw-error-text">Insufficient {walletTab === "inr" ? "INR" : "NaviToken"} balance.</p>
            ) : null}
          </div>

          <div className="withdraw-field">
            <span className="withdraw-label">Transfer To</span>
            <div className="withdraw-account-box">
              {loading ? (
                <p>Loading accounts...</p>
              ) : accounts.length > 0 ? (
                <div className="withdraw-account-list">
                  {accounts.map((account) => (
                    <label
                      key={account.id}
                      className={`withdraw-account-option${selectedAccountId === account.id ? " selected" : ""}`}
                    >
                      <input
                        type="radio"
                        name="bankAccount"
                        value={account.id}
                        checked={selectedAccountId === account.id}
                        onChange={() => setSelectedAccountId(account.id)}
                      />
                      <span>
                        <strong>{account.payoutType === "UPI" ? `${account.upiPlatform} UPI` : account.bankName}</strong>
                        <small>
                          {account.payoutType === "UPI"
                            ? `${account.upiName} · ${account.upiId}`
                            : `${account.accountHolder} · ${account.accountNumberMasked} · ${account.ifsc}`}
                        </small>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <p>No accounts saved.</p>
              )}

              <button
                type="button"
                className="withdraw-add-account"
                onClick={() => setShowAccountForm((value) => !value)}
              >
                <PlusCircleIcon />
                <span>{showAccountForm ? "Cancel" : "Add Bank / UPI"}</span>
              </button>
            </div>
          </div>

          {showAccountForm ? (
            <form className="withdraw-account-form" onSubmit={handleCreateAccount}>
              <div className="withdraw-payout-tabs">
                <button type="button" className={payoutType === "BANK" ? "active" : ""} onClick={() => setPayoutType("BANK")}>
                  Bank
                </button>
                <button type="button" className={payoutType === "UPI" ? "active" : ""} onClick={() => setPayoutType("UPI")}>
                  UPI
                </button>
              </div>

              {payoutType === "UPI" ? (
                <>
                  <input
                    value={accountForm.upiPlatform}
                    onChange={(event) => setAccountForm({ ...accountForm, upiPlatform: event.target.value })}
                    placeholder="UPI platform, e.g. PhonePe"
                    required
                  />
                  <input
                    value={accountForm.upiName}
                    onChange={(event) => setAccountForm({ ...accountForm, upiName: event.target.value })}
                    placeholder="Name on UPI"
                    required
                  />
                  <input
                    value={accountForm.upiId}
                    onChange={(event) => setAccountForm({ ...accountForm, upiId: event.target.value.toLowerCase() })}
                    placeholder="UPI ID, e.g. name@upi"
                    required
                  />
                </>
              ) : (
                <>
                  <input
                    value={accountForm.accountHolder}
                    onChange={(event) => setAccountForm({ ...accountForm, accountHolder: event.target.value })}
                    placeholder="Account holder name"
                    required
                  />
                  <input
                    value={accountForm.bankName}
                    onChange={(event) => setAccountForm({ ...accountForm, bankName: event.target.value })}
                    placeholder="Bank name"
                    required
                  />
                  <input
                    value={accountForm.accountNumber}
                    onChange={(event) => setAccountForm({ ...accountForm, accountNumber: event.target.value })}
                    inputMode="numeric"
                    placeholder="Account number"
                    required
                  />
                  <input
                    value={accountForm.ifsc}
                    onChange={(event) => setAccountForm({ ...accountForm, ifsc: event.target.value.toUpperCase() })}
                    placeholder="IFSC code"
                    required
                  />
                </>
              )}
              <button type="submit" className="withdraw-save-account" disabled={savingAccount}>
                {savingAccount ? "Saving..." : "Save Account"}
              </button>
            </form>
          ) : null}

          <button type="button" className="withdraw-submit-btn" disabled={!canSubmit} onClick={handleWithdraw}>
            <span>{submitting ? "Creating Withdrawal..." : "Withdraw Funds"}</span>
            <ArrowRightIcon />
          </button>

          <div className="withdraw-info-bar">
            <span className="withdraw-info-dot"><InfoIcon /></span>
            <p>
              Minimum withdrawal is <strong>{formatInr(config.minAmountInr)}</strong>. The request is created as pending and the selected balance is deducted immediately.
            </p>
          </div>

          {selectedAccount ? (
            <div className="withdraw-selected-account">
              Sending to {selectedAccount.payoutType === "UPI"
                ? `${selectedAccount.upiPlatform} · ${selectedAccount.upiId}`
                : `${selectedAccount.bankName} · ${selectedAccount.accountNumberMasked}`}
            </div>
          ) : null}
        </div>

        {withdrawals.length > 0 ? (
          <div className="withdraw-history">
            <div className="withdraw-history-title">
              <strong>Recent Withdrawals</strong>
              <button type="button" onClick={loadWithdrawalData}>Refresh</button>
            </div>
            {withdrawals.slice(0, 5).map((withdrawal) => (
              <div key={withdrawal.id} className="withdraw-history-row">
                <div>
                  <strong>{formatInr(withdrawal.netAmountInr)}</strong>
                  <small>{withdrawal.reference} · {withdrawal.withdrawalTypeLabel}</small>
                </div>
                <span className={`withdraw-status ${withdrawal.status.toLowerCase()}`}>
                  {withdrawal.status}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        <div className="withdraw-badges">
          <div className="withdraw-badge">
            <span className="withdraw-badge-icon badge-clock"><ClockIcon /></span>
            <div className="withdraw-badge-copy">
              <strong>Fast Processing</strong>
              <small>{config.rates[withdrawType]?.processingWindow ?? "2-24 business hours"}.</small>
            </div>
          </div>
          <div className="withdraw-badge">
            <span className="withdraw-badge-icon badge-shield"><ShieldIcon /></span>
            <div className="withdraw-badge-copy">
              <strong>Secure Transfers</strong>
              <small>Bank details stay server-side and account numbers are masked in the app.</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
