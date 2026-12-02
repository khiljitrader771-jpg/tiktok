import React, { useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Plus,
  Wallet,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CurrencyRegion, DirectPaymentMethod, PaymentMethod } from '../types';
import {
  CASH_TOPUP_PRESETS,
  COIN_PACKAGES,
  DIRECT_PAYMENT_METHODS,
  PAYMENT_METHODS,
  calculateCustomDeposit,
  formatCurrency,
} from '../data/catalog';
import { TikTokCoinMark } from './CoinArtwork';

interface DepositSectionProps {
  user: User | null;
  tiktokHandle: string;
  cashBalanceUsd: number;
  region: CurrencyRegion;
  selectedMode: 'package' | 'custom';
  selectedPackageId: string;
  customCoins: number;
  onSelectPackage: (pkgId: string) => void;
  onSelectCustomCoins: (coins: number) => void;
  onSignIn: () => void;
  onAddCashTopup: (params: {
    amountUsd: number;
    paymentMethod: DirectPaymentMethod;
  }) => Promise<{ topupId: string; amountUsd: number }>;
  onPurchaseDeposit: (params: {
    packageName: string;
    coinsPurchased: number;
    bonusCoins: number;
    amountUsd: number;
    paymentMethod: PaymentMethod;
  }) => Promise<{ depositId: string; totalCoinsCredited: number }>;
}

