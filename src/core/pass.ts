// The Explorer Pass: a one-time purchase in the iPhone and Android apps that opens
// the Challenges. Bought through the phone's own store (Apple's StoreKit or Google Play
// Billing) on the device: no payment server and no third-party service.
//
// The Android test apps (VITE_TEST_BUILD, see .github/workflows/android.yml) are not in a store,
// so there is nothing to buy: there the button opens the pass at once and nothing is charged.
//
// Free for everyone: the four everyday games on every level, today's countries and the
// ones from long ago, every region, Explore, Passport and Stickers, plus one Beat the Clock
// round a day.
import { Capacitor } from '@capacitor/core';
import type { Transaction } from '@capgo/native-purchases';
import { testSwitch } from './hooks';
import { isApp, isAndroidApp, accountUnlocked } from './platform';
import { today } from './progress';
import { store, type Advanced, type Player } from './store';
import { ed } from './edition';

/** The product ID set up in App Store Connect (a non-consumable, Family Sharing on). */
/** Each app sells its own Explorer Pass: App Store product IDs cannot be shared between two apps. */
export const PASS_PRODUCT = ed('explorer_pass', 'atlas_explorer_pass');
/** The price in the test apps, which have no shop to ask. A real app shows only what its shop says. */
export const PASS_PRICE_FALLBACK = '$2.99';

/** What the pass opens, for the paywall and the store listing. */
export const PASS_PERKS: { icon: string; title: string; sub: string }[] = [
  { icon: '⏱️', title: 'Beat the Clock', sub: 'As many as you can, as often as you like' },
  { icon: '📍', title: 'Pin Drop', sub: 'How far away is the mystery country?' },
  { icon: '🎨', title: 'Flag Colours', sub: 'Whose flag has this much of each colour?' },
  { icon: '🏘️', title: 'Neighbours', sub: 'Which country is next door?' },
];

/** An app handed out for testing: the pass opens without a payment. (Browser tests set `__GH_TEST_BUILD__`.) */
export const testBuild = (): boolean => import.meta.env.VITE_TEST_BUILD === '1' || testSwitch('__GH_TEST_BUILD__') === true;

/** The store the pass is bought from on this phone, and what a purchase there belongs to. */
export const passStore = (): { name: string; account: string } =>
  isAndroidApp() ? { name: 'Google Play', account: 'Google account' } : { name: 'The App Store', account: 'Apple Account' };

type Listener = () => void;
const listeners = new Set<Listener>();
/** Called whenever the pass is bought, restored or taken back (a refund). */
export function onPassChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function setOwned(owned: boolean): void {
  if (!!store.data.passOwned === owned) return;
  store.data.passOwned = owned;
  store.save();
  listeners.forEach((fn) => fn());
}

/** Whether this player has everything open. (Browser tests set `__GH_PASS__`.) */
export function hasPass(): boolean {
  if (testSwitch('__GH_PASS__') === true) return true;
  return isApp() && (!!store.data.passOwned || accountUnlocked());
}

/** True where the pass can be bought (the app). On the website it is only described. */
export function canBuyPass(): boolean {
  return isApp();
}

/** Pin Drop, Flag Colours and Neighbours come with the pass. (Beat the Clock: see freeClockLeft.) */
export const challengeLocked = (a: Advanced | undefined): boolean => (a === 'pin' || a === 'colours' || a === 'neighbours') && !hasPass();

// ---------------------------------------------------------------- the daily Beat the Clock round

/** One free Beat the Clock round a day, for each player. */
export function freeClockLeft(player: Player): boolean {
  return hasPass() || player.clockFreeDay !== today();
}
/** Uses today's free round (does nothing with the pass). */
export function useFreeClock(player: Player): void {
  if (hasPass()) return;
  player.clockFreeDay = today();
  store.save();
}

// ---------------------------------------------------------------- the App Store

