// The Explorer Pass: a one-time purchase in the iPhone (and later Android) app that opens
// countries from long ago and the Challenges. Bought through Apple's own payment system
// (StoreKit) on the device: no payment server and no third-party service.
//
// Free for everyone: the four everyday games on every level, today's countries, every
// region, Explore, Passport and Stickers, plus one Beat the Clock round a day.
import { Capacitor } from '@capacitor/core';
import { isApp, accountUnlocked } from './platform';
import { today } from './progress';
import { store, type Advanced, type Era, type GamePrefs, type Player } from './store';
import { ed } from './edition';

/** The product ID set up in App Store Connect (a non-consumable, Family Sharing on). */
/** Each app sells its own Explorer Pass: App Store product IDs cannot be shared between two apps. */
export const PASS_PRODUCT = ed('explorer_pass', 'atlas_explorer_pass');
/** Shown until the App Store gives the local price. */
export const PASS_PRICE_FALLBACK = '$2.99';

/** What the pass opens, for the paywall and the store listing. */
export const PASS_PERKS: { icon: string; title: string; sub: string }[] = [
  { icon: '🏰', title: 'Long ago', sub: 'Countries and flags from history' },
  { icon: '⏱️', title: 'Beat the Clock', sub: 'As many as you can, as often as you like' },
  { icon: '📍', title: 'Pin Drop', sub: 'How far away is the mystery country?' },
  { icon: '🎨', title: 'Flag Colours', sub: 'Whose flag has this much of each colour?' },
  { icon: '🏘️', title: 'Neighbours', sub: 'Which country is next door?' },
];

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
  if ((globalThis as { __GH_PASS__?: boolean }).__GH_PASS__ === true) return true;
  return isApp() && (!!store.data.passOwned || accountUnlocked());
}

/** True where the pass can be bought (the app). On the website it is only described. */
export function canBuyPass(): boolean {
  return isApp();
}

export const eraLocked = (e: Era): boolean => e !== 'today' && !hasPass();
/** Pin Drop, Flag Colours and Neighbours come with the pass. (Beat the Clock: see freeClockLeft.) */
export const challengeLocked = (a: Advanced | undefined): boolean => (a === 'pin' || a === 'colours' || a === 'neighbours') && !hasPass();

/** Prefs from before the pass existed, or after a refund, fall back to what is free. */
export function freePrefs(p: GamePrefs): GamePrefs {
  if (hasPass() || !eraLocked(p.era)) return p;
  return { ...p, era: 'today' };
}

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
  if (!Capacitor.isNativePlatform()) return null;
  plugin ??= import('@capgo/native-purchases');
  return plugin;
};

let price: string | null = null;
/** The pass's price in the player's own currency, from the App Store. */
export async function passPrice(): Promise<string> {
  if (price) return price;
  const mod = native();
  if (!mod) return PASS_PRICE_FALLBACK;
  try {
    const { NativePurchases, PURCHASE_TYPE } = await mod;
    const { product } = await NativePurchases.getProduct({ productIdentifier: PASS_PRODUCT, productType: PURCHASE_TYPE.INAPP });
    price = product.priceString || PASS_PRICE_FALLBACK;
  } catch {
    return PASS_PRICE_FALLBACK;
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
    setOwned(purchases.some((t) => t.productIdentifier === PASS_PRODUCT && !t.revocationDate));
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
      if (t.productIdentifier === PASS_PRODUCT) setOwned(!t.revocationDate);
    });
  } catch {
    // The listener is a nicety; checkPass() at launch covers the rest.
  }
  await checkPass();
}

export type BuyResult = 'bought' | 'pending' | 'cancelled' | 'failed';

/** Shows Apple's own purchase sheet. */
export async function buyPass(): Promise<BuyResult> {
  const mod = native();
  if (!mod) return 'failed';
  try {
    const { NativePurchases, PURCHASE_TYPE } = await mod;
    const t = await NativePurchases.purchaseProduct({ productIdentifier: PASS_PRODUCT, productType: PURCHASE_TYPE.INAPP, quantity: 1 });
    if (t && t.productIdentifier === PASS_PRODUCT) {
      setOwned(true);
      return 'bought';
    }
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
