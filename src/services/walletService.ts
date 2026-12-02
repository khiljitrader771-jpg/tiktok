import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from '../firebase';
import {
  COIN_WITHDRAWAL_USD_RATE,
  MAX_WITHDRAW_COINS,
  MIN_WITHDRAW_COINS,
  generateSafeId,
  isValidTikTokHandle,
  normalizeTikTokHandle,
} from '../data/catalog';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';
import type {
  CurrencyRegion,
  DirectPaymentMethod,
  PaymentMethod,
  PayoutMethod,
} from '../types';

const initInFlightByUid = new Map<string, Promise<void>>();

function deriveDefaultHandle(user: User): string {
  const emailLocal = (user.email || 'creator').split('@')[0];
  const cleaned = emailLocal.replace(/[^a-zA-Z0-9._]/g, '').slice(0, 24) || 'creator';
  const candidate = `@${cleaned.length < 2 ? `${cleaned}01` : cleaned}`;
  return isValidTikTokHandle(candidate) ? candidate : '@creator01';
}

export async function ensureUserAndWallet(user: User): Promise<void> {
  const existingPromise = initInFlightByUid.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const runInit = async (): Promise<void> => {
    const userPath = `users/${user.uid}`;
    const walletPath = `wallets/${user.uid}`;
    const cashWalletPath = `cash_wallets/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    const walletRef = doc(db, 'wallets', user.uid);
    const cashWalletRef = doc(db, 'cash_wallets', user.uid);

    const defaultHandle = deriveDefaultHandle(user);
    const displayName = (user.displayName?.trim() || defaultHandle.slice(1)).slice(0, 80);
    const email = (user.email || 'user@example.com').slice(0, 150);

    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    let walletSnap;
    try {
      walletSnap = await getDoc(walletRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, walletPath);
    }

    let cashWalletSnap;
    try {
      cashWalletSnap = await getDoc(cashWalletRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, cashWalletPath);
    }

    if (!userSnap.exists() || !walletSnap.exists() || !cashWalletSnap.exists()) {
      const existingHandle =
        userSnap.exists() &&
        typeof userSnap.data()?.tiktokHandle === 'string' &&
        isValidTikTokHandle(userSnap.data().tiktokHandle)
          ? userSnap.data().tiktokHandle
          : defaultHandle;

      try {
        await runTransaction(db, async (tx) => {
          const currentUserDoc = await tx.get(userRef);
          const currentWalletDoc = await tx.get(walletRef);
          const currentCashWalletDoc = await tx.get(cashWalletRef);

          if (!currentUserDoc.exists()) {
            tx.set(userRef, {
              uid: user.uid,
              email,
              displayName,
              tiktokHandle: existingHandle,
              region: 'USD',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (!currentWalletDoc.exists()) {
            tx.set(walletRef, {
              ownerId: user.uid,
              tiktokHandle: existingHandle,
              coinBalance: 0,
              totalDepositedCoins: 0,
              totalDepositedUsd: 0,
              totalGiftedCoins: 0,
              lastTxId: 'init',
              lastTxType: 'init',
              updatedAt: serverTimestamp(),
            });
          }

          if (!currentCashWalletDoc.exists()) {
            tx.set(cashWalletRef, {
              ownerId: user.uid,
              cashBalanceUsd: 0,
              totalCashDepositedUsd: 0,
              totalCashSpentUsd: 0,
              lastTxId: 'init',
              lastTxType: 'init',
              updatedAt: serverTimestamp(),
            });
          }
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, userPath);
      }
    }
  };

  const promise = runInit().finally(() => {
    initInFlightByUid.delete(user.uid);
  });
  initInFlightByUid.set(user.uid, promise);
  return promise;
}

async function ensureWalletReadyForUid(uid: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (currentUser && currentUser.uid === uid) {
    await ensureUserAndWallet(currentUser);
  }
}

export async function updateTikTokAccountSettings(
  uid: string,
  rawHandle: string,
  region: CurrencyRegion
): Promise<string> {
  const normalized = normalizeTikTokHandle(rawHandle);
  if (!isValidTikTokHandle(normalized)) {
    throw new Error('TikTok handle must start with @ and use 2–30 letters, numbers, dots, or underscores.');
  }

  await ensureWalletReadyForUid(uid);

  const userRef = doc(db, 'users', uid);
  const walletRef = doc(db, 'wallets', uid);

  try {
    await runTransaction(db, async (tx) => {
      tx.update(userRef, {
        tiktokHandle: normalized,
        region,
        updatedAt: serverTimestamp(),
      });
      tx.update(walletRef, {
        tiktokHandle: normalized,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return normalized;
}

export async function executeCashTopup(params: {
  uid: string;
  amountUsd: number;
  paymentMethod: DirectPaymentMethod;
}): Promise<{ topupId: string; amountUsd: number }> {
  await ensureWalletReadyForUid(params.uid);

  const amountUsd = Number(Math.min(5000, Math.max(1, params.amountUsd)).toFixed(2));
  const topupId = generateSafeId('topup');
  const cashWalletRef = doc(db, 'cash_wallets', params.uid);
  const topupRef = doc(db, 'cash_topups', topupId);

  try {
    await runTransaction(db, async (tx) => {
      const cashSnap = await tx.get(cashWalletRef);
      if (!cashSnap.exists()) {
        throw new Error('Deposit balance wallet not initialized.');
      }
      const cw = cashSnap.data();
      const nextCashBalance = Number((Number(cw.cashBalanceUsd || 0) + amountUsd).toFixed(2));
      const nextTotalDeposited = Number((Number(cw.totalCashDepositedUsd || 0) + amountUsd).toFixed(2));

      tx.set(topupRef, {
        ownerId: params.uid,
        amountUsd,
        paymentMethod: params.paymentMethod,
        status: 'completed',
        createdAt: serverTimestamp(),
      });

      tx.update(cashWalletRef, {
        cashBalanceUsd: nextCashBalance,
        totalCashDepositedUsd: nextTotalDeposited,
        lastTxId: topupId,
        lastTxType: 'topup',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `cash_topups/${topupId}`);
  }

  return { topupId, amountUsd };
}

export async function executeDepositPurchase(params: {
  uid: string;
  tiktokHandle: string;
  packageName: string;
  coinsPurchased: number;
  bonusCoins: number;
  amountUsd: number;
  paymentMethod: PaymentMethod;
}): Promise<{ depositId: string; totalCoinsCredited: number }> {
  const normalizedHandle = normalizeTikTokHandle(params.tiktokHandle);
  if (!isValidTikTokHandle(normalizedHandle)) {
    throw new Error('Please link a valid TikTok @handle before purchasing coins.');
  }

  await ensureWalletReadyForUid(params.uid);

  const coinsPurchased = Math.min(250000, Math.max(30, Math.round(params.coinsPurchased)));
  const bonusCoins = Math.min(50000, Math.max(0, Math.round(params.bonusCoins)));
  const totalCoinsCredited = coinsPurchased + bonusCoins;
  const amountUsd = Number(Math.min(5000, Math.max(0.3, params.amountUsd)).toFixed(2));
  const safePackageName = params.packageName.trim().slice(0, 60) || 'Coin Deposit';

  const depositId = generateSafeId('dep');
  const walletRef = doc(db, 'wallets', params.uid);
  const cashWalletRef = doc(db, 'cash_wallets', params.uid);
  const depositRef = doc(db, 'deposits', depositId);

  try {
    await runTransaction(db, async (tx) => {
      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists()) {
        throw new Error('Wallet record not initialized.');
      }

      let nextCashBalance = 0;
      let nextCashSpent = 0;
      if (params.paymentMethod === 'Deposit Balance') {
        const cashSnap = await tx.get(cashWalletRef);
        if (!cashSnap.exists()) {
          throw new Error('Deposit balance wallet not initialized.');
        }
        const cw = cashSnap.data();
        const currentCash = Number(cw.cashBalanceUsd || 0);
        if (currentCash + 0.0001 < amountUsd) {
          throw new Error(
            `Insufficient deposit balance. Add $${(amountUsd - currentCash).toFixed(2)} more to buy this pack.`
          );
        }
        nextCashBalance = Math.max(0, Number((currentCash - amountUsd).toFixed(2)));
        nextCashSpent = Number((Number(cw.totalCashSpentUsd || 0) + amountUsd).toFixed(2));
      }

      const w = walletSnap.data();
      const nextBalance = Number(w.coinBalance || 0) + totalCoinsCredited;
      const nextDepositedCoins = Number(w.totalDepositedCoins || 0) + totalCoinsCredited;
      const nextDepositedUsd = Number((Number(w.totalDepositedUsd || 0) + amountUsd).toFixed(2));

      tx.set(depositRef, {
        ownerId: params.uid,
        tiktokHandle: normalizedHandle,
        packageName: safePackageName,
        coinsPurchased,
        bonusCoins,
        totalCoinsCredited,
        amountUsd,
        paymentMethod: params.paymentMethod,
        status: 'completed',
        createdAt: serverTimestamp(),
      });

      tx.update(walletRef, {
        coinBalance: nextBalance,
        totalDepositedCoins: nextDepositedCoins,
        totalDepositedUsd: nextDepositedUsd,
        lastTxId: depositId,
        lastTxType: 'deposit',
        updatedAt: serverTimestamp(),
      });

      if (params.paymentMethod === 'Deposit Balance') {
        tx.update(cashWalletRef, {
          cashBalanceUsd: nextCashBalance,
          totalCashSpentUsd: nextCashSpent,
          lastTxId: depositId,
          lastTxType: 'coin_buy',
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `deposits/${depositId}`);
  }

  return { depositId, totalCoinsCredited };
}

export async function executeGiftSend(params: {
  uid: string;
  senderHandle: string;
  recipientHandle: string;
  recipientName: string;
  giftId: string;
  giftName: string;
  unitCoins: number;
  quantity: number;
  note: string;
}): Promise<{ txId: string; totalCoins: number }> {
  const senderHandle = normalizeTikTokHandle(params.senderHandle);
  const recipientHandle = normalizeTikTokHandle(params.recipientHandle);

  if (!isValidTikTokHandle(senderHandle)) {
    throw new Error('Your linked TikTok @handle is invalid.');
  }
  if (!isValidTikTokHandle(recipientHandle)) {
    throw new Error('Recipient TikTok handle must start with @ and use 2–30 valid characters.');
  }

  await ensureWalletReadyForUid(params.uid);

  const unitCoins = Math.min(100000, Math.max(1, Math.round(params.unitCoins)));
  const quantity = Math.min(999, Math.max(1, Math.round(params.quantity)));
  const totalCoins = unitCoins * quantity;
  const safeRecipientName = (params.recipientName || recipientHandle.slice(1)).trim().slice(0, 80);
  const safeGiftId = params.giftId.trim().slice(0, 40);
  const safeGiftName = params.giftName.trim().slice(0, 60);
  const safeNote = params.note.trim().slice(0, 140);

  const txId = generateSafeId('gift');
  const walletRef = doc(db, 'wallets', params.uid);
  const giftRef = doc(db, 'gifts', txId);

  try {
    await runTransaction(db, async (tx) => {
      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists()) {
        throw new Error('Wallet record not initialized.');
      }

      const w = walletSnap.data();
      const currentBalance = Number(w.coinBalance || 0);
      if (currentBalance < totalCoins) {
        throw new Error(`Insufficient coin balance. Need ${totalCoins - currentBalance} more coins.`);
      }

      const nextBalance = currentBalance - totalCoins;
      const nextGiftedCoins = Number(w.totalGiftedCoins || 0) + totalCoins;

      tx.set(giftRef, {
        ownerId: params.uid,
        senderHandle,
        recipientHandle,
        recipientName: safeRecipientName,
        giftId: safeGiftId,
        giftName: safeGiftName,
        unitCoins,
        quantity,
        totalCoins,
        note: safeNote,
        status: 'sent',
        createdAt: serverTimestamp(),
      });

      tx.update(walletRef, {
        coinBalance: nextBalance,
        totalGiftedCoins: nextGiftedCoins,
        lastTxId: txId,
        lastTxType: 'gift',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gifts/${txId}`);
  }

  return { txId, totalCoins };
}

