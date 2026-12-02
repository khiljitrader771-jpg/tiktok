import React, { useState } from 'react';
import { CheckCircle2, Send, AlertCircle, ArrowUpRight } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { GiftCategory } from '../types';
import {
  FEATURED_CREATORS,
  GIFT_CATALOG,
  isValidTikTokHandle,
  normalizeTikTokHandle,
} from '../data/catalog';
import { GiftVisual, ResilientImage, TikTokCoinMark } from './CoinArtwork';

interface GiftingSectionProps {
  user: User | null;
  coinBalance: number;
  senderHandle: string;
  onSignIn: () => void;
  onNeedMoreCoins: (deficitCoins: number) => void;
  onSendGift: (params: {
    recipientHandle: string;
    recipientName: string;
    giftId: string;
    giftName: string;
    unitCoins: number;
    quantity: number;
    note: string;
  }) => Promise<{ txId: string; totalCoins: number }>;
}

const CATEGORIES: GiftCategory[] = ['All', 'Everyday', 'Showcase', 'Prestige'];

export function GiftingSection({
  user,
  coinBalance,
  senderHandle,
  onSignIn,
  onNeedMoreCoins,
  onSendGift,
}: GiftingSectionProps) {
  const [category, setCategory] = useState<GiftCategory>('All');
  const [selectedGiftId, setSelectedGiftId] = useState<string>('gift_galaxy');
  const [recipientMode, setRecipientMode] = useState<'featured' | 'custom'>('featured');
  const [selectedCreatorId, setSelectedCreatorId] = useState<string>(FEATURED_CREATORS[0].id);
  const [customHandle, setCustomHandle] = useState('@');
  const [customName, setCustomName] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [giftConfirmation, setGiftConfirmation] = useState<{
    txId: string;
    giftName: string;
    totalCoins: number;
    recipientHandle: string;
  } | null>(null);

  const visibleGifts =
    category === 'All'
      ? GIFT_CATALOG
      : GIFT_CATALOG.filter((g) => g.category === category);

  const activeGift =
    GIFT_CATALOG.find((g) => g.id === selectedGiftId) ?? GIFT_CATALOG[0];

  const activeCreator =
    FEATURED_CREATORS.find((c) => c.id === selectedCreatorId) ?? FEATURED_CREATORS[0];

  const targetHandle =
    recipientMode === 'featured'
      ? activeCreator.handle
      : normalizeTikTokHandle(customHandle);
  const targetName =
    recipientMode === 'featured'
      ? activeCreator.name
      : customName.trim() || targetHandle.slice(1) || 'Creator';

  const safeQty = Math.min(999, Math.max(1, Math.round(Number.isFinite(quantity) ? quantity : 1)));
  const totalCost = activeGift.coins * safeQty;
  const deficit = Math.max(0, totalCost - coinBalance);
  const hasEnoughBalance = user ? coinBalance >= totalCost : false;

  async function handleDispatchGift() {
    setErrorMsg('');
    setGiftConfirmation(null);

    if (!user) {
      onSignIn();
      return;
    }

    if (!isValidTikTokHandle(targetHandle)) {
      setErrorMsg('Enter a valid recipient TikTok @handle (2–30 letters, numbers, dots, or underscores).');
      return;
    }

    if (coinBalance < totalCost) {
      setErrorMsg(`Insufficient coin balance. Add ${deficit.toLocaleString()} coins to send this gift.`);
      return;
    }

    setSending(true);
    try {
      const res = await onSendGift({
        recipientHandle: targetHandle,
        recipientName: targetName,
        giftId: activeGift.id,
        giftName: activeGift.name,
        unitCoins: activeGift.coins,
        quantity: safeQty,
        note,
      });
      setGiftConfirmation({
        txId: res.txId,
        giftName: `${safeQty}× ${activeGift.name}`,
        totalCoins: res.totalCoins,
        recipientHandle: targetHandle,
      });
      setNote('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send gift right now.'
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="gifting" className="py-14 border-b border-[#E5E7EB]">
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              03. Creator Gift Studio
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              Choose a recipient TikTok creator and dispatch live gifts directly from your{' '}
              <span className="font-medium text-[#111827]">
                {user ? senderHandle : 'coin wallet'}
              </span>
              .
            </p>
          </div>

          {/* Interactive Segmented Category Filter */}
          <div className="inline-flex items-center gap-1 p-1 bg-[#F3F4F6] rounded-lg self-start md:self-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  category === cat
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Recipient Selector Row */}
        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 mb-3">
            <p className="text-xs font-medium text-[#374151]">
              Recipient TikTok Creator
            </p>
            <div className="inline-flex items-center gap-1 p-0.5 bg-[#F3F4F6] rounded-lg">
              <button
                type="button"
                onClick={() => setRecipientMode('featured')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  recipientMode === 'featured'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Featured Creators
              </button>
              <button
                type="button"
                onClick={() => setRecipientMode('custom')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  recipientMode === 'custom'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Custom @Handle
              </button>
            </div>
          </div>

          {recipientMode === 'featured' ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {FEATURED_CREATORS.map((creator) => {
                const selected = selectedCreatorId === creator.id;
                return (
                  <button
                    key={creator.id}
                    type="button"
                    onClick={() => {
                      setGiftConfirmation(null);
                      setSelectedCreatorId(creator.id);
                    }}
                    className={`flex items-center gap-3.5 p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-white border-[#111827] ring-1 ring-[#111827]'
                        : 'bg-white border-[#E5E7EB] hover:border-[#9CA3AF]'
                    }`}
                  >
                    <ResilientImage
                      src={creator.avatarUrl}
                      alt={creator.name}
                      fallbackLabel={creator.name}
                      className="w-12 h-12 rounded-full object-cover shrink-0 border border-[#E5E7EB]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111827] truncate">
                        {creator.name}
                      </p>
                      <p className="text-xs text-[#6B7280] truncate">
                        {creator.handle} · {creator.category}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-[#E5E7EB] rounded-xl p-4">
              <div>
                <label
                  htmlFor="custom-recipient-handle"
                  className="block text-xs font-medium text-[#374151] mb-1"
                >
                  Creator TikTok @Handle
                </label>
                <input
                  id="custom-recipient-handle"
                  type="text"
                  value={customHandle}
                  onChange={(e) => setCustomHandle(e.target.value)}
                  placeholder="@creator_handle"
                  maxLength={32}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827]"
                />
              </div>
              <div>
                <label
                  htmlFor="custom-recipient-name"
                  className="block text-xs font-medium text-[#374151] mb-1"
                >
                  Display Name (optional)
                </label>
                <input
                  id="custom-recipient-name"
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Creator Name"
                  maxLength={80}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827]"
                />
              </div>
            </div>
          )}
        </div>

        {/* Gift Catalog + Dispatch Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 8 Columns: Gift Grid */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {visibleGifts.map((gift) => {
              const isSelected = selectedGiftId === gift.id;
              return (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => {
                    setGiftConfirmation(null);
                    setErrorMsg('');
                    setSelectedGiftId(gift.id);
                  }}
                  className={`flex items-start gap-4 p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-[#111827] ring-1 ring-[#111827]'
                      : 'bg-white border-[#E5E7EB] hover:border-[#9CA3AF]'
                  }`}
                >
                  <GiftVisual
                    giftId={gift.id}
                    giftName={gift.name}
                    imageUrl={gift.imageUrl}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-semibold text-[#111827] truncate">
                        {gift.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#111827] tabular-nums shrink-0">
                        <TikTokCoinMark className="w-3.5 h-3.5" />
                        {gift.coins.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5">
                      {gift.category}
                    </p>
                    <p className="text-xs text-[#4B5563] mt-1.5 line-clamp-1">
                      {gift.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 4 Columns: Gift Dispatch Summary */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E5E7EB] rounded-2xl p-6">
            <div className="flex items-center gap-3.5 pb-4 border-b border-[#E5E7EB]">
              <GiftVisual
                giftId={activeGift.id}
                giftName={activeGift.name}
                imageUrl={activeGift.imageUrl}
                size="md"
              />
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold text-[#111827] truncate">
                  {activeGift.name}
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5 truncate">
                  To {targetHandle || '@creator'} · {activeGift.coins.toLocaleString()} Coins each
                </p>
              </div>
            </div>

            {/* Quantity & Note */}
            <div className="py-4 space-y-4 border-b border-[#E5E7EB]">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="gift-qty-input"
                    className="text-xs font-medium text-[#374151]"
                  >
                    Combo Quantity
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 5, 10, 99].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuantity(q)}
                        className={`px-2 py-0.5 text-xs font-mono rounded border transition-colors cursor-pointer ${
                          safeQty === q
                            ? 'bg-[#111827] text-white border-[#111827]'
                            : 'bg-[#FAFAFA] text-[#4B5563] border-[#E5E7EB] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {q}×
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="gift-qty-input"
                  type="number"
                  min={1}
                  max={999}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value) || 1)}
                  className="w-full px-3.5 py-2 text-sm font-mono bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827] tabular-nums"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="gift-note-input"
                    className="text-xs font-medium text-[#374151]"
                  >
                    Live Stream Note (optional)
                  </label>
                  <span className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                    {note.length}/140
                  </span>
                </div>
                <input
                  id="gift-note-input"
                  type="text"
                  maxLength={140}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Keep the live stream going!"
                  className="w-full px-3.5 py-2 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827]"
                />
              </div>
            </div>

            {/* Balance Math */}
            <div className="py-4 space-y-2.5 text-sm border-b border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Gift Total</span>
                <span className="font-mono font-semibold text-[#111827] tabular-nums">
                  {totalCost.toLocaleString()} Coins
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4B5563]">Your Balance</span>
                <span className="font-mono font-medium text-[#111827] tabular-nums">
                  {user ? `${coinBalance.toLocaleString()} Coins` : 'Sign in'}
                </span>
              </div>
              {user && (
                <div className="flex items-center justify-between pt-2 border-t border-[#F3F4F6]">
                  <span className="text-[#4B5563]">
                    {hasEnoughBalance ? 'Balance After Gift' : 'Coin Deficit'}
                  </span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      hasEnoughBalance ? 'text-[#111827]' : 'text-[#DC2626]'
                    }`}
                  >
                    {hasEnoughBalance
                      ? `${(coinBalance - totalCost).toLocaleString()} Coins`
                      : `-${deficit.toLocaleString()} Coins`}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-4 space-y-3">
              {user && !hasEnoughBalance && (
                <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg p-3 text-xs text-[#92400E] space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                    <span>
                      You need{' '}
                      <strong className="font-mono tabular-nums">
                        {deficit.toLocaleString()}
                      </strong>{' '}
                      more coins to send {safeQty}× {activeGift.name}.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNeedMoreCoins(Math.max(30, deficit))}
                    className="inline-flex items-center gap-1 font-semibold text-[#B45309] hover:text-[#78350F] underline underline-offset-2 cursor-pointer"
                  >
                    <span>Top Up {Math.max(30, deficit).toLocaleString()} Coins</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              {giftConfirmation && (
                <div className="text-xs bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-lg px-3.5 py-3 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      Sent {giftConfirmation.giftName} to {giftConfirmation.recipientHandle}
                    </p>
                    <p className="mt-0.5 text-[#047857] font-mono tabular-nums">
                      -{giftConfirmation.totalCoins.toLocaleString()} Coins · {giftConfirmation.txId}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={sending || (Boolean(user) && !hasEnoughBalance)}
                onClick={handleDispatchGift}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#111827] hover:bg-[#1F2937] disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {sending
                    ? 'Sending Gift...'
                    : user
                    ? `Send ${safeQty}× ${activeGift.name}`
                    : 'Sign In to Send Gift'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
