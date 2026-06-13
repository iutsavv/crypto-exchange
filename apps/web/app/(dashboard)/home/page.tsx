"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";

const DepositArrow = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 4v13m0 0-5-5m5 5 5-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="m20 4-6.2 16-3.4-6.4L4 10.2 20 4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="m10.4 13.6 4.2-4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const HeadsetIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 13v-1a8 8 0 0 1 16 0v1M6 19H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2h2v6Zm11 0h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-2v6Zm0 0c0 1.1-.9 2-2 2h-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const GiftIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4 10h16v10H4V10Zm-1-4h18v4H3V6Zm9 0v14M12 6H8.5A2.5 2.5 0 1 1 11 3.5L12 6Zm0 0h3.5A2.5 2.5 0 1 0 13 3.5L12 6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

const EyeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const ArrowUp = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="m7 14 5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="8" y="8" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const quickActions = [
  { href: "/deposit", label: "Deposit", note: "Add funds", className: "deposit", Icon: DepositArrow },
  { href: "/withdraw", label: "Withdraw", note: "Send to bank", className: "withdraw", Icon: SendIcon },
  { href: "/profile", label: "Rewards", note: "Earn more", className: "rewards", Icon: GiftIcon },
  { href: "mailto:support@navipay.com", label: "Support", note: "We're online", className: "support", Icon: HeadsetIcon },
];

const marketRows = [
  { symbol: "₮", name: "Tether", code: "USDT", price: "₹95.69", change: "+0.12%", className: "usdt" },
  { symbol: "Ξ", name: "Ethereum", code: "ETH", price: "₹3,18,420", change: "+2.84%", className: "eth" },
  { symbol: "₿", name: "Bitcoin", code: "BTC", price: "₹82,41,900", change: "+1.36%", className: "btc" },
];