export async function executeCoinWithdrawal(params: {
  uid: string;
  tiktokHandle: string;
  coinsWithdrawn: number;
  payoutMethod: PayoutMethod;
  destinationDetail: string;
}): Promise<{ withdrawId: string; coinsWithdrawn: number; payoutUsd: number }> {
  const normalizedHandle = normalizeTikTokHandle(params.tiktokHandle);
  if (!isValidTikTokHandle(normalizedHandle)) {
    throw new Error('Please link a valid TikTok @handle before withdrawing coins.');
  }

  await ensureWalletReadyForUid(params.uid);

  const coinsWithdrawn = Math.min(
    MAX_WITHDRAW_COINS,
    Math.max(MIN_WITHDRAW_COINS, Math.round(params.coinsWithdrawn))
  );
  const payoutUsd = Number((coinsWithdrawn * COIN_WITHDRAWAL_USD_RATE).toFixed(2));
  const safeDestination = params.destinationDetail.trim().slice(0, 80);

  const withdrawId = generateSafeId('wd');
  const walletRef = doc(db, 'wallets', params.uid);
  const cashWalletRef = doc(db, 'cash_wallets', params.uid);
  const withdrawRef = doc(db, 'withdrawals', withdrawId);

  try {
    await runTransaction(db, async (tx) => {
      const walletSnap = await tx.get(walletRef);
      if (!walletSnap.exists()) {
        throw new Error('Wallet record not initialized.');
      }

      const w = walletSnap.data();
      const currentCoinBalance = Number(w.coinBalance || 0);
      if (currentCoinBalance < coinsWithdrawn) {
        throw new Error(
          `Insufficient coin balance. Need ${(coinsWithdrawn - currentCoinBalance).toLocaleString()} more coins to withdraw.`
        );
      }

      let nextCashBalance = 0;
      let nextTotalCashDeposited = 0;
      if (params.payoutMethod === 'Deposit Balance') {
        const cashSnap = await tx.get(cashWalletRef);
        if (!cashSnap.exists()) {
          throw new Error('Deposit balance wallet not initialized.');
        }
        const cw = cashSnap.data();
        nextCashBalance = Number((Number(cw.cashBalanceUsd || 0) + payoutUsd).toFixed(2));
        nextTotalCashDeposited = Number(
          (Number(cw.totalCashDepositedUsd || 0) + payoutUsd).toFixed(2)
        );
      }

      tx.set(withdrawRef, {
        ownerId: params.uid,
        tiktokHandle: normalizedHandle,
        coinsWithdrawn,
        payoutUsd,
        payoutMethod: params.payoutMethod,
        destinationDetail: safeDestination,
        status: 'completed',
        createdAt: serverTimestamp(),
      });

      tx.update(walletRef, {
        coinBalance: currentCoinBalance - coinsWithdrawn,
        lastTxId: withdrawId,
        lastTxType: 'withdraw',
        updatedAt: serverTimestamp(),
      });

      if (params.payoutMethod === 'Deposit Balance') {
        tx.update(cashWalletRef, {
          cashBalanceUsd: nextCashBalance,
          totalCashDepositedUsd: nextTotalCashDeposited,
          lastTxId: withdrawId,
          lastTxType: 'coin_withdraw',
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `withdrawals/${withdrawId}`);
  }

  return { withdrawId, coinsWithdrawn, payoutUsd };
}
