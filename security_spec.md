# Security Specification & Threat Model

## 1. Data Invariants
1. **Identity Isolation**: Every user profile (`/users/{userId}`) and coin wallet (`/wallets/{userId}`) is strictly owned by `request.auth.uid == userId`. No user can read, list, update, or delete another user's profile, email, wallet, deposits, or gifts.
2. **Zero-Mint Wallet Creation**: New wallets created at `/wallets/{userId}` MUST initialize with `coinBalance == 0`, `totalDepositedCoins == 0`, `totalDepositedUsd == 0`, `totalGiftedCoins == 0`, `lastTxType == 'init'`, and `lastTxId == 'init'`.
3. **Atomic Deposit-to-Wallet Sync**: A `/wallets/{userId}` coin balance increase (`lastTxType == 'deposit'`) is rejected unless a brand-new `/deposits/{depositId}` document (`!exists` prior, `existsAfter` post-commit) is created in the same atomic batch/transaction with matching `ownerId` and `totalCoinsCredited`.
4. **Atomic Gift-to-Wallet Debit**: A `/gifts/{giftId}` record cannot be created unless the user's `/wallets/{userId}` is atomically debited by the exact `totalCoins` (`unitCoins * quantity`) and the resulting `coinBalance >= 0`.
5. **Atomic Withdrawal-to-Wallet Sync**: A `/withdrawals/{withdrawId}` record cannot be created unless `/wallets/{userId}` is atomically debited by `coinsWithdrawn` (`coinBalance >= 0`), `payoutUsd` matches `coinsWithdrawn * 0.005`, and if `payoutMethod == 'Deposit Balance'`, `/cash_wallets/{userId}` is atomically credited by `payoutUsd`.
6. **Immutable Financial Ledgers**: Once created, `/cash_topups/{topupId}`, `/deposits/{depositId}`, `/gifts/{giftId}`, and `/withdrawals/{withdrawId}` documents are strictly append-only (`update` and `delete` always denied).
7. **Verified Email & Server Time**: All mutations require `request.auth.token.email_verified == true` and enforce `createdAt == request.time` / `updatedAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Free Coin Mint on Wallet Create**: `create /wallets/{uid}` with `coinBalance: 50000`.
2. **Shadow Field Injection on Profile**: `create /users/{uid}` with extra field `isAdmin: true`.
3. **Cross-User Wallet Read**: Authenticated User A attempts `get /wallets/{userB}`.
4. **Unverified Email Mutation**: User with `email_verified: false` attempts `create /deposits/{id}`.
5. **Standalone Balance Inflation**: `update /wallets/{uid}` incrementing `coinBalance` without creating a matching `/deposits/{lastTxId}` in the same transaction.
6. **Deposit Replay Attack**: `update /wallets/{uid}` reusing an already-existing `depositId` in `lastTxId`.
7. **Negative Balance Gifting / Withdrawal**: `create /gifts/{id}` or `/withdrawals/{id}` + `update /wallets/{uid}` where debited coins exceed `existing.coinBalance`.
8. **Gift & Withdrawal Math Tampering**: `create /gifts/{id}` with `unitCoins: 1000, quantity: 5, totalCoins: 1` or `create /withdrawals/{id}` with `coinsWithdrawn: 100, payoutUsd: 500`.
9. **Timestamp Spoofing**: `create /deposits/{id}` with a client-supplied past timestamp instead of `request.time`.
10. **Path ID Poisoning**: `create /deposits/invalid..id!@#` or 500-char document ID.
11. **Ledger Tampering / Deletion**: Owner attempts `update` or `delete` on `/deposits/{id}`, `/gifts/{id}`, or `/withdrawals/{id}`.
12. **Blanket List Query Scraping**: Authenticated User A executes `list /deposits` or `list /withdrawals` without `where('ownerId', '==', uid)`.
