import type { Timestamp } from 'firebase/firestore';

export type CurrencyRegion = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';

export type DirectPaymentMethod =
  | 'Card •••• 4242'
  | 'Apple Pay'
  | 'Google Pay'
  | 'Bank ACH Deposit';

export type PaymentMethod = 'Deposit Balance' | DirectPaymentMethod;

export type PayoutMethod =
  | 'Deposit Balance'
  | 'Bank ACH Payout'
  | 'PayPal Payout'
  | 'Debit Card Instant';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  tiktokHandle: string;
  region: CurrencyRegion;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CoinWallet {
  ownerId: string;
  tiktokHandle: string;
  coinBalance: number;
  totalDepositedCoins: number;
  totalDepositedUsd: number;
  totalGiftedCoins: number;
  lastTxId: string;
  lastTxType: 'init' | 'deposit' | 'gift' | 'withdraw';
  updatedAt?: Timestamp;
}

export interface CashWallet {
  ownerId: string;
  cashBalanceUsd: number;
  totalCashDepositedUsd: number;
  totalCashSpentUsd: number;
  lastTxId: string;
  lastTxType: 'init' | 'topup' | 'coin_buy' | 'coin_withdraw';
  updatedAt?: Timestamp;
}

export interface CashTopup {
  id: string;
  ownerId: string;
  amountUsd: number;
  paymentMethod: DirectPaymentMethod;
  status: 'completed';
  createdAt?: Timestamp;
}

export interface CoinDeposit {
  id: string;
  ownerId: string;
  tiktokHandle: string;
  packageName: string;
  coinsPurchased: number;
  bonusCoins: number;
  totalCoinsCredited: number;
  amountUsd: number;
  paymentMethod: PaymentMethod;
  status: 'completed';
  createdAt?: Timestamp;
}

export interface CoinGift {
  id: string;
  ownerId: string;
  senderHandle: string;
  recipientHandle: string;
  recipientName: string;
  giftId: string;
  giftName: string;
  unitCoins: number;
  quantity: number;
  totalCoins: number;
  note: string;
  status: 'sent';
  createdAt?: Timestamp;
}

export interface CoinWithdrawal {
  id: string;
  ownerId: string;
  tiktokHandle: string;
  coinsWithdrawn: number;
  payoutUsd: number;
  payoutMethod: PayoutMethod;
  destinationDetail: string;
  status: 'completed';
  createdAt?: Timestamp;
}

export interface CoinPackage {
  id: string;
  name: string;
  coins: number;
  bonusCoins: number;
  priceUsd: number;
  tagline: string;
}

export type GiftCategory = 'All' | 'Everyday' | 'Showcase' | 'Prestige';

export interface GiftCatalogItem {
  id: string;
  name: string;
  category: Exclude<GiftCategory, 'All'>;
  coins: number;
  description: string;
  imageUrl?: string;
}

export interface FeaturedCreator {
  id: string;
  name: string;
  handle: string;
  category: string;
  avatarUrl: string;
}