export function DepositSection({
  user,
  tiktokHandle,
  cashBalanceUsd,
  region,
  selectedMode,
  selectedPackageId,
  customCoins,
  onSelectPackage,
  onSelectCustomCoins,
  onSignIn,
  onAddCashTopup,
  onPurchaseDeposit,
}: DepositSectionProps) {
  // Cash Deposit Wallet state
  const [cashAmountUsd, setCashAmountUsd] = useState<number>(25);
  const [cashMethod, setCashMethod] = useState<DirectPaymentMethod>('Card •••• 4242');
  const [addingCash, setAddingCash] = useState(false);
  const [cashError, setCashError] = useState('');
  const [cashReceipt, setCashReceipt] = useState<{
    topupId: string;
    amountUsd: number;
  } | null>(null);

  // Coin Purchase state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Deposit Balance');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<{
    depositId: string;
    totalCoinsCredited: number;
    amountUsd: number;
  } | null>(null);

  const activePackage =
    COIN_PACKAGES.find((p) => p.id === selectedPackageId) ?? COIN_PACKAGES[2];
  const customCalc = calculateCustomDeposit(customCoins);

  const checkoutData =
    selectedMode === 'custom'
      ? {
          name: 'Custom Coin Deposit',
          baseCoins: customCalc.coins,
          bonusCoins: customCalc.bonusCoins,
          totalCoins: customCalc.totalCoins,
          amountUsd: customCalc.amountUsd,
        }
      : {
          name: activePackage.name,
          baseCoins: activePackage.coins,
          bonusCoins: activePackage.bonusCoins,
          totalCoins: activePackage.coins + activePackage.bonusCoins,
          amountUsd: activePackage.priceUsd,
        };

  const usingDepositBalance = paymentMethod === 'Deposit Balance';
  const cashShortfall = Math.max(0, Number((checkoutData.amountUsd - cashBalanceUsd).toFixed(2)));
  const insufficientDepositBalance = Boolean(user) && usingDepositBalance && cashShortfall > 0.001;

  async function handleAddFunds() {
    setCashError('');
    setCashReceipt(null);

    if (!user) {
      onSignIn();
      return;
    }

    const validAmount = Number(Math.min(5000, Math.max(1, cashAmountUsd)).toFixed(2));
    setAddingCash(true);
    try {
      const res = await onAddCashTopup({
        amountUsd: validAmount,
        paymentMethod: cashMethod,
      });
      setCashReceipt(res);
      setErrorMsg('');
    } catch (err) {
      setCashError(err instanceof Error ? err.message : 'Unable to deposit funds.');
    } finally {
      setAddingCash(false);
    }
  }

  async function handleQuickFundShortfall() {
    if (!user) {
      onSignIn();
      return;
    }
    const needed = Math.max(1, Number(cashShortfall.toFixed(2)));
    setCashAmountUsd(needed);
    setCashError('');
    setCashReceipt(null);
    setAddingCash(true);
    try {
      const res = await onAddCashTopup({
        amountUsd: needed,
        paymentMethod: cashMethod,
      });
      setCashReceipt(res);
      setErrorMsg('');
    } catch (err) {
      setCashError(err instanceof Error ? err.message : 'Unable to deposit funds.');
    } finally {
      setAddingCash(false);
    }
  }

  async function handleCheckout() {
    setErrorMsg('');
    setReceipt(null);

    if (!user) {
      onSignIn();
      return;
    }

    if (usingDepositBalance && cashShortfall > 0.001) {
      setErrorMsg(
        `Insufficient deposit balance. Deposit ${formatCurrency(cashShortfall, region)} more or pick a direct card/wallet method.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await onPurchaseDeposit({
        packageName: checkoutData.name,
        coinsPurchased: checkoutData.baseCoins,
        bonusCoins: checkoutData.bonusCoins,
        amountUsd: checkoutData.amountUsd,
        paymentMethod,
      });
      setReceipt({
        depositId: result.depositId,
        totalCoinsCredited: result.totalCoinsCredited,
        amountUsd: checkoutData.amountUsd,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete coin purchase.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="deposits" className="py-14 border-b border-[#E5E7EB]">
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              01. Deposit Funds & Buy Coins
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              Fund your account deposit balance or buy coin packs directly for{' '}
              <span className="font-medium text-[#111827]">
                {user ? tiktokHandle : 'your linked @handle'}
              </span>
              .
            </p>
          </div>
          <p className="text-xs text-[#6B7280]">
            Web Direct Rate · 0% App Store Surcharge
          </p>
        </div>

        {/* Step A: Account Deposit Balance Funding Bar */}
        <div className="mb-8 bg-white border border-[#E5E7EB] rounded-2xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280]">
                <Wallet className="w-4 h-4 text-[#111827]" />
                <span>Account Deposit Balance</span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-3xl font-semibold text-[#111827] tabular-nums">
                  {formatCurrency(cashBalanceUsd, region)}
                </span>
                <span className="text-xs text-[#6B7280]">
                  Available to spend on coin packs
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-3 flex-1 lg:max-w-3xl lg:justify-end">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="cash-deposit-input"
                    className="text-xs font-medium text-[#374151]"
                  >
                    Deposit Amount (USD)
                  </label>
                  <div className="flex items-center gap-1">
                    {CASH_TOPUP_PRESETS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setCashReceipt(null);
                          setCashAmountUsd(amt);
                        }}
                        className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                          cashAmountUsd === amt
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-[#FAFAFA] text-[#4B5563] border-[#E5E7EB] hover:border-[#9CA3AF]'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="cash-deposit-input"
                  type="number"
                  min={1}
                  max={5000}
                  step="0.01"
                  value={cashAmountUsd}
                  onChange={(e) => {
                    setCashReceipt(null);
                    setCashAmountUsd(Number(e.target.value) || 1);
                  }}
                  className="w-full sm:w-44 px-3.5 py-2 text-sm font-mono bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="cash-deposit-method"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Funding Source
                </label>
                <select
                  id="cash-deposit-method"
                  value={cashMethod}
                  onChange={(e) => setCashMethod(e.target.value as DirectPaymentMethod)}
                  className="w-full sm:w-48 px-3 py-2 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827]"
                >
                  {DIRECT_PAYMENT_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={addingCash}
                onClick={handleAddFunds}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#111827] hover:bg-[#1F2937] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {addingCash
                    ? 'Depositing...'
                    : user
                    ? `Deposit ${formatCurrency(Math.max(1, cashAmountUsd), region)}`
                    : 'Sign In to Deposit'}
                </span>
              </button>
            </div>
          </div>

          {cashError && (
            <p className="mt-3 text-xs text-[#DC2626]">{cashError}</p>
          )}
          {cashReceipt && (
            <div className="mt-3 text-xs text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3.5 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>
                Deposited {formatCurrency(cashReceipt.amountUsd, region)} to your Deposit Balance · Ref:{' '}
                <span className="font-mono">{cashReceipt.topupId}</span>
              </span>
            </div>
          )}
        </div>

        {/* Step B: Select Coin Package & Checkout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Package Grid + Custom Calculator */}
          <div className="lg:col-span-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {COIN_PACKAGES.map((pkg) => {
                const isSelected =
                  selectedMode === 'package' && selectedPackageId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => {
                      setReceipt(null);
                      setErrorMsg('');
                      onSelectPackage(pkg.id);
                    }}
                    className={`text-left p-5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white border-[#111827] ring-1 ring-[#111827]'
                        : 'bg-white border-[#E5E7EB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-medium text-[#6B7280]">
                        {pkg.name}
                      </span>
                      {pkg.bonusCoins > 0 && (
                        <span className="text-xs font-medium text-[#B45309] tabular-nums">
                          +{pkg.bonusCoins.toLocaleString()} Bonus
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <TikTokCoinMark className="w-6 h-6 shrink-0" />
                      <span className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">
                        {pkg.coins.toLocaleString()}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-[#6B7280] line-clamp-1">
                      {pkg.tagline}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#F3F4F6] flex items-center justify-between">
                      <span className="font-mono text-sm font-semibold text-[#111827] tabular-nums">
                        {formatCurrency(pkg.priceUsd, region)}
                      </span>
                      <span className="text-xs font-medium text-[#374151]">
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Deposit Amount Bar */}
            <div
              className={`p-6 rounded-xl border transition-all ${
                selectedMode === 'custom'
                  ? 'bg-white border-[#111827] ring-1 ring-[#111827]'
                  : 'bg-white border-[#E5E7EB]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#111827]">
                    Custom Coin Purchase
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Enter 30 to 250,000 coins · Volume bonuses apply automatically at 350+ coins
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {[500, 1500, 5000, 15000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReceipt(null);
                        setErrorMsg('');
                        onSelectCustomCoins(preset);
                      }}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        selectedMode === 'custom' && customCoins === preset
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#FAFAFA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div>
                  <label
                    htmlFor="custom-coin-input"
                    className="block text-xs font-medium text-[#374151] mb-1"
                  >
                    Base Coins
                  </label>
                  <input
                    id="custom-coin-input"
                    type="number"
                    min={30}
                    max={250000}
                    value={customCoins}
                    onChange={(e) => {
                      setReceipt(null);
                      setErrorMsg('');
                      const val = Number(e.target.value);
                      onSelectCustomCoins(Number.isNaN(val) ? 30 : val);
                    }}
                    className="w-full px-3.5 py-2 text-sm font-mono font-medium bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827] tabular-nums"
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-[#6B7280]">Bonus + Total</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#111827] tabular-nums">
                    {customCalc.totalCoins.toLocaleString()} Coins{' '}
                    <span className="text-[#B45309] font-normal">
                      (+{customCalc.bonusCoins.toLocaleString()})
                    </span>
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-medium text-[#6B7280]">Purchase Price</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#111827] tabular-nums">
                    {formatCurrency(customCalc.amountUsd, region)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Contiguous Checkout Module */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#111827]">
                  Buy Coins Checkout
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {checkoutData.name}
                </p>
              </div>
              <TikTokCoinMark className="w-7 h-7" />
            </div>

            <div className="py-4 space-y-3 text-sm border-b border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Destination Account</span>
                <span className="font-medium text-[#111827]">
                  {user ? tiktokHandle : 'Sign in required'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Base Coins</span>
                <span className="font-mono font-medium text-[#111827] tabular-nums">
                  {checkoutData.baseCoins.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Web Bonus Coins</span>
                <span className="font-mono font-medium text-[#B45309] tabular-nums">
                  +{checkoutData.bonusCoins.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#F3F4F6]">
                <span className="font-medium text-[#111827]">Total Credited</span>
                <span className="font-mono font-semibold text-[#111827] tabular-nums">
                  {checkoutData.totalCoins.toLocaleString()} Coins
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="py-4 border-b border-[#E5E7EB]">
              <label className="block text-xs font-medium text-[#374151] mb-2.5">
                Pay With
              </label>
              <div className="space-y-2">
                {PAYMENT_METHODS.map((method) => {
                  const active = paymentMethod === method.id;
                  const isBalance = method.id === 'Deposit Balance';
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(method.id);
                        setErrorMsg('');
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FAFAFA] border-[#111827]'
                          : 'bg-white border-[#E5E7EB] hover:border-[#D1D5DB]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isBalance ? (
                          <Wallet className="w-4 h-4 text-[#111827] shrink-0" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-[#4B5563] shrink-0" />
                        )}
                        <span className="text-xs font-medium text-[#111827] truncate">
                          {method.id}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#4B5563] tabular-nums shrink-0">
                        {isBalance
                          ? user
                            ? formatCurrency(cashBalanceUsd, region)
                            : '$0.00'
                          : method.detail.split('·')[0].trim()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#4B5563]">
                  Total Charge
                </span>
                <span className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">
                  {formatCurrency(checkoutData.amountUsd, region)}
                </span>
              </div>

              {insufficientDepositBalance && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3.5 py-2.5 text-xs text-[#92400E] space-y-1.5">
                  <p>
                    Deposit balance is short by{' '}
                    <strong className="font-mono tabular-nums">
                      {formatCurrency(cashShortfall, region)}
                    </strong>
                    .
                  </p>
                  <button
                    type="button"
                    disabled={addingCash}
                    onClick={handleQuickFundShortfall}
                    className="font-semibold text-[#B45309] hover:text-[#78350F] underline underline-offset-2 cursor-pointer"
                  >
                    {addingCash
                      ? 'Adding funds...'
                      : `Deposit +${formatCurrency(Math.max(1, cashShortfall), region)} Now`}
                  </button>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              {receipt && (
                <div className="text-xs bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-lg px-3.5 py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      +{receipt.totalCoinsCredited.toLocaleString()} Coins Purchased
                    </p>
                    <p className="mt-0.5 text-[#047857] font-mono">
                      Ref: {receipt.depositId}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={submitting || insufficientDepositBalance}
                onClick={handleCheckout}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Buying Coins...'
                    : user
                    ? `Buy ${checkoutData.totalCoins.toLocaleString()} Coins`
                    : 'Sign In to Buy Coins'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
