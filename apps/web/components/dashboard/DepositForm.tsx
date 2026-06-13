"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";

/* ── SVG Icons (inline, no external deps) ── */

const InfoCircle = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
    <path d="M12 16v-4m0-4h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ArrowRight = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h14m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ChevronDown = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ZapFilled = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" fill="currentColor" />
  </svg>
);

const ShieldCheck = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2s-7 3-7 9v5l7 4 7-4v-5c0-6-7-9-7-9Z" fill="currentColor" />
    <path d="m9 12 2 2 4-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CopyIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const WarningIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" fill="#e53e3e" />
    <path d="M12 9v4m0 4h.01" stroke="white" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const RefreshIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M21 12a9 9 0 0 1-9 9m-9-9a9 9 0 0 1 9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="m3 3 0 5 5 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="m21 21 0-5-5 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArrowLeft = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M19 12H5m0 0 5 5m-5-5 5-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ── Types ── */
interface DepositOrder {
  id: string;
  reference: string;
  amountUsdt: number;
  rateInr: number;
  expectedInr: number;
  plan: string;
  network: string;
  networkLabel: string;
  depositAddress: string;
  status: string;
  txHash: string | null;
  expiresAt: string;
  createdAt: string;
}

/* ── Countdown Hook ── */
function useCountdown(expiresAt: string | null) {
  const [timeLeft, setTimeLeft] = useState<number>(0);

  useEffect(() => {
    if (!expiresAt) return;

    const calc = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      return Math.max(0, Math.floor(diff / 1000));
    };

    setTimeLeft(calc());
    const id = setInterval(() => setTimeLeft(calc()), 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const display = `${String(minutes).padStart(2, "0")} : ${String(seconds).padStart(2, "0")}`;
  const isExpired = timeLeft <= 0 && expiresAt !== null;

  return { timeLeft, minutes, seconds, display, isExpired };
}

/* ── QR Code URL builder ── */
function getQRCodeUrl(address: string, size = 220) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(address)}&margin=8`;
}

/* ══════════════════════════════════════════
   MAIN COMPONENT
   ══════════════════════════════════════════ */

export default function DepositForm() {
  const router = useRouter();
  const [authReady, setAuthReady] = useState(false);
  const [plan, setPlan] = useState("standard");
  const [amount, setAmount] = useState("");
  const [network, setNetwork] = useState("TRC20");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentQrDataUrl, setPaymentQrDataUrl] = useState<string | null>(null);

  // Silently refresh access token on mount (handles page refresh)
  useEffect(() => {
    async function ensureAuth() {
      if (apiClient.getAccessToken()) {
        setAuthReady(true);
        return;
      }
      // Try to get a new access token using the refresh cookie
      const res = await apiClient.refresh();
      if (res.success) {
        setAuthReady(true);
      } else {
        // No valid session — send to login
        router.replace("/login");
      }
    }
    ensureAuth();
  }, [router]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void apiClient.getDepositConfig().then((res) => {
        if (res.success) {
          setPaymentQrDataUrl(res.data.paymentQrDataUrl ?? null);
        }
      });
    }, 0);

    return () => window.clearTimeout(id);
  }, []);

  // Payment screen state
  const [deposit, setDeposit] = useState<DepositOrder | null>(null);
  const [txHash, setTxHash] = useState("");
  const [txSubmitting, setTxSubmitting] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [txSuccess, setTxSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const countdown = useCountdown(deposit?.expiresAt ?? null);

  /* ── Poll for deposit status ── */
  const pollStatus = useCallback(async (depositId: string) => {
    try {
      const res = await apiClient.getDeposit(depositId);
      if (res.success && res.data) {
        setDeposit(res.data);
        if (res.data.status === "CONFIRMED") {
          setConfirmed(true);
          if (pollRef.current) clearInterval(pollRef.current);
        }
        if (res.data.status === "EXPIRED") {
          if (pollRef.current) clearInterval(pollRef.current);
        }
      }
    } catch {
      // silent poll failure
    }
  }, []);

  useEffect(() => {
    if (deposit && deposit.status === "PENDING") {
      pollRef.current = setInterval(() => pollStatus(deposit.id), 15000);
      return () => {
        if (pollRef.current) clearInterval(pollRef.current);
      };
    }
  }, [deposit?.id, deposit?.status, pollStatus]);

  /* ── Create Deposit Order ── */
  async function handleCreateDeposit() {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount < 10) {
      setError("Minimum deposit is 10 USDT");
      return;
    }
    if (numAmount > 100000) {
      setError("Maximum deposit is 100,000 USDT");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await apiClient.createDeposit({
        amountUsdt: numAmount,
        plan,
        network,
      });

      if (res.success && res.data) {
        setDeposit(res.data);
      } else {
        setError(res.error?.message || "Failed to create deposit order");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  /* ── Submit TX Hash ── */
  async function handleSubmitTxHash() {
    if (!deposit || !txHash.trim()) return;
    setTxSubmitting(true);
    setTxError(null);

    try {
      const res = await apiClient.submitTxHash(deposit.id, txHash.trim());
      if (res.success) {
        setTxSuccess(true);
        setDeposit(res.data);
      } else {
        setTxError(res.error?.message || "Failed to submit transaction hash");
      }
    } catch {
      setTxError("Network error. Please try again.");
    } finally {
      setTxSubmitting(false);
    }
  }

  /* ── Confirm Deposit (dev mode - simulates admin approval) ── */
  async function handleConfirmDeposit() {
    if (!deposit) return;
    setConfirming(true);

    try {
      const res = await apiClient.confirmDeposit(deposit.id, deposit.txHash || undefined);
      if (res.success) {
        setDeposit(res.data);
        setConfirmed(true);
      }
    } catch {
      // silent
    } finally {
      setConfirming(false);
    }
  }

  /* ── Copy to Clipboard ── */
  async function copyAddress() {
    if (!deposit) return;
    try {
      await navigator.clipboard.writeText(deposit.depositAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const el = document.createElement("textarea");
      el.value = deposit.depositAddress;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  /* ── Reset / Go Back ── */
  function handleGoBack() {
    setDeposit(null);
    setTxHash("");
    setTxError(null);
    setTxSuccess(false);
    setCopied(false);
    setConfirming(false);
    setConfirmed(false);
    setError(null);
    if (pollRef.current) clearInterval(pollRef.current);
  }

  /* ── Loading: waiting for auth ── */
  if (!authReady) {
    return (
      <div className="deposit-page" style={{ textAlign: "center", paddingTop: 80 }}>
        <span className="spinner" style={{ width: 28, height: 28, borderWidth: 3, borderColor: "rgba(30,43,60,.15)", borderTopColor: "#1e2b3c" }} />
      </div>
    );
  }

  /* ══════════════════════════════════════
     PAYMENT SCREEN
     ══════════════════════════════════════ */
  if (deposit) {
    return (
      <div className="deposit-page">
        {/* Confirmed Success */}
        {confirmed && (
          <div className="payment-success-overlay">
            <div className="payment-success-card">
              <div className="payment-success-icon">✓</div>
              <h2>Deposit Confirmed!</h2>
              <p>
                <strong>{deposit.amountUsdt.toFixed(2)} USDT</strong> has been
                credited to your wallet.
              </p>
              <p className="payment-success-ref">
                Ref: {deposit.reference}
              </p>
              <button
                type="button"
                className="deposit-submit-btn"
                onClick={handleGoBack}
                style={{ marginTop: 16 }}
              >
                <span>Make Another Deposit</span>
              </button>
            </div>
          </div>
        )}

        {/* Title */}
        <div className="deposit-title-bar">
          <button
            type="button"
            className="payment-back-btn"
            onClick={handleGoBack}
            aria-label="Go back"
          >
            <ArrowLeft />
          </button>
          <h1 className="deposit-title">Complete Payment</h1>
        </div>

        {/* Timer */}
        <div className="payment-timer-card">
          <div
            className={`payment-timer-value ${countdown.isExpired ? "expired" : ""}`}
          >
            {countdown.isExpired ? "EXPIRED" : countdown.display}
          </div>
          <div className="payment-timer-label">
            {countdown.isExpired ? "This deposit order has expired" : "Time Remaining"}
          </div>
        </div>

        {/* QR Code */}
        {!countdown.isExpired && (
          <div className="payment-qr-card">
            <img
              src={paymentQrDataUrl || getQRCodeUrl(deposit.depositAddress)}
              alt={`QR code for ${deposit.networkLabel} deposit address`}
              className="payment-qr-img"
              width={220}
              height={220}
            />
            <p className="payment-qr-hint">
              Scan with any {deposit.network} wallet or exchange App
            </p>
          </div>
        )}

        {/* Deposit Address */}
        {!countdown.isExpired && (
          <div className="payment-address-card">
            <div className="payment-address-label">
              {deposit.network} DEPOSIT ADDRESS
            </div>
            <div className="payment-address-box">
              <span className="payment-address-text">
                {deposit.depositAddress}
              </span>
            </div>
            <button
              type="button"
              className="payment-copy-btn"
              onClick={copyAddress}
            >
              <CopyIcon />
              <span>{copied ? "COPIED!" : "COPY ADDRESS"}</span>
            </button>

            <div className="payment-amount-line">
              Send exactly{" "}
              <strong>{deposit.amountUsdt.toFixed(2)}</strong> USDT
            </div>
          </div>
        )}

        {/* Warning */}
        {!countdown.isExpired && (
          <div className="payment-warning-card">
            <WarningIcon />
            <div>
              <strong>WARNING:</strong>
              <p>
                Send only <strong>{deposit.network} USDT</strong>.
                <br />
                Send full amount fee will be paid by you if there is.
              </p>
            </div>
          </div>
        )}

        {/* Auto-Detecting */}
        {!countdown.isExpired && !confirmed && (
          <div className="payment-autodetect-card">
            <div className="payment-autodetect-inner">
              <RefreshIcon />
              <div>
                <strong>System is Auto-Detecting...</strong>
                <p>Payment detected automatically within 30 mins.</p>
              </div>
            </div>
          </div>
        )}

        {/* Manual TX Hash */}
        {!countdown.isExpired && !confirmed && (
          <div className="payment-manual-card">
            <h3>Transaction not detected?</h3>
            <div className="payment-txhash-row">
              <input
                type="text"
                className="payment-txhash-input"
                placeholder="Paste Transaction Hash (TxID)"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                disabled={txSuccess}
              />
              <button
                type="button"
                className="payment-verify-btn"
                onClick={handleSubmitTxHash}
                disabled={!txHash.trim() || txSubmitting || txSuccess}
              >
                {txSubmitting ? (
                  <span className="spinner" />
                ) : txSuccess ? (
                  "Submitted"
                ) : (
                  "Verify"
                )}
              </button>
            </div>
            {txError && <p className="payment-tx-error">{txError}</p>}
            {txSuccess && (
              <p className="payment-tx-success">
                ✓ Transaction hash submitted for review
              </p>
            )}

            {/* Submit for Manual Review (confirm in dev mode) */}
            {txSuccess && !confirmed && (
              <button
                type="button"
                className="payment-manual-review-btn"
                onClick={handleConfirmDeposit}
                disabled={confirming}
              >
                {confirming ? (
                  <span className="spinner" />
                ) : (
                  "Submit for Manual Review"
                )}
              </button>
            )}
          </div>
        )}

        {/* Cancel */}
        <button
          type="button"
          className="payment-cancel-btn"
          onClick={handleGoBack}
        >
          Cancel & Go Back
        </button>
      </div>
    );
  }

  /* ══════════════════════════════════════
     FORM SCREEN
     ══════════════════════════════════════ */
  return (
    <div className="deposit-page">
      {/* ── Page Title Bar ── */}
      <div className="deposit-title-bar">
        <div className="deposit-title-accent" />
        <h1 className="deposit-title">Deposit USDT</h1>
      </div>

      {/* ── Main Form Card ── */}
      <div className="deposit-card">
        {/* Rate Plan */}
        <div className="deposit-field">
          <span className="deposit-label">Select Rate Plan</span>
          <div className="deposit-plan-row">
            <button
              type="button"
              className={`deposit-plan-btn${plan === "standard" ? " selected" : ""}`}
              onClick={() => setPlan("standard")}
            >
              Standard
            </button>
            <button
              type="button"
              className={`deposit-plan-btn${plan === "cdm" ? " selected" : ""}`}
              onClick={() => setPlan("cdm")}
            >
              CDM Rate
            </button>
          </div>
          <div className="deposit-plan-hints">
            <span>For UPI/Bank Withdrawal</span>
            <span>For Cash Withdrawal</span>
          </div>

          {/* Info bar */}
          <div className="deposit-info-bar">
            <span className="deposit-info-dot"><InfoCircle /></span>
            <p>Select the plan based on how you intend to <strong>Withdraw</strong> your funds later.</p>
          </div>
        </div>

        {/* Amount */}
        <div className="deposit-field">
          <span className="deposit-label">Amount (USDT)</span>
          <input
            type="number"
            className={`deposit-input${error ? " error" : ""}`}
            placeholder="Min: 10"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError(null);
            }}
            min={10}
            max={100000}
          />
          {amount && parseFloat(amount) >= 10 && (
            <div className="deposit-conversion">
              ≈ ₹{(parseFloat(amount) * 95.69).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          )}
        </div>

        {/* Network */}
        <div className="deposit-field">
          <span className="deposit-label">Network</span>
          <div className="deposit-select-wrap">
            <select
              className="deposit-select"
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
            >
              <option value="TRC20">TRC20 (Tron Network)</option>
              <option value="BEP20">BEP20 (BNB Smart Chain)</option>
              <option value="ERC20">ERC20 (Ethereum Network)</option>
            </select>
            <span className="deposit-chevron"><ChevronDown /></span>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="deposit-form-error">
            {error}
          </div>
        )}

        {/* Submit */}
        <button
          type="button"
          className="deposit-submit-btn"
          onClick={handleCreateDeposit}
          disabled={loading}
        >
          {loading ? (
            <span className="spinner" />
          ) : (
            <>
              <span>Proceed to Payment</span>
              <ArrowRight />
            </>
          )}
        </button>
      </div>

      {/* ── Trust Badges ── */}
      <div className="deposit-badges">
        <div className="deposit-badge">
          <span className="deposit-badge-icon badge-zap"><ZapFilled /></span>
          <div className="deposit-badge-copy">
            <strong>Instant Auto-Deposit</strong>
            <small>System automatically detects your transfer within seconds.</small>
          </div>
        </div>

        <div className="deposit-badge">
          <span className="deposit-badge-icon badge-shield"><ShieldCheck /></span>
          <div className="deposit-badge-copy">
            <strong>Secure TRC20 / BEP20</strong>
            <small>We use secure Tron &amp; BSC networks for all payments.</small>
          </div>
        </div>
      </div>
    </div>
  );
}
