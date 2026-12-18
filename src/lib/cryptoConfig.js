import { supabase } from './supabase';

export const CRYPTO_PAYMENT_TTL_SECONDS = 30 * 60; // 30 minutes

export const DEFAULT_CRYPTO_WALLETS = {
  usdc_base: {
    wallet_key: 'usdc_base',
    label: 'USDC',
    network: 'Base',
    nowpayments_code: 'usdcbase',
    address: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
    confirmations: '2 confirmations (~1 min)',
    is_active: true,
  },
  usdt_trc20: {
    wallet_key: 'usdt_trc20',
    label: 'USDT',
    network: 'Tron (TRC-20)',
    nowpayments_code: 'usdttrc20',
    address: 'TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL',
    confirmations: '19 confirmations (~1–2 min)',
    is_active: true,
  },
  btc: {
    wallet_key: 'btc',
    label: 'BTC',
    network: 'Bitcoin',
    nowpayments_code: 'btc',
    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    confirmations: '1–2 confirmations',
    is_active: true,
  },
};

export async function fetchCryptoWallets({ includeInactive = false } = {}) {
  let query = supabase
    .from('crypto_wallets')
    .select('id, wallet_key, label, network, nowpayments_code, address, confirmations, is_active, updated_at')
    .order('wallet_key', { ascending: true });

  if (!includeInactive) {
    query = query.eq('is_active', true);
  }

  const { data, error } = await query;
  if (error || !data?.length) {
    return Object.values(DEFAULT_CRYPTO_WALLETS);
  }
  return data;
}