export default function HomePage() {
  const [homeBannerDataUrl, setHomeBannerDataUrl] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void apiClient.getDepositConfig().then((res) => {
        if (res.success) {
          setHomeBannerDataUrl(res.data.homeBannerDataUrl ?? null);
        }
      });
    }, 0);

    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-orb home-orb-one" />
        <div className="home-orb home-orb-two" />

        <div className="home-container">
          <div className="welcome-row">
            <div>
              <span className="welcome-eyebrow">WELCOME BACK</span>
              <h1>Hello, User <span aria-hidden="true">👋</span></h1>
              <p>Your finances are looking good today.</p>
            </div>
            <Link href="/profile" className="profile-shortcut" aria-label="Open profile">
              <span className="profile-avatar">U</span>
              <span className="profile-copy"><b>Platinum</b><small>ID SP6241D249</small></span>
              <span className="profile-chevron">›</span>
            </Link>
          </div>

          <div className="hero-grid">
            <article className="balance-card">
              <div className="balance-card-glow" />
              <div className="balance-card-top">
                <div className="balance-brand">
                  <span className="mini-logo-mark" />
                  <span>NaviPay Wallet</span>
                </div>
                <span className="plan-badge">PLATINUM</span>
              </div>

              <div className="balance-heading">
                <span>Available balance</span>
                <button type="button" aria-label="Show balance"><EyeIcon /></button>
              </div>
              <h2>₹0.00</h2>
              <p className="balance-equivalent">≈ 0.00 USDT</p>

              <div className="balance-card-bottom">
                <div>
                  <span>NAVITOKENS</span>
                  <b>0.00 <small>PT</small></b>
                </div>
                <div>
                  <span>ACCOUNT STATUS</span>
                  <b className="active-status"><i /> Active</b>
                </div>
                <div className="card-chip" aria-hidden="true"><i /><i /><i /></div>
              </div>
            </article>

            <aside className="rate-spotlight">
              <div className="spotlight-heading">
                <div>
                  <span className="live-indicator"><i /> LIVE RATE</span>
                  <h2>USDT / INR</h2>
                </div>
                <span className="rate-trend"><ArrowUp /> 0.18%</span>
              </div>
              <div className="spotlight-price">
                <span>1 USDT</span>
                <strong>₹95.69</strong>
              </div>
              <div className="mini-chart" aria-hidden="true">
                <svg viewBox="0 0 300 70" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3ee8b5" stopOpacity=".35" />
                      <stop offset="100%" stopColor="#3ee8b5" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path className="chart-fill" d="M0 58 C30 54,42 60,68 44 S108 48,132 32 S172 42,198 25 S242 31,300 8 L300 70 L0 70Z" />
                  <path className="chart-line" d="M0 58 C30 54,42 60,68 44 S108 48,132 32 S172 42,198 25 S242 31,300 8" />
                </svg>
              </div>
              <div className="spotlight-footer">
                <span>24h low <b>₹95.10</b></span>
                <span>24h high <b>₹96.25</b></span>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <main className="home-container home-content">
        <section className="quick-actions" aria-label="Quick actions">
          {quickActions.map(({ href, label, note, className, Icon }) => (
            <Link href={href} className="quick-action" key={label}>
              <span className={`quick-action-icon ${className}`}><Icon /></span>
              <span className="quick-action-copy"><b>{label}</b><small>{note}</small></span>
              <span className="quick-action-arrow">›</span>
            </Link>
          ))}
        </section>

        <div className="dashboard-columns">
          <div className="dashboard-column-main">
            <section className="home-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-eyebrow">TODAY&apos;S PRICING</span>
                  <h2>Exchange rates</h2>
                </div>
                <span className="updated-pill"><i /> Updated now</span>
              </div>

              <div className="rate-grid">
                <article className="rate-card general">
                  <span className="rate-card-icon">G</span>
                  <div><small>GENERAL RATE</small><strong>₹95.69</strong></div>
                  <span className="rate-card-tag">Standard</span>
                </article>
                <article className="rate-card vip">
                  <span className="rate-card-icon">V</span>
                  <div><small>VIP RATE</small><strong>₹95.69</strong></div>
                  <span className="rate-card-tag">1000+ USDT</span>
                </article>
                <article className="rate-card cdm">
                  <span className="rate-card-icon">C</span>
                  <div><small>CDM RATE</small><strong>₹95.69</strong></div>
                  <span className="rate-card-tag">Cash deposit</span>
                </article>
              </div>
            </section>

            <section className="home-panel market-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-eyebrow">MARKET</span>
                  <h2>Popular assets</h2>
                </div>
                <button type="button" className="text-button">View all</button>
              </div>

              <div className="market-list">
                {marketRows.map((asset) => (
                  <article className="market-row" key={asset.code}>
                    <div className={`coin-mark ${asset.className}`}>{asset.symbol}</div>
                    <div className="market-name"><strong>{asset.name}</strong><span>{asset.code}</span></div>
                    <div className="market-spark" aria-hidden="true">
                      <svg viewBox="0 0 80 28" preserveAspectRatio="none">
                        <path d="M0 22 C12 18,15 24,26 14 S42 18,52 9 S68 13,80 3" />
                      </svg>
                    </div>
                    <div className="market-price"><strong>{asset.price}</strong><span>{asset.change}</span></div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <aside className="dashboard-column-side">
            <section className="home-panel quick-start-panel">
              <div className="panel-heading">
                <div>
                  <span className="section-eyebrow">GET STARTED</span>
                  <h2>Complete your setup</h2>
                </div>
                <span className="progress-number">1/3</span>
              </div>
              <div className="setup-progress"><span /></div>
              <div className="setup-list">
                <div className="setup-item complete"><span>✓</span><div><b>Create your account</b><small>Account is ready</small></div></div>
                <Link href="/deposit" className="setup-item current"><span>2</span><div><b>Make your first deposit</b><small>Add USDT to your wallet</small></div><i>›</i></Link>
                <div className="setup-item"><span>3</span><div><b>Start earning rewards</b><small>Unlock after deposit</small></div></div>
              </div>
            </section>

            <section className="referral-card">
              <div className="referral-art" aria-hidden="true">
                <span className="referral-coin coin-one">₹</span>
                <span className="referral-coin coin-two">₹</span>
                <span className="referral-ring" />
              </div>
              <span className="referral-eyebrow">REFER &amp; EARN</span>
              <h2>Earn up to 3% for life</h2>
              <p>Invite friends and receive commission on every transaction they make.</p>
              <div className="referral-code"><span>NAVI24USER</span><button type="button" aria-label="Copy referral code"><CopyIcon /></button></div>
            </section>
          </aside>
        </div>

        <section className={`home-admin-banner${homeBannerDataUrl ? " has-image" : ""}`} aria-label="NaviPay banner">
          {homeBannerDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={homeBannerDataUrl} alt="NaviPay offer banner" />
          ) : (
            <div>
              <span>Navipay Updates</span>
              <strong>Your offers and announcements will appear here.</strong>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
