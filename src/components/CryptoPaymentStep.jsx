import { useEffect, useMemo, useState } from 'react';
import { Clock, Copy, Check, AlertTriangle, ShieldCheck, RefreshCw, Lock } from 'lucide-react';
import {
  CRYPTO_PAYMENT_TTL_SECONDS,
  DEFAULT_CRYPTO_WALLETS,
  fetchCryptoWallets,
} from '../lib/cryptoConfig';

function formatCountdown(msRemaining) {
  const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function CryptoPaymentStep({
  amountUsd,
  trackingNumber,
  selectedMethod,
  onSelectMethod,
  acceptedTerms,
  onToggleTerms,
  onSubmittedPending,
  submitting,
  error,
}) {
  const [wallets, setWallets] = useState(() => Object.values(DEFAULT_CRYPTO_WALLETS));
  const [paymentRail, setPaymentRail] = useState('crypto'); // 'crypto'
  const [addressUnlocked, setAddressUnlocked] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [copiedField, setCopiedField] = useState('');
  const [txHash, setTxHash] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      const rows = await fetchCryptoWallets({ includeInactive: false });
      if (!active || !rows?.length) return;
      setWallets(rows);
      if (!rows.some((r) => r.wallet_key === selectedMethod)) {
        onSelectMethod?.(rows[0].wallet_key);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const wallet = useMemo(
    () => wallets.find((w) => w.wallet_key === selectedMethod) || wallets[0],
    [wallets, selectedMethod]
  );

  const remainingMs = expiresAt ? expiresAt - now : CRYPTO_PAYMENT_TTL_SECONDS * 1000;
  const isExpired = Boolean(expiresAt && remainingMs <= 0);

  useEffect(() => {
    if (!addressUnlocked || !expiresAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [addressUnlocked, expiresAt]);

  const estimatedCoinAmount = useMemo(() => {
    const usd = Number(amountUsd || 0);
    if (wallet?.wallet_key === 'btc') return (usd / 95000).toFixed(6);
    return usd.toFixed(2);
  }, [amountUsd, wallet?.wallet_key]);

  const handleConfirmSelection = () => {
    if (!wallet) return;
    setNow(Date.now());
    setExpiresAt(Date.now() + CRYPTO_PAYMENT_TTL_SECONDS * 1000);
    setAddressUnlocked(true);
  };

  const handleChangeNetwork = (nextKey) => {
    onSelectMethod?.(nextKey);
    // Re-lock address when switching networks so the user explicitly confirms the new chain
    setAddressUnlocked(false);
    setExpiresAt(null);
    setTxHash('');
  };

  const handleRefreshTimer = () => {
    setNow(Date.now());
    setExpiresAt(Date.now() + CRYPTO_PAYMENT_TTL_SECONDS * 1000);
  };

  const copyText = async (label, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      setCopiedField('');
    }
  };

  const handleFinalizeWithCrypto = () => {
    if (!wallet || !addressUnlocked || isExpired) return;
    onSubmittedPending?.({
      wallet_key: wallet.wallet_key,
      label: wallet.label,
      network: wallet.network,
      nowpayments_code: wallet.nowpayments_code,
      address: wallet.address,
      txHash: txHash.trim() || null,
      expiresAt: new Date(expiresAt).toISOString(),
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-primary">Payment</h3>
          <p className="text-xs text-secondary">
            Choose a payment option and confirm your crypto network to reveal deposit details.
          </p>
        </div>

        {addressUnlocked && expiresAt && (
          <div
            className={`px-3 py-1.5 rounded-full text-xs font-mono font-semibold flex items-center gap-1.5 border ${
              isExpired
                ? 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30'
                : remainingMs < 5 * 60 * 1000
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
                : 'bg-brand-orange/15 text-brand-orange border-brand-orange/30'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {isExpired ? 'Expired (00:00)' : `Expires in ${formatCountdown(remainingMs)}`}
          </div>
        )}
      </div>

      {/* 1. Payment Option */}
      <div>
        <label className="block text-xs font-semibold text-primary mb-1.5">Payment Option</label>
        <select
          value={paymentRail}
          onChange={(e) => {
            setPaymentRail(e.target.value);
            setAddressUnlocked(false);
            setExpiresAt(null);
          }}
          className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
        >
          <option value="crypto">Cryptocurrency (Manual deposit — NOWPayments coming soon)</option>
        </select>
      </div>

      {/* 2. Crypto & Network Dropdown */}
      <div>
        <label className="block text-xs font-semibold text-primary mb-1.5">
          Select Cryptocurrency &amp; Network
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={wallet?.wallet_key || ''}
            onChange={(e) => handleChangeNetwork(e.target.value)}
            className="flex-1 px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
          >
            {wallets.map((w) => (
              <option key={w.wallet_key} value={w.wallet_key}>
                {w.label} — {w.network}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleConfirmSelection}
            disabled={!wallet}
            className="px-4 py-2.5 rounded-lg bg-brand-navy text-white text-xs font-semibold shrink-0"
          >
            {addressUnlocked ? 'Re-lock New 30m Window' : 'Confirm & Show Address'}
          </button>
        </div>
      </div>

      {/* 3. Locked Placeholder vs Revealed Deposit Info */}
      {!addressUnlocked || !wallet ? (
        <div className="p-5 rounded-xl bg-surface border border-dashed border-line text-center space-y-1.5">
          <Lock className="w-5 h-5 text-secondary mx-auto" />
          <p className="text-sm font-medium text-primary">Deposit address is hidden until confirmed</p>
          <p className="text-xs text-secondary">
            Pick your coin and network above, then click <strong>Confirm &amp; Show Address</strong> to start the 30-minute timer.
          </p>
        </div>
      ) : isExpired ? (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-red-600 dark:text-red-400">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>30-minute payment window expired. Refresh to generate a new window.</span>
          </div>
          <button
            type="button"
            onClick={handleRefreshTimer}
            className="px-3 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh 30m Timer
          </button>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-surface border border-line space-y-3">
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-card border border-line">
              <span className="text-secondary block">Amount Due (USD)</span>
              <span className="text-base font-bold text-primary">${Number(amountUsd || 0).toFixed(2)}</span>
            </div>
            <div className="p-3 rounded-lg bg-card border border-line flex items-center justify-between">
              <div>
                <span className="text-secondary block">Estimated {wallet.label}</span>
                <span className="text-base font-bold font-mono text-primary">
                  ~{estimatedCoinAmount} {wallet.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText('amount', estimatedCoinAmount)}
                className="text-brand-orange font-semibold flex items-center gap-1"
              >
                {copiedField === 'amount' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedField === 'amount' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div>
            <span className="block text-[11px] text-secondary mb-1">
              {wallet.label} ({wallet.network}) Deposit Address
            </span>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded-lg bg-card border border-line text-xs font-mono text-primary break-all">
                {wallet.address}
              </code>
              <button
                type="button"
                onClick={() => copyText('address', wallet.address)}
                className="px-3 py-2 rounded-lg border border-line bg-card text-xs font-semibold text-primary hover:border-brand-orange shrink-0 flex items-center gap-1"
              >
                {copiedField === 'address' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedField === 'address' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-secondary mb-1">
              Transaction Hash / TxID (optional)
            </label>
            <input
              type="text"
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              placeholder="0x... or TXID"
              className="w-full px-3 py-2 rounded-lg bg-card border border-line text-xs font-mono text-primary"
            />
          </div>

          <div className="text-[11px] text-secondary space-y-0.5">
            <p>
              Network: <strong className="text-primary">{wallet.network}</strong> • {wallet.confirmations}
            </p>
            {trackingNumber && (
              <p>
                Tracking Reference: <strong className="font-mono text-primary">{trackingNumber}</strong>
              </p>
            )}
          </div>
        </div>
      )}

      <label className="flex items-start gap-2.5 text-xs text-secondary cursor-pointer">
        <input
          type="checkbox"
          checked={acceptedTerms}
          onChange={(e) => onToggleTerms(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          I accept the Rovexn Terms of Use and understand dispatch stays pending until payment is verified.
        </span>
      </label>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-xs text-secondary flex items-center gap-1">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          {addressUnlocked ? '30-minute window active' : 'Confirm network to unlock'}
        </span>
        <button
          type="button"
          disabled={!addressUnlocked || isExpired || submitting}
          onClick={handleFinalizeWithCrypto}
          className="px-5 py-2.5 rounded-lg bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-50 text-white text-sm font-semibold"
        >
          {submitting ? 'Saving...' : 'I’ve Sent Payment & Finalize'}
        </button>
      </div>
    </div>
  );
}