type Purchases = typeof import('@capgo/native-purchases');
let plugin: Promise<Purchases> | null = null;
const native = (): Promise<Purchases> | null => {
  if (!Capacitor.isNativePlatform() || testBuild()) return null;
  plugin ??= import('@capgo/native-purchases');
  return plugin;
};

/**
 * True for a purchase of the pass that is paid for and has not been taken back. Google Play also
 * reports purchases that are not paid yet (cash at a shop, or waiting for a parent to approve):
 * those must not open anything. Its state is "1" once paid. Apple reports finished purchases only,
 * and gives no state.
 */
export const paidFor = (t: Pick<Transaction, 'productIdentifier' | 'revocationDate' | 'purchaseState'>): boolean =>
  t.productIdentifier === PASS_PRODUCT && !t.revocationDate && (t.purchaseState === undefined || t.purchaseState === '1');

let price: string | null = null;
/**
 * The pass's price in the player's own currency, from the shop. Nothing when the shop does not
 * answer: a guessed "$2.99" would be the wrong money in most countries. (The shop's own payment
 * sheet always shows the real price before anything is paid.)
 */
export async function passPrice(): Promise<string | null> {
  if (price) return price;
  const mod = native();
  if (!mod) return PASS_PRICE_FALLBACK;
  try {
    const { NativePurchases, PURCHASE_TYPE } = await mod;
    const { product } = await NativePurchases.getProduct({ productIdentifier: PASS_PRODUCT, productType: PURCHASE_TYPE.INAPP });
    price = product.priceString || null;
  } catch {
    return null;
  }
  return price;
}

/** Asks the App Store what this Apple Account owns (works offline from StoreKit's own cache). */
export async function checkPass(): Promise<boolean> {
  const mod = native();
  if (!mod) return hasPass();
  try {
    const { NativePurchases, PURCHASE_TYPE } = await mod;
    const { purchases } = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP, onlyCurrentEntitlements: true });
    setOwned(purchases.some(paidFor));
  } catch {
    // No answer (for example no network on first launch): keep what we knew.
  }
  return hasPass();
}

/** Starts listening for purchases that finish later (Ask to Buy, Family Sharing, refunds). */
export async function startPass(): Promise<void> {
  const mod = native();
  if (!mod) return;
  try {
    const { NativePurchases } = await mod;
    await NativePurchases.addListener('transactionUpdated', (t) => {
      if (t.productIdentifier === PASS_PRODUCT) setOwned(paidFor(t));
    });
  } catch {
    // The listener is a nicety; checkPass() at launch covers the rest.
  }
  await checkPass();
}

export type BuyResult = 'bought' | 'pending' | 'cancelled' | 'failed';

/** Shows the store's own purchase sheet. */
export async function buyPass(): Promise<BuyResult> {
  if (testBuild()) {
    setOwned(true);
    return 'bought';
  }
  const mod = native();
  if (!mod) return 'failed';
  try {
    const { NativePurchases, PURCHASE_TYPE } = await mod;
    const t = await NativePurchases.purchaseProduct({ productIdentifier: PASS_PRODUCT, productType: PURCHASE_TYPE.INAPP, quantity: 1 });
    if (t && paidFor(t)) {
      setOwned(true);
      return 'bought';
    }
    // Not paid yet: the listener opens the pass once it is.
    if (t && t.productIdentifier === PASS_PRODUCT && t.purchaseState !== undefined) return 'pending';
    return 'failed';
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).toLowerCase();
    if (msg.includes('cancel')) return 'cancelled';
    // "Ask to Buy": a parent approves later; the listener unlocks it then.
    if (msg.includes('pending') || msg.includes('deferred')) return 'pending';
    return 'failed';
  }
}

/** "Restore purchase": for a new phone, a reinstall, or a family member's pass. */
export async function restorePass(): Promise<boolean> {
  const mod = native();
  if (!mod) return hasPass();
  try {
    const { NativePurchases } = await mod;
    await NativePurchases.restorePurchases();
  } catch {
    // Fall through to what StoreKit already knows.
  }
  return checkPass();
}
