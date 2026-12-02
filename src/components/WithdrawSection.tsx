import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Wallet,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CurrencyRegion, PayoutMethod } from '../types';
import {
  COIN_WITHDRAWAL_USD_RATE,
  MAX_WITHDRAW_COINS,
  MIN_WITHDRAW_COINS,
  PAYOUT_METHODS,
  WITHDRAW_COIN_PRESETS,
  calculateCoinWithdrawal,
  formatCurrency,
} from '../data/catalog';
import { TikTokCoinMark } from './CoinArtwork';

interface WithdrawSectionProps {
  user: User | null;
  tiktokHandle: string;
  coinBalance: number;
  region: CurrencyRegion;
  onSignIn: () => void;
  onWithdrawCoins: (params: {
    coinsWithdrawn: number;
    payoutMethod: PayoutMethod;
    destinationDetail: string;
  }) => Promise<{ withdrawId: string; coinsWithdrawn: number; payoutUsd: number }>;
}

export function WithdrawSection({
  user,
  tiktokHandle,
  coinBalance,
  region,
  onSignIn,
  onWithdrawCoins,
}: WithdrawSectionProps) {
  const [withdrawCoinsInput, setWithdrawCoinsInput] = useState<number>(500);
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>('Deposit Balance');
  const [destinationDetail, setDestinationDetail] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receipt, setReceipt] = useState<{
    withdrawId: string;
    coinsWithdrawn: number;
    payoutUsd: number;
    payoutMethod: PayoutMethod;
  } | null>(null);

  const calc = calculateCoinWithdrawal(withdrawCoinsInput);
  const activeMethodMeta =
    PAYOUT_METHODS.find((m) => m.id === payoutMethod) ?? PAYOUT_METHODS[0];

  const isExternalPayout = payoutMethod !== 'Deposit Balance';
  const effectiveDestination = isExternalPayout
    ? destinationDetail.trim() || activeMethodMeta.defaultDestination
    : activeMethodMeta.defaultDestination;

  const coinShortfall = Math.max(0, calc.coins - coinBalance);
  const insufficientCoins = Boolean(user) && coinShortfall > 0;
  const maxWithdrawable = Math.min(MAX_WITHDRAW_COINS, Math.max(0, coinBalance));

  async function handleWithdrawSubmit() {
    setErrorMsg('');
    setReceipt(null);

    if (!user) {
      onSignIn();
      return;
    }

    if (coinBalance < calc.coins) {
      setErrorMsg(
        `Insufficient coin balance. You need ${coinShortfall.toLocaleString()} more coins to withdraw ${calc.coins.toLocaleString()} coins.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await onWithdrawCoins({
        coinsWithdrawn: calc.coins,
        payoutMethod,
        destinationDetail: effectiveDestination,
      });
      setReceipt({
        withdrawId: res.withdrawId,
        coinsWithdrawn: res.coinsWithdrawn,
        payoutUsd: res.payoutUsd,
        payoutMethod,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete coin withdrawal.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="withdraw" className="py-14 border-b border-[#E5E7EB]">
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              02. Withdraw TikTok Coins
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              Convert coins from{' '}
              <span className="font-medium text-[#111827]">
                {user ? tiktokHandle : 'your linked @handle'}
              </span>{' '}
              back to your Deposit Balance or an external payout account.
            </p>
          </div>
          <p className="text-xs font-mono text-[#6B7280] tabular-nums">
            Payout Rate · {formatCurrency(COIN_WITHDRAWAL_USD_RATE, region)} / Coin
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Coin Amount + Payout Destination */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#111827]">
                    Select Coins to Withdraw
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Minimum {MIN_WITHDRAW_COINS.toLocaleString()} coins · Maximum{' '}
                    {MAX_WITHDRAW_COINS.toLocaleString()} coins per withdrawal
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {WITHDRAW_COIN_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReceipt(null);
                        setErrorMsg('');
                        setWithdrawCoinsInput(preset);
                      }}
                      className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        calc.coins === preset
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#FAFAFA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      {preset.toLocaleString()}
                    </button>
                  ))}
                  {user && maxWithdrawable >= MIN_WITHDRAW_COINS && (
                    <button
                      type="button"
                      onClick={() => {
                        setReceipt(null);
                        setErrorMsg('');
                        setWithdrawCoinsInput(maxWithdrawable);
                      }}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        calc.coins === maxWithdrawable
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-[#FAFAFA] text-[#374151] border-[#E5E7EB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      Max ({maxWithdrawable.toLocaleString()})
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center pt-1">
                <div>
                  <label
                    htmlFor="withdraw-coins-input"
                    className="block text-xs font-medium text-[#374151] mb-1"
                  >
                    Coins to Withdraw
                  </label>
                  <input
                    id="withdraw-coins-input"
                    type="number"
                    min={MIN_WITHDRAW_COINS}
                    max={MAX_WITHDRAW_COINS}
                    step={10}
                    value={withdrawCoinsInput}
                    onChange={(e) => {
                      setReceipt(null);
                      setErrorMsg('');
                      const val = Number(e.target.value);
                      setWithdrawCoinsInput(Number.isNaN(val) ? MIN_WITHDRAW_COINS : val);
                    }}
                    className="w-full px-3.5 py-2 text-sm font-mono font-medium bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827] tabular-nums"
                  />
                </div>

                <div>
                  <p className="text-xs font-medium text-[#6B7280]">Available Coins</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#111827] tabular-nums">
                    {user ? `${coinBalance.toLocaleString()} Coins` : 'Sign in to view'}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-medium text-[#6B7280]">Cash Value</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[#111827] tabular-nums">
                    {formatCurrency(calc.payoutUsd, region)}
                  </p>
                </div>
              </div>
            </div>

            {/* Payout Destination Selector */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#111827]">
                  Payout Destination
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Transfer instantly to your PulseCoin Deposit Balance or cash out to a linked payout rail.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAYOUT_METHODS.map((method) => {
                  const active = payoutMethod === method.id;
                  const isBalance = method.id === 'Deposit Balance';
                  const isBank = method.id === 'Bank ACH Payout';
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => {
                        setPayoutMethod(method.id);
                        setReceipt(null);
                        setErrorMsg('');
                      }}
                      className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FAFAFA] border-[#111827] ring-1 ring-[#111827]'
                          : 'bg-white border-[#E5E7EB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {isBalance ? (
                          <Wallet className="w-4 h-4 text-[#111827]" />
                        ) : isBank ? (
                          <Building2 className="w-4 h-4 text-[#4B5563]" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-[#4B5563]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827] truncate">
                          {method.id}
                        </p>
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          {method.detail}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {isExternalPayout && (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="withdraw-destination-input"
                      className="text-xs font-medium text-[#374151]"
                    >
                      Payout Account Label (optional)
                    </label>
                    <span className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                      {destinationDetail.length}/80
                    </span>
                  </div>
                  <input
                    id="withdraw-destination-input"
                    type="text"
                    maxLength={80}
                    value={destinationDetail}
                    onChange={(e) => setDestinationDetail(e.target.value)}
                    placeholder={activeMethodMeta.defaultDestination}
                    className="w-full px-3.5 py-2 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Withdrawal Summary Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#111827]">
                  Withdrawal Summary
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  {payoutMethod}
                </p>
              </div>
              <TikTokCoinMark className="w-7 h-7" />
            </div>

            <div className="py-4 space-y-3 text-sm border-b border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Source Account</span>
                <span className="font-medium text-[#111827]">
                  {user ? tiktokHandle : 'Sign in required'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Coins Withdrawn</span>
                <span className="font-mono font-medium text-[#111827] tabular-nums">
                  {calc.coins.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Conversion Rate</span>
                <span className="font-mono text-xs font-medium text-[#4B5563] tabular-nums">
                  $0.0050 / Coin
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#4B5563] shrink-0">Destination</span>
                <span className="text-xs font-medium text-[#111827] truncate text-right">
                  {effectiveDestination}
                </span>
              </div>
              {user && (
                <div className="flex items-center justify-between pt-2 border-t border-[#F3F4F6]">
                  <span className="text-[#4B5563]">
                    {insufficientCoins ? 'Coin Deficit' : 'Remaining Coins'}
                  </span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      insufficientCoins ? 'text-[#DC2626]' : 'text-[#111827]'
                    }`}
                  >
                    {insufficientCoins
                      ? `-${coinShortfall.toLocaleString()} Coins`
                      : `${(coinBalance - calc.coins).toLocaleString()} Coins`}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#4B5563]">
                  Net Payout
                </span>
                <span className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">
                  {formatCurrency(calc.payoutUsd, region)}
                </span>
              </div>

              {insufficientCoins && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 text-xs text-[#92400E] space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                    <span>
                      You need{' '}
                      <strong className="font-mono tabular-nums">
                        {coinShortfall.toLocaleString()}
                      </strong>{' '}
                      more coins to withdraw {calc.coins.toLocaleString()} coins.
                    </span>
                  </div>
                  <a
                    href="#deposits"
                    className="inline-flex items-center gap-1 font-semibold text-[#B45309] hover:text-[#78350F] underline underline-offset-2"
                  >
                    <span>Buy Coins First</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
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
                      Withdrew {receipt.coinsWithdrawn.toLocaleString()} Coins ({formatCurrency(receipt.payoutUsd, region)})
                    </p>
                    <p className="mt-0.5 text-[#047857]">
                      {receipt.payoutMethod === 'Deposit Balance'
                        ? 'Credited instantly to your Deposit Balance'
                        : `Sent to ${receipt.payoutMethod}`}
                    </p>
                    <p className="mt-0.5 text-[#047857] font-mono">
                      Ref: {receipt.withdrawId}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={submitting || insufficientCoins}
                onClick={handleWithdrawSubmit}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#111827] hover:bg-[#1F2937] disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowDownToLine className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Withdrawing Coins...'
                    : user
                    ? `Withdraw ${calc.coins.toLocaleString()} Coins`
                    : 'Sign In to Withdraw'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
