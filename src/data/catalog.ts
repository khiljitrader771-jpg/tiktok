import type {
  CoinPackage,
  CurrencyRegion,
  DirectPaymentMethod,
  FeaturedCreator,
  GiftCatalogItem,
  PaymentMethod,
  PayoutMethod,
} from '../types';

export const TIKTOK_HANDLE_REGEX = /^@[a-zA-Z0-9._]{2,30}$/;

export const CURRENCY_REGIONS: { code: CurrencyRegion; label: string; symbol: string; rate: number }[] = [
  { code: 'USD', label: 'USD — US Dollar', symbol: '$', rate: 1 },
  { code: 'EUR', label: 'EUR — Euro', symbol: '€', rate: 0.92 },
  { code: 'GBP', label: 'GBP — British Pound', symbol: '£', rate: 0.79 },
  { code: 'CAD', label: 'CAD — Canadian Dollar', symbol: 'CA$', rate: 1.38 },
  { code: 'AUD', label: 'AUD — Australian Dollar', symbol: 'A$', rate: 1.52 },
];

export const DIRECT_PAYMENT_METHODS: { id: DirectPaymentMethod; detail: string }[] = [
  { id: 'Card •••• 4242', detail: 'Instant verification · 0% fee' },
  { id: 'Apple Pay', detail: 'Express biometric deposit' },
  { id: 'Google Pay', detail: 'One-tap wallet funding' },
  { id: 'Bank ACH Deposit', detail: 'Direct clearing · Verified' },
];

export const PAYMENT_METHODS: { id: PaymentMethod; detail: string }[] = [
  { id: 'Deposit Balance', detail: 'Use deposited USD funds' },
  ...DIRECT_PAYMENT_METHODS,
];

export const PAYOUT_METHODS: {
  id: PayoutMethod;
  detail: string;
  defaultDestination: string;
}[] = [
  {
    id: 'Deposit Balance',
    detail: 'Instant credit to USD Deposit Balance',
    defaultDestination: 'PulseCoin USD Deposit Balance',
  },
  {
    id: 'Bank ACH Payout',
    detail: '1–2 business days · Direct clearing',
    defaultDestination: 'Checking •••• 8810',
  },
  {
    id: 'PayPal Payout',
    detail: 'Same-day creator transfer',
    defaultDestination: 'PayPal Verified Account',
  },
  {
    id: 'Debit Card Instant',
    detail: 'Instant push to linked Visa/Mastercard',
    defaultDestination: 'Debit •••• 4242',
  },
];

export const COIN_WITHDRAWAL_USD_RATE = 0.005;
export const MIN_WITHDRAW_COINS = 100;
export const MAX_WITHDRAW_COINS = 250000;
export const WITHDRAW_COIN_PRESETS = [200, 500, 1000, 3500, 7000];

export const CASH_TOPUP_PRESETS = [10, 25, 50, 100];

export const COIN_PACKAGES: CoinPackage[] = [
  {
    id: 'pkg_70',
    name: 'Starter Pack',
    coins: 70,
    bonusCoins: 0,
    priceUsd: 0.74,
    tagline: 'Quick top-up for everyday stream roses',
  },
  {
    id: 'pkg_350',
    name: 'Creator Boost',
    coins: 350,
    bonusCoins: 15,
    priceUsd: 3.7,
    tagline: 'Includes +15 web-direct bonus coins',
  },
  {
    id: 'pkg_700',
    name: 'Stream Favorite',
    coins: 700,
    bonusCoins: 35,
    priceUsd: 7.4,
    tagline: 'Popular tier with +35 bonus coins',
  },
  {
    id: 'pkg_1400',
    name: 'Showcase Pack',
    coins: 1400,
    bonusCoins: 80,
    priceUsd: 14.8,
    tagline: 'Built for multi-gift creator sessions',
  },
  {
    id: 'pkg_3500',
    name: 'Prestige Vault',
    coins: 3500,
    bonusCoins: 250,
    priceUsd: 37.0,
    tagline: 'High-volume deposit with +250 bonus coins',
  },
  {
    id: 'pkg_7000',
    name: 'Studio Reserve',
    coins: 7000,
    bonusCoins: 600,
    priceUsd: 74.0,
    tagline: 'Maximum +600 bonus coins for live hosts',
  },
];

