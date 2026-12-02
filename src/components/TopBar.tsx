import React, { useState, useRef, useEffect } from 'react';
import { LogIn, LogOut, UserCheck, ChevronDown } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CurrencyRegion } from '../types';
import { CURRENCY_REGIONS } from '../data/catalog';

interface TopBarProps {
  user: User | null;
  authLoading: boolean;
  tiktokHandle: string;
  coinBalance: number;
  region: CurrencyRegion;
  onSignIn: () => void;
  onSignOut: () => void;
  onUpdateAccount: (handle: string, region: CurrencyRegion) => Promise<void>;
}

export function TopBar({
  user,
  authLoading,
  tiktokHandle,
  coinBalance,
  region,
  onSignIn,
  onSignOut,
  onUpdateAccount,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [handleDraft, setHandleDraft] = useState(tiktokHandle);
  const [regionDraft, setRegionDraft] = useState<CurrencyRegion>(region);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHandleDraft(tiktokHandle);
  }, [tiktokHandle]);

  useEffect(() => {
    setRegionDraft(region);
  }, [region]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      await onUpdateAccount(handleDraft, regionDraft);
      setMenuOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save account settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-[#E5E7EB]">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <a
          href="#overview"
          className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111827] rounded-sm"
        >
          PulseCoin
        </a>

        {/* Zone 2: 4 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B5563]">
          <a
            href="#overview"
            className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Overview
          </a>
          <a
            href="#deposits"
            className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Buy Deposit
          </a>
          <a
            href="#withdraw"
            className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Withdraw
          </a>
          <a
            href="#gifting"
            className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Send Gifts
          </a>
          <a
            href="#ledger"
            className="hover:text-[#111827] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Ledger
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="relative shrink-0" ref={menuRef}>
          {!user ? (
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111827] rounded-lg hover:bg-[#1F2937] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{authLoading ? 'Connecting...' : 'Sign In'}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#111827] bg-white border border-[#E5E7EB] rounded-lg hover:bg-[#F3F4F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-expanded={menuOpen}
              >
                <UserCheck className="w-4 h-4 text-[#D97706]" />
                <span className="max-w-[140px] truncate">{tiktokHandle || '@creator'}</span>
                <span className="text-[#9CA3AF]" aria-hidden="true">·</span>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#111827]">
                  {coinBalance.toLocaleString()}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E5E7EB] rounded-xl shadow-lg p-5 z-50">
                  <div className="pb-3 mb-4 border-b border-[#E5E7EB]">
                    <p className="text-xs font-medium text-[#6B7280]">Signed in account</p>
                    <p className="text-sm font-semibold text-[#111827] truncate mt-0.5">
                      {user.email}
                    </p>
                  </div>

                  <form onSubmit={handleSaveSettings} className="space-y-3">
                    <div>
                      <label
                        htmlFor="topbar-handle-input"
                        className="block text-xs font-medium text-[#374151] mb-1"
                      >
                        Linked TikTok Handle
                      </label>
                      <input
                        id="topbar-handle-input"
                        type="text"
                        value={handleDraft}
                        onChange={(e) => setHandleDraft(e.target.value)}
                        placeholder="@yourhandle"
                        maxLength={32}
                        className="w-full px-3 py-2 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="topbar-region-select"
                        className="block text-xs font-medium text-[#374151] mb-1"
                      >
                        Display Currency
                      </label>
                      <select
                        id="topbar-region-select"
                        value={regionDraft}
                        onChange={(e) => setRegionDraft(e.target.value as CurrencyRegion)}
                        className="w-full px-3 py-2 text-sm bg-[#FAFAFA] border border-[#D1D5DB] rounded-lg focus:outline-none focus:border-[#111827]"
                      >
                        {CURRENCY_REGIONS.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {errorMsg && (
                      <p className="text-xs text-[#DC2626]">{errorMsg}</p>
                    )}

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onSignOut();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>

                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 text-xs font-medium text-white bg-[#111827] rounded-lg hover:bg-[#1F2937] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {saving ? 'Saving...' : 'Save Account'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
