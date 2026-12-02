import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CashTopup,
  CoinDeposit,
  CoinGift,
  CoinWithdrawal,
  CurrencyRegion,
} from '../types';
import { formatCurrency } from '../data/catalog';

interface LedgerSectionProps {
  user: User | null;
  loading: boolean;
  cashTopups: CashTopup[];
  deposits: CoinDeposit[];
  gifts: CoinGift[];
  withdrawals: CoinWithdrawal[];
  region: CurrencyRegion;
  onSignIn: () => void;
}

type LedgerFilter = 'all' | 'cash' | 'deposits' | 'withdrawals' | 'gifts';

interface LedgerRow {
  id: string;
  type: 'cash' | 'deposit' | 'withdrawal' | 'gift';
  timestampMs: number;
  dateLabel: string;
  title: string;
  counterparty: string;
  coinDelta: number | null;
  amountLabel: string;
  statusLabel: string;
}

export function LedgerSection({
  user,
  loading,
  cashTopups,
  deposits,
  gifts,
  withdrawals,
  region,
  onSignIn,
}: LedgerSectionProps) {
  const [filter, setFilter] = useState<LedgerFilter>('all');
  const [search, setSearch] = useState('');

  const rows: LedgerRow[] = useMemo(() => {
    const topupRows: LedgerRow[] = cashTopups.map((t) => {
      const ms = t.createdAt?.toMillis ? t.createdAt.toMillis() : Date.now();
      return {
        id: t.id,
        type: 'cash',
        timestampMs: ms,
        dateLabel: new Date(ms).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        title: 'Cash Deposit',
        counterparty: `Deposit Balance · ${t.paymentMethod}`,
        coinDelta: null,
        amountLabel: `+${formatCurrency(t.amountUsd, region)}`,
        statusLabel: 'Completed',
      };
    });

    const depRows: LedgerRow[] = deposits.map((d) => {
      const ms = d.createdAt?.toMillis ? d.createdAt.toMillis() : Date.now();
      return {
        id: d.id,
        type: 'deposit',
        timestampMs: ms,
        dateLabel: new Date(ms).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        title: d.packageName,
        counterparty: `${d.tiktokHandle} · ${d.paymentMethod}`,
        coinDelta: d.totalCoinsCredited,
        amountLabel: formatCurrency(d.amountUsd, region),
        statusLabel: 'Completed',
      };
    });

    const giftRows: LedgerRow[] = gifts.map((g) => {
      const ms = g.createdAt?.toMillis ? g.createdAt.toMillis() : Date.now();
      return {
        id: g.id,
        type: 'gift',
        timestampMs: ms,
        dateLabel: new Date(ms).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        title: `${g.quantity}× ${g.giftName}`,
        counterparty: `To ${g.recipientHandle}${g.note ? ` · "${g.note}"` : ''}`,
        coinDelta: -g.totalCoins,
        amountLabel: 'Coin Debit',
        statusLabel: 'Sent',
      };
    });

    const withdrawRows: LedgerRow[] = withdrawals.map((w) => {
      const ms = w.createdAt?.toMillis ? w.createdAt.toMillis() : Date.now();
      return {
        id: w.id,
        type: 'withdrawal',
        timestampMs: ms,
        dateLabel: new Date(ms).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        title: 'Coin Withdrawal',
        counterparty: `${w.tiktokHandle} · ${w.payoutMethod}${
          w.destinationDetail ? ` (${w.destinationDetail})` : ''
        }`,
        coinDelta: -w.coinsWithdrawn,
        amountLabel:
          w.payoutMethod === 'Deposit Balance'
            ? `+${formatCurrency(w.payoutUsd, region)}`
            : `${formatCurrency(w.payoutUsd, region)} Payout`,
        statusLabel: 'Completed',
      };
    });

    return [...topupRows, ...depRows, ...withdrawRows, ...giftRows].sort(
      (a, b) => b.timestampMs - a.timestampMs
    );
  }, [cashTopups, deposits, gifts, withdrawals, region]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === 'cash' && row.type !== 'cash') return false;
      if (filter === 'deposits' && row.type !== 'deposit') return false;
      if (filter === 'withdrawals' && row.type !== 'withdrawal') return false;
      if (filter === 'gifts' && row.type !== 'gift') return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.counterparty.toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q)
      );
    });
  }, [rows, filter, search]);

  function handleExportCsv() {
    if (filteredRows.length === 0) return;
    const headers = ['ID', 'Type', 'Date', 'Item', 'Account / Details', 'Coin Delta', 'Amount', 'Status'];
    const lines = filteredRows.map((r) =>
      [
        r.id,
        r.type,
        `"${r.dateLabel}"`,
        `"${r.title.replace(/"/g, '""')}"`,
        `"${r.counterparty.replace(/"/g, '""')}"`,
        r.coinDelta === null ? '—' : r.coinDelta,
        `"${r.amountLabel}"`,
        r.statusLabel,
      ].join(',')
    );
    const csv = [headers.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulsecoin-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section id="ledger" className="py-14">
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              04. Transaction Ledger
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              Real-time record of cash deposits, coin purchases, withdrawals, and creator gifts dispatched.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-[#F3F4F6] rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Activity' },
                  { id: 'cash', label: 'Cash Deposits' },
                  { id: 'deposits', label: 'Coin Buys' },
                  { id: 'withdrawals', label: 'Withdrawals' },
                  { id: 'gifts', label: 'Gifts Sent' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filter === tab.id
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search @handle or item..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-lg focus:outline-none focus:border-[#111827] w-52"
              />
            </div>

            <button
              type="button"
              disabled={filteredRows.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111827] bg-white border border-[#E5E7EB] hover:bg-[#F3F4F6] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          {!user ? (
            <div className="p-12 text-center">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                Sign in to view your synced ledger
              </h3>
              <p className="mt-1.5 text-sm text-[#4B5563] max-w-md mx-auto">
                Your cash deposits, coin purchases, and creator gifting history are stored privately on your account.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#111827] hover:bg-[#1F2937] rounded-lg transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          ) : loading ? (
            <div className="divide-y divide-[#F3F4F6]">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="px-6 py-4 flex items-center justify-between gap-4 animate-pulse">
                  <div className="h-4 bg-[#F3F4F6] rounded w-1/4" />
                  <div className="h-4 bg-[#F3F4F6] rounded w-1/3" />
                  <div className="h-4 bg-[#F3F4F6] rounded w-20" />
                </div>
              ))}
            </div>
          ) : filteredRows.length === 0 ? (
            <div className="p-12 text-center">
              <h3 className="font-display text-base font-semibold text-[#111827]">
                No matching transactions yet
              </h3>
              <p className="mt-1.5 text-sm text-[#4B5563] max-w-md mx-auto">
                {rows.length === 0
                  ? 'Deposit funds or buy your first coin pack above to start gifting live TikTok creators.'
                  : 'Try clearing your search query or switching the activity filter.'}
              </p>
              {rows.length === 0 && (
                <a
                  href="#deposits"
                  className="inline-block mt-5 px-4 py-2 text-sm font-medium text-white bg-[#E11D48] hover:bg-[#BE123C] rounded-lg transition-colors"
                >
                  Deposit & Buy Coins
                </a>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-xs font-medium text-[#6B7280]">
                    <th className="py-3 px-6">Date</th>
                    <th className="py-3 px-4">Activity</th>
                    <th className="py-3 px-4">Account & Details</th>
                    <th className="py-3 px-4 text-right">Coins</th>
                    <th className="py-3 px-4 text-right">Billing</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6] text-sm">
                  {filteredRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-[#FAFAFA] transition-colors h-12"
                    >
                      <td className="py-3 px-6 text-xs text-[#6B7280] font-mono tabular-nums whitespace-nowrap">
                        {row.dateLabel}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#111827] whitespace-nowrap">
                        {row.title}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#4B5563] max-w-xs truncate">
                        {row.counterparty}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          row.coinDelta !== null && row.coinDelta > 0
                            ? 'text-[#16A34A]'
                            : 'text-[#111827]'
                        }`}
                      >
                        {row.coinDelta === null
                          ? '—'
                          : row.coinDelta > 0
                          ? `+${row.coinDelta.toLocaleString()}`
                          : row.coinDelta.toLocaleString()}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                          row.type === 'cash' ? 'text-[#16A34A] font-semibold' : 'text-[#4B5563]'
                        }`}
                      >
                        {row.amountLabel}
                      </td>
                      <td className="py-3 px-6 text-right text-xs font-medium text-[#374151] whitespace-nowrap">
                        {row.statusLabel}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
