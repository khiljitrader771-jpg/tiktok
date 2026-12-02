import React, { useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { handleFirestoreError, OperationType } from './lib/firestoreError';
import {
  ensureUserAndWallet,
  executeCashTopup,
  executeCoinWithdrawal,
  executeDepositPurchase,
  executeGiftSend,
  updateTikTokAccountSettings,
} from './services/walletService';
import type {
  CashTopup,
  CashWallet,
  CoinDeposit,
  CoinGift,
  CoinWallet,
  CoinWithdrawal,
  CurrencyRegion,
  DirectPaymentMethod,
  PaymentMethod,
  PayoutMethod,
  UserProfile,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { HeroVaultSection } from './components/HeroVaultSection';
import { DepositSection } from './components/DepositSection';
import { WithdrawSection } from './components/WithdrawSection';
import { GiftingSection } from './components/GiftingSection';
import { LedgerSection } from './components/LedgerSection';

function PulseCoinWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [wallet, setWallet] = useState<CoinWallet | null>(null);
  const [cashWallet, setCashWallet] = useState<CashWallet | null>(null);
  const [cashTopups, setCashTopups] = useState<CashTopup[]>([]);
  const [deposits, setDeposits] = useState<CoinDeposit[]>([]);
  const [withdrawals, setWithdrawals] = useState<CoinWithdrawal[]>([]);
  const [gifts, setGifts] = useState<CoinGift[]>([]);
  const [ledgerLoading, setLedgerLoading] = useState(false);

  // Deposit selection state (shared so GiftingSection can pre-fill deficit)
  const [depositMode, setDepositMode] = useState<'package' | 'custom'>('package');
  const [selectedPackageId, setSelectedPackageId] = useState<string>('pkg_700');
  const [customCoins, setCustomCoins] = useState<number>(1500);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfile(null);
        setWallet(null);
        setCashWallet(null);
        setCashTopups([]);
        setDeposits([]);
        setWithdrawals([]);
        setGifts([]);
        setLedgerLoading(false);
        return;
      }

      try {
        await ensureUserAndWallet(nextUser);
      } catch (err) {
        console.error('Failed to initialize user wallet:', err);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    setLedgerLoading(true);
    const uid = user.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          void ensureUserAndWallet(user).catch((err) => {
            console.error('Failed to initialize user profile:', err);
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    );

    const unsubWallet = onSnapshot(
      doc(db, 'wallets', uid),
      (snap) => {
        if (snap.exists()) {
          setWallet(snap.data() as CoinWallet);
        } else {
          void ensureUserAndWallet(user).catch((err) => {
            console.error('Failed to initialize coin wallet:', err);
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `wallets/${uid}`);
      }
    );

    const unsubCashWallet = onSnapshot(
      doc(db, 'cash_wallets', uid),
      (snap) => {
        if (snap.exists()) {
          setCashWallet(snap.data() as CashWallet);
        } else {
          void ensureUserAndWallet(user).catch((err) => {
            console.error('Failed to initialize cash wallet:', err);
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `cash_wallets/${uid}`);
      }
    );

    const topupsQuery = query(
      collection(db, 'cash_topups'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubTopups = onSnapshot(
      topupsQuery,
      (snap) => {
        const items: CashTopup[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CashTopup, 'id'>),
        }));
        setCashTopups(items);
        setLedgerLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'cash_topups');
      }
    );

    const depositsQuery = query(
      collection(db, 'deposits'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubDeposits = onSnapshot(
      depositsQuery,
      (snap) => {
        const items: CoinDeposit[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CoinDeposit, 'id'>),
        }));
        setDeposits(items);
        setLedgerLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'deposits');
      }
    );

    const giftsQuery = query(
      collection(db, 'gifts'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubGifts = onSnapshot(
      giftsQuery,
      (snap) => {
        const items: CoinGift[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CoinGift, 'id'>),
        }));
        setGifts(items);
        setLedgerLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'gifts');
      }
    );

    const withdrawalsQuery = query(
      collection(db, 'withdrawals'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const unsubWithdrawals = onSnapshot(
      withdrawalsQuery,
      (snap) => {
        const items: CoinWithdrawal[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CoinWithdrawal, 'id'>),
        }));
        setWithdrawals(items);
        setLedgerLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'withdrawals');
      }
    );

    return () => {
      unsubProfile();
      unsubWallet();
      unsubCashWallet();
      unsubTopups();
      unsubDeposits();
      unsubWithdrawals();
      unsubGifts();
    };
  }, [authReady, user]);

  const handleSignIn = useCallback(async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const handleUpdateAccount = useCallback(
    async (handle: string, nextRegion: CurrencyRegion) => {
      if (!user) return;
      await updateTikTokAccountSettings(user.uid, handle, nextRegion);
    },
    [user]
  );

  const activeHandle = wallet?.tiktokHandle || profile?.tiktokHandle || '@creator01';
  const activeRegion: CurrencyRegion = profile?.region || 'USD';
  const coinBalance = wallet?.coinBalance ?? 0;
  const cashBalanceUsd = cashWallet?.cashBalanceUsd ?? 0;

  const handleAddCashTopup = useCallback(
    async (params: {
      amountUsd: number;
      paymentMethod: DirectPaymentMethod;
    }) => {
      if (!user) {
        throw new Error('Please sign in first.');
      }
      return executeCashTopup({
        uid: user.uid,
        ...params,
      });
    },
    [user]
  );

  const handlePurchaseDeposit = useCallback(
    async (params: {
      packageName: string;
      coinsPurchased: number;
      bonusCoins: number;
      amountUsd: number;
      paymentMethod: PaymentMethod;
    }) => {
      if (!user) {
        throw new Error('Please sign in first.');
      }
      return executeDepositPurchase({
        uid: user.uid,
        tiktokHandle: activeHandle,
        ...params,
      });
    },
    [user, activeHandle]
  );

  const handleSendGift = useCallback(
    async (params: {
      recipientHandle: string;
      recipientName: string;
      giftId: string;
      giftName: string;
      unitCoins: number;
      quantity: number;
      note: string;
    }) => {
      if (!user) {
        throw new Error('Please sign in first.');
      }
      return executeGiftSend({
        uid: user.uid,
        senderHandle: activeHandle,
        ...params,
      });
    },
    [user, activeHandle]
  );

  const handleWithdrawCoins = useCallback(
    async (params: {
      coinsWithdrawn: number;
      payoutMethod: PayoutMethod;
      destinationDetail: string;
    }) => {
      if (!user) {
        throw new Error('Please sign in first.');
      }
      return executeCoinWithdrawal({
        uid: user.uid,
        tiktokHandle: activeHandle,
        ...params,
      });
    },
    [user, activeHandle]
  );

  const handleNeedMoreCoins = useCallback((deficitCoins: number) => {
    const rounded = Math.min(250000, Math.max(30, Math.ceil(deficitCoins / 10) * 10));
    setDepositMode('custom');
    setCustomCoins(rounded);
    const el = document.getElementById('deposits');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111827]">
      <TopBar
        user={user}
        authLoading={!authReady || authBusy}
        tiktokHandle={activeHandle}
        coinBalance={coinBalance}
        region={activeRegion}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onUpdateAccount={handleUpdateAccount}
      />

      {authError && (
        <div className="bg-[#FEF2F2] border-b border-[#FECACA] px-6 py-2.5 text-xs text-[#991B1B] text-center">
          {authError}
        </div>
      )}

      <main className="flex-1">
        <HeroVaultSection
          user={user}
          wallet={wallet}
          cashBalanceUsd={cashBalanceUsd}
          tiktokHandle={activeHandle}
          region={activeRegion}
          onSignIn={handleSignIn}
          onUpdateHandle={handleUpdateAccount}
        />

        <DepositSection
          user={user}
          tiktokHandle={activeHandle}
          cashBalanceUsd={cashBalanceUsd}
          region={activeRegion}
          selectedMode={depositMode}
          selectedPackageId={selectedPackageId}
          customCoins={customCoins}
          onSelectPackage={(pkgId) => {
            setDepositMode('package');
            setSelectedPackageId(pkgId);
          }}
          onSelectCustomCoins={(coins) => {
            setDepositMode('custom');
            setCustomCoins(coins);
          }}
          onSignIn={handleSignIn}
          onAddCashTopup={handleAddCashTopup}
          onPurchaseDeposit={handlePurchaseDeposit}
        />

        <WithdrawSection
          user={user}
          tiktokHandle={activeHandle}
          coinBalance={coinBalance}
          region={activeRegion}
          onSignIn={handleSignIn}
          onWithdrawCoins={handleWithdrawCoins}
        />

        <GiftingSection
          user={user}
          coinBalance={coinBalance}
          senderHandle={activeHandle}
          onSignIn={handleSignIn}
          onNeedMoreCoins={handleNeedMoreCoins}
          onSendGift={handleSendGift}
        />

        <LedgerSection
          user={user}
          loading={ledgerLoading}
          cashTopups={cashTopups}
          deposits={deposits}
          gifts={gifts}
          withdrawals={withdrawals}
          region={activeRegion}
          onSignIn={handleSignIn}
        />
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white py-8">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <p>PulseCoin · TikTok Coin Vault & Creator Gifting Studio</p>
          <div className="flex items-center gap-6">
            <a href="#overview" className="hover:text-[#111827] transition-colors">
              Overview
            </a>
            <a href="#deposits" className="hover:text-[#111827] transition-colors">
              Buy Deposit
            </a>
            <a href="#withdraw" className="hover:text-[#111827] transition-colors">
              Withdraw
            </a>
            <a href="#gifting" className="hover:text-[#111827] transition-colors">
              Gift Studio
            </a>
            <a href="#ledger" className="hover:text-[#111827] transition-colors">
              Ledger
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PulseCoinWorkspace />
    </ErrorBoundary>
  );
}