export const GIFT_CATALOG: GiftCatalogItem[] = [
  {
    id: 'gift_rose',
    name: 'Rose',
    category: 'Everyday',
    coins: 1,
    description: 'Classic live stream appreciation token',
  },
  {
    id: 'gift_perfume',
    name: 'Atelier Perfume',
    category: 'Everyday',
    coins: 20,
    description: 'Signature glass flacon stream burst',
  },
  {
    id: 'gift_doughnut',
    name: 'Glazed Doughnut',
    category: 'Everyday',
    coins: 30,
    description: 'Playful studio treat during Q&A',
  },
  {
    id: 'gift_sunglasses',
    name: 'Studio Shades',
    category: 'Showcase',
    coins: 199,
    description: 'Highlights your handle in live chat',
  },
  {
    id: 'gift_mic',
    name: 'Condenser Mic',
    category: 'Showcase',
    coins: 399,
    description: 'Dedicated spotlight for music hosts',
  },
  {
    id: 'gift_galaxy',
    name: 'Galaxy Orb',
    category: 'Showcase',
    coins: 1000,
    description: 'Full-screen orbital glass collectible',
    imageUrl: '/src/assets/images/gift_galaxy_emblem_1795804376756.jpg',
  },
  {
    id: 'gift_coupe',
    name: 'GT Coupe',
    category: 'Prestige',
    coins: 7000,
    description: 'High-impact milestone creator tribute',
  },
  {
    id: 'gift_universe',
    name: 'Universe Prism',
    category: 'Prestige',
    coins: 34999,
    description: 'Flagship obsidian and gold broadcast honor',
    imageUrl: '/src/assets/images/gift_universe_trophy_1795804377814.jpg',
  },
];

export const FEATURED_CREATORS: FeaturedCreator[] = [
  {
    id: 'creator_maya',
    name: 'Maya Lin',
    handle: '@maya.music',
    category: 'Acoustic Live',
    avatarUrl: '/src/assets/images/creator_avatar_maya_1795804376566.jpg',
  },
  {
    id: 'creator_leo',
    name: 'Leo Morales',
    handle: '@leocooks',
    category: 'Culinary Studio',
    avatarUrl: '/src/assets/images/creator_avatar_leo_1795804376732.jpg',
  },
  {
    id: 'creator_sora',
    name: 'Sora Takahashi',
    handle: '@sora.builds',
    category: 'Digital Design',
    avatarUrl: '/src/assets/images/creator_avatar_sora_1795804376640.jpg',
  },
];

export const HERO_COIN_VAULT_IMAGE = '/src/assets/images/hero_coin_vault_1795804376228.jpg';

export function calculateCustomDeposit(rawCoins: number): {
  coins: number;
  bonusCoins: number;
  totalCoins: number;
  amountUsd: number;
} {
  const clamped = Math.min(250000, Math.max(30, Math.round(Number.isFinite(rawCoins) ? rawCoins : 30)));
  let bonusRate = 0;
  if (clamped >= 7000) bonusRate = 0.08;
  else if (clamped >= 3500) bonusRate = 0.07;
  else if (clamped >= 1000) bonusRate = 0.05;
  else if (clamped >= 350) bonusRate = 0.04;

  const bonusCoins = Math.floor(clamped * bonusRate);
  const amountUsd = Math.max(0.32, Number((clamped * 0.01057).toFixed(2)));
  return {
    coins: clamped,
    bonusCoins,
    totalCoins: clamped + bonusCoins,
    amountUsd,
  };
}

export function calculateCoinWithdrawal(rawCoins: number): {
  coins: number;
  payoutUsd: number;
} {
  const clamped = Math.min(
    MAX_WITHDRAW_COINS,
    Math.max(MIN_WITHDRAW_COINS, Math.round(Number.isFinite(rawCoins) ? rawCoins : MIN_WITHDRAW_COINS))
  );
  const payoutUsd = Number((clamped * COIN_WITHDRAWAL_USD_RATE).toFixed(2));
  return {
    coins: clamped,
    payoutUsd,
  };
}

export function normalizeTikTokHandle(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, '');
  if (!trimmed) return '';
  const withAt = trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
  return withAt.slice(0, 32);
}

export function isValidTikTokHandle(handle: string): boolean {
  return TIKTOK_HANDLE_REGEX.test(handle);
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '');
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanPrefix}_${randomPart}`.slice(0, 64);
}

export function formatCurrency(amountUsd: number, region: CurrencyRegion): string {
  const cfg = CURRENCY_REGIONS.find((r) => r.code === region) ?? CURRENCY_REGIONS[0];
  const converted = amountUsd * cfg.rate;
  return `${cfg.symbol}${converted.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
