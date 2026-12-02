import React, { useState, useEffect } from 'react';
import { ArrowRight, Check, Pencil, ShieldCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CoinWallet, CurrencyRegion } from '../types';
import { formatCurrency, HERO_COIN_VAULT_IMAGE } from '../data/catalog';
import { ResilientImage, TikTokCoinMark } from './CoinArtwork';

interface HeroVaultSectionProps {
  user: User | null;
  wallet: CoinWallet | null;
  cashBalanceUsd: number;
  tiktokHandle: string;
  region: CurrencyRegion;
  onSignIn: () => void;
  onUpdateHandle: (handle: string, region: CurrencyRegion) => Promise<void>;
}

export function HeroVaultSection({
  user,
  wallet,
  cashBalanceUsd,
  tiktokHandle,
  region,
  onSignIn,
  onUpdateHandle,
}: HeroVaultSectionProps) {
  const [editingHandle, setEditingHandle] = useState(false);
  const [handleInput, setHandleInput] = useState(tiktokHandle);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setHandleInput(tiktokHandle);
  }, [tiktokHandle]);

  const coinBalance = wallet?.coinBalance ?? 0;
  const totalDepositedCoins = wallet?.totalDepositedCoins ?? 0;
  const totalGiftedCoins = wallet?.totalGiftedCoins ?? 0;

  async function handleSaveInline(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onUpdateHandle(handleInput, region);
      setEditingHandle(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid handle format.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="overview" className="pt-10 pb-12 border-b border-[#E5E7EB]">
      <div className="max-w-[1360px] mx-auto px-6">
        {/* 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Column */}
          <div className="lg:col-span-7 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium text-[#6B7280] mb-3">
                TikTok Account Coin Vault · Deposit Balance & Coin Buying · Live Creator Gifting
              </p>

              <h1
                className="font-display font-bold text-[#111827] tracking-tight leading-[1.08] max-w-2xl"
                style={{
                  fontSize: 'clamp(2.25rem, 3.8vw, 3.35rem)',
                  textWrap: 'balance',
                }}
              >
                Deposit funds, buy TikTok coins, and gift creators live.
              </h1>

              <p className="mt-5 text-base text-[#4B5563] leading-relaxed max-w-xl">
                Add funds to your deposit balance or purchase coin packs directly with web bonus tiers, then dispatch live gifts to creators from a single auditable ledger.
              </p>
            </div>

            {/* Account Connection & Primary Actions */}
            <div className="mt-8 space-y-5">
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    <span>{user ? 'Linked TikTok Account' : 'TikTok Account Preview'}</span>
                  </div>

                  {!editingHandle ? (
                    <div className="flex items-center gap-3">
                      <span className="font-display text-base font-semibold text-[#111827] truncate">
                        {user ? tiktokHandle : '@your.tiktok'}
                      </span>
                      <span className="text-xs text-[#6B7280]">
                        {user ? `${region} Billing` : 'Sign in to sync wallet'}
                      </span>
                    </div>
                  ) : (
                    <form onSubmit={handleSaveInline} className="flex items-center gap-2 mt-1">
                      <input
                        type="text"
                        value={handleInput}
                        onChange={(e) => setHandleInput(e.target.value)}
                        placeholder="@tiktokhandle"
                        maxLength={32}
                        className="px-3 py-1.5 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827] w-48"
                        autoFocus
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#111827] rounded-lg hover:bg-[#1F2937] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{saving ? 'Saving' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHandle(false);
                          setHandleInput(tiktokHandle);
                          setError('');
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] whitespace-nowrap cursor-pointer"
                      >
                        Cancel
                      </button>
                    </form>
                  )}
                  {error && <p className="text-xs text-[#DC2626] mt-1">{error}</p>}
                </div>

                {!editingHandle && (
                  user ? (
                    <button
                      type="button"
                      onClick={() => setEditingHandle(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#374151] bg-[#F3F4F6] hover:bg-[#E5E7EB] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Change @Handle</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#111827] hover:bg-[#1F2937] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Sign In with Google</span>
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#deposits"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#E11D48] hover:bg-[#BE123C] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Deposit & Buy Coins</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#withdraw"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Withdraw Coins</span>
                </a>
                <a
                  href="#gifting"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Gift Studio</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Editorial Coin Vault Image + Balance Overlay */}
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#E5E7EB] min-h-[280px] lg:min-h-[340px]">
            <ResilientImage
              src={HERO_COIN_VAULT_IMAGE}
              alt="Brushed gold creator coins stacked next to matte obsidian slate blocks"
              fallbackLabel="PulseCoin Vault"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <div className="flex items-center justify-between gap-4 mb-2">
                <span className="text-xs font-medium text-white/80">
                  Available Coin Balance
                </span>
                <span className="text-xs font-medium text-white/80 font-mono tabular-nums">
                  {user ? `${formatCurrency(cashBalanceUsd, region)} Deposit` : 'Preview Mode'}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <TikTokCoinMark className="w-8 h-8 shrink-0" />
                <span className="font-mono text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums">
                  {coinBalance.toLocaleString()}
                </span>
                <span className="text-sm font-medium text-white/75 self-end pb-1">
                  Coins
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Column KPI Strip below hero split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[#E5E7EB] bg-white rounded-xl overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB]">
          <div className="p-5">
            <p className="text-xs font-medium text-[#6B7280]">Available Coins</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#111827] tabular-nums">
              {coinBalance.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Ready for live gifting</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#6B7280]">Deposit Balance</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#111827] tabular-nums">
              {formatCurrency(cashBalanceUsd, region)}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Available to buy coins</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#6B7280]">Total Coins Bought</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#111827] tabular-nums">
              {totalDepositedCoins.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Includes web bonus coins</p>
          </div>

          <div className="p-5">
            <p className="text-xs font-medium text-[#6B7280]">Coins Gifted</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-[#111827] tabular-nums">
              {totalGiftedCoins.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#6B7280]">Sent across creator lives</p>
          </div>
        </div>
      </div>
    </section>
  );
}
