import { useEffect, useState } from 'react';
import { Save, Loader2, CheckCircle2, Wallet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { fetchCryptoWallets } from '../lib/cryptoConfig';

export default function AdminCryptoWalletsPanel() {
  const user = useAuthStore((s) => s.user);
  const [wallets, setWallets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const rows = await fetchCryptoWallets({ includeInactive: true });
      if (active) {
        setWallets(rows);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const updateField = (walletKey, field, value) => {
    setWallets((prev) =>
      prev.map((w) => (w.wallet_key === walletKey ? { ...w, [field]: value } : w))
    );
  };

  const handleSave = async (wallet) => {
    setSavingKey(wallet.wallet_key);
    setStatusMsg('');
    setErrorMsg('');

    const { error } = await supabase
      .from('crypto_wallets')
      .update({
        address: wallet.address.trim(),
        confirmations: wallet.confirmations.trim(),
        is_active: Boolean(wallet.is_active),
        updated_by: user?.id ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq('wallet_key', wallet.wallet_key);

    setSavingKey('');
    if (error) {
      setErrorMsg(error.message);
    } else {
      setStatusMsg(`Saved ${wallet.label} (${wallet.network}) deposit address.`);
    }
  };

  if (loading) {
    return (
      <div className="p-6 rounded-2xl bg-card border border-line flex items-center gap-2 text-sm text-secondary">
        <Loader2 className="w-4 h-4 animate-spin text-brand-orange" /> Loading crypto wallets...
      </div>
    );
  }

  return (
    <div className="p-6 rounded-2xl bg-card border border-line space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-brand-orange" />
          <div>
            <h3 className="text-base font-bold text-primary">Rovexn Crypto Deposit Addresses</h3>
            <p className="text-xs text-secondary">
              Checkout reads active wallets directly from Supabase.
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-400">
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4" /> {statusMsg}
        </div>
      )}

      <div className="space-y-3">
        {wallets.map((w) => (
          <div key={w.wallet_key} className="p-4 rounded-xl bg-surface border border-line space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-primary">
                {w.label} <span className="text-xs font-normal text-secondary">• {w.network}</span>
              </div>
              <label className="flex items-center gap-2 text-xs text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(w.is_active)}
                  onChange={(e) => updateField(w.wallet_key, 'is_active', e.target.checked)}
                />
                Active in checkout
              </label>
            </div>

            <div className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={w.address}
                onChange={(e) => updateField(w.wallet_key, 'address', e.target.value)}
                placeholder="Deposit address"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-card border border-line text-xs font-mono text-primary"
              />
              <input
                type="text"
                value={w.confirmations}
                onChange={(e) => updateField(w.wallet_key, 'confirmations', e.target.value)}
                placeholder="Confirmation note"
                className="px-3 py-2 rounded-lg bg-card border border-line text-xs text-primary"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingKey === w.wallet_key}
                onClick={() => handleSave(w)}
                className="px-4 py-2 rounded-lg bg-brand-navy text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
              >
                {savingKey === w.wallet_key ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Save Address
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
