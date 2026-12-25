import { useSyncExternalStore } from 'react';
import { L, setLang } from './i18n';
import { demoContent, freshState } from './seed';
import type { Account, Chat, Lang, Listing, Message, Notice, NoticeKind, Offer, Route, State, Text } from './types';

const KEY = 'unipazar.v1';
const PHOTO = 'unipazar.photo.';

// A browser can refuse storage (private windows, embedded pages). The app then works for the visit only.
const memory = new Map<string, string>();
const disk = {
  get(key: string) {
    try {
      return localStorage.getItem(key) ?? memory.get(key) ?? null;
    } catch {
      return memory.get(key) ?? null;
    }
  },
  /** false when the browser has no room left */
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'QuotaExceededError') return false;
      memory.set(key, value);
      return true;
    }
  },
  remove(key: string) {
    memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {
      /* nothing was stored */
    }
  },
};

function load(): State {
  const raw = disk.get(KEY);
  if (raw) {
    try {
      const saved = JSON.parse(raw) as State;
      if (saved.v === 1 && Array.isArray(saved.listings)) return saved;
    } catch {
      /* unreadable, start again */
    }
  }
  return freshState();
}

let state = load();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());

/** "Remember me" off: the session ends with the browser tab. */
const TAB = 'unipazar.tab';
const tabAlive = () => {
  try {
    return sessionStorage.getItem(TAB) === '1';
  } catch {
    return true;
  }
};
const markTab = () => {
  try {
    sessionStorage.setItem(TAB, '1');
  } catch {
    /* no session storage */
  }
};
if (state.signedIn && !state.settings.remember && !tabAlive()) state = { ...state, signedIn: false };
setLang(state.lang);

export const getState = () => state;
export function mutate(change: (s: State) => void) {
  const next = structuredClone(state);
  change(next);
  state = next;
  disk.set(KEY, JSON.stringify(next));
  emit();
}
export const useStore = () => useSyncExternalStore((f) => (listeners.add(f), () => listeners.delete(f)), getState);

window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  state = JSON.parse(e.newValue);
  setLang(state.lang);
  emit();
});

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// ---------- photos ----------
export function savePhoto(dataUrl: string): string | null {
  const id = uid();
  return disk.set(PHOTO + id, dataUrl) ? `photo:${id}` : null;
}
export const photoUrl = (ref: string) => (ref.startsWith('photo:') ? (disk.get(PHOTO + ref.slice(6)) ?? '') : `./${ref}`);
export const dropPhotos = (refs: string[]) => refs.forEach((r) => r.startsWith('photo:') && disk.remove(PHOTO + r.slice(6)));

/** Shrinks a chosen picture so a few of them fit in the browser's storage. */
export async function readPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.78);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Pictures of a listing that was never published are left behind by a reload. */
function sweepPhotos() {
  const used = JSON.stringify(state);
  try {
    Object.keys(localStorage).filter((k) => k.startsWith(PHOTO) && !used.includes(k.slice(PHOTO.length))).forEach((k) => localStorage.removeItem(k));
  } catch {
    /* no storage, nothing to sweep */
  }
}
sweepPhotos();

// ---------- banner: the message that drops from the top ----------
export interface Banner {
  id: string;
  kind: NoticeKind;
  title: string;
  text: string;
  to?: Route;
  sticky?: boolean;
}
let banner: Banner | null = null;
const bannerListeners = new Set<() => void>();
export function showBanner(next: Omit<Banner, 'id'> | null) {
  banner = next && { ...next, id: uid() };
  bannerListeners.forEach((f) => f());
}
export const getBanner = () => banner;
export const useBanner = () => useSyncExternalStore((f) => (bannerListeners.add(f), () => bannerListeners.delete(f)), () => banner);

// ---------- notices ----------
export function addNotice(s: State, kind: NoticeKind, text: Text, to?: Route) {
  const n: Notice = { id: uid(), kind, text, at: Date.now(), read: false, to };
  s.notices = [n, ...s.notices].slice(0, 60);
}
export const markNoticesRead = () => {
  if (state.notices.some((n) => !n.read)) mutate((s) => s.notices.forEach((n) => (n.read = true)));
};

// ---------- account ----------
export const MAIL = /^[^\s@]+@(?:[a-z0-9-]+\.)*hacettepe\.edu\.tr$/i;

export const PASSWORD_RULES: { test: (p: string) => boolean; text: () => string }[] = [
  { test: (p) => p.length >= 8 && p.length <= 20, text: () => L('8-20 karakter', '8-20 characters') },
  { test: (p) => /\p{Lu}/u.test(p), text: () => L('En az 1 büyük harf', 'At least 1 capital letter') },
  { test: (p) => /\d/.test(p), text: () => L('En az 1 rakam', 'At least 1 digit') },
  { test: (p) => /[^\p{L}\d\s]/u.test(p), text: () => L('En az 1 özel karakter', 'At least 1 special character') },
];
export const strongPassword = (p: string) => PASSWORD_RULES.every((r) => r.test(p));

/** The password itself is never stored, only this salted digest. */
export async function digest(password: string, salt: string) {
  const bytes = new TextEncoder().encode(salt + password);
  if (crypto.subtle) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 60_000 }, key, 256);
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0x811c9dc5;
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return `f${h.toString(16)}`;
}

export function deviceName() {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'macOS' : 'Linux';
  const app = /; wv\)/.test(ua) ? 'UniPazar' : /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Tarayıcı';
  return `${app}, ${os}`;
}
export function log(s: State, text: Text) {
  s.activity = [{ id: uid(), at: Date.now(), text, device: deviceName() }, ...s.activity].slice(0, 40);
}

const emptyAccount = (email: string, name: string) => ({ name, email, phone: '', gender: '' as const, address: '', createdAt: Date.now() });

export async function register(email: string, name: string, password: string) {
  const salt = uid();
  const hash = await digest(password, salt);
  markTab();
  mutate((s) => {
    const clean = freshState();
    dropPhotos(s.listings.filter((l) => l.owner === 'me').flatMap((l) => l.photos));
    Object.assign(s, clean, { lang: s.lang, onboarded: true });
    s.account = { ...emptyAccount(email, name), salt, hash };
    log(s, { tr: 'Hesap oluşturuldu', en: 'Account created' });
    addNotice(s, 'welcome', { tr: 'UniPazar’a hoş geldin! İlk ilanını eklemek için ortadaki + düğmesine dokun.', en: 'Welcome to UniPazar! Tap the + in the middle to add your first listing.' }, { name: 'edit' });
  });
}
export const passwordMatches = async (password: string) => !!state.account && (await digest(password, state.account.salt)) === state.account.hash;

export async function setPassword(password: string) {
  const salt = uid();
  const hash = await digest(password, salt);
  mutate((s) => {
    if (!s.account) return;
    s.account.salt = salt;
    s.account.hash = hash;
    log(s, { tr: 'Şifre değiştirildi', en: 'Password changed' });
    if (s.settings.loginAlerts) addNotice(s, 'security', { tr: 'Şifren değiştirildi.', en: 'Your password was changed.' }, { name: 'activity' });
  });
}

export function signIn() {
  markTab();
  mutate((s) => {
    s.signedIn = true;
    log(s, { tr: 'Giriş yapıldı', en: 'Signed in' });
    if (s.settings.loginAlerts && s.activity.length > 2) {
      const device = deviceName();
      addNotice(s, 'security', { tr: `Hesabına giriş yapıldı: ${device}`, en: `New sign-in to your account: ${device}` }, { name: 'activity' });
    }
  });
}
export const signOut = () =>
  mutate((s) => {
    s.signedIn = false;
    s.jobs = [];
    s.chats.forEach((c) => (c.typing = false));
    log(s, { tr: 'Çıkış yapıldı', en: 'Signed out' });
  });

export function enterDemo() {
  markTab();
  mutate((s) => {
    const clean = freshState();
    dropPhotos(s.listings.filter((l) => l.owner === 'me').flatMap((l) => l.photos));
    Object.assign(s, clean, { lang: s.lang, onboarded: true, signedIn: true });
    const account: Account = { ...emptyAccount('demo@hacettepe.edu.tr', 'Deniz Aydın'), salt: 'demo', hash: '', createdAt: Date.now() - 90 * 86400_000, demo: true };
    s.account = account;
    demoContent(s);
    log(s, { tr: 'Demo hesabıyla girildi', en: 'Signed in with the demo account' });
  });
}

export function deleteAccount() {
  dropPhotos([...state.listings.filter((l) => l.owner === 'me').flatMap((l) => l.photos), ...state.chats.flatMap((c) => c.messages.flatMap((m) => (m.kind === 'image' ? [m.photo] : [])))]);
  mutate((s) => Object.assign(s, freshState(), { lang: s.lang, onboarded: true }));
}

export function changeLang(lang: Lang) {
  setLang(lang);
  mutate((s) => (s.lang = lang));
}

// ---------- listings ----------
/** free: on sale, held: in an accepted swap that is not handed over yet, gone: swapped */
export function stageOf(s: State, id: string): 'free' | 'held' | 'gone' {
  let stage: 'free' | 'held' | 'gone' = 'free';
  for (const o of s.offers) {
    if (o.listingId !== id && !o.giveIds.includes(id)) continue;
    if (o.status === 'done') return 'gone';
    if (o.status === 'accepted') stage = 'held';
  }
  return stage;
}
export const listingOf = (s: State, id: string) => s.listings.find((l) => l.id === id);
export const market = (s: State) => s.listings.filter((l) => stageOf(s, l.id) !== 'gone').sort((a, b) => b.createdAt - a.createdAt);

export const toggleFavourite = (id: string) =>
  mutate((s) => {
    if (s.favourites.includes(id)) {
      s.favourites = s.favourites.filter((x) => x !== id);
      return;
    }
    s.favourites = [id, ...s.favourites];
    const l = listingOf(s, id);
    // Once per account a favourite gets cheaper, so the price notice can be seen.
    const seen = s.listings.some((x) => x.oldPrice) || s.jobs.some((j) => j.type === 'priceDrop');
    if (l && l.owner !== 'me' && !seen) s.jobs.push({ id: uid(), at: Date.now() + 40_000, type: 'priceDrop', listingId: id });
  });

export function saveListing(data: Omit<Listing, 'id' | 'owner' | 'createdAt'>, id?: string) {
  const key = id ?? uid();
  mutate((s) => {
    const old = id && listingOf(s, id);
    if (old) {
      dropPhotos(old.photos.filter((p) => !data.photos.includes(p)));
      const cheaper = data.price < old.price ? old.price : undefined;
      Object.assign(old, data, { oldPrice: cheaper });
    } else {
      s.listings.unshift({ ...data, id: key, owner: 'me', createdAt: Date.now() });
      s.jobs.push({ id: uid(), at: Date.now() + 15_000, type: 'interest', listingId: key, step: 'hello' });
    }
  });
  return key;
}
export const removeListing = (id: string) =>
  mutate((s) => {
    const l = listingOf(s, id);
    if (!l || l.owner !== 'me') return;
    dropPhotos(l.photos);
    s.listings = s.listings.filter((x) => x.id !== id);
    s.offers.forEach((o) => {
      if (o.status === 'pending' && (o.listingId === id || o.giveIds.includes(id))) o.status = o.by === 'me' ? 'withdrawn' : 'declined';
    });
    s.jobs = s.jobs.filter((j) => !('listingId' in j) || j.listingId !== id);
  });

// ---------- chats and offers ----------
export function openChatWith(peer: string, listingId: string) {
  const id = `${peer}:${listingId}`;
  const known = state.chats.find((c) => c.peer === peer && c.listingId === listingId);
  if (known) return known.id;
  mutate((s) => {
    // Chats that were opened but never written in are not kept.
    s.chats = [{ id, peer, listingId, messages: [], unread: 0 }, ...s.chats.filter((c) => c.messages.length)];
  });
  return id;
}
export const chatOf = (s: State, id: string) => s.chats.find((c) => c.id === id);
type NewMessage = Message extends infer M ? (M extends Message ? Omit<M, 'id' | 'at'> : never) : never;
export function push(s: State, chat: Chat, m: NewMessage) {
  chat.messages.push({ ...m, id: uid(), at: Date.now() } as Message);
  s.chats = [chat, ...s.chats.filter((c) => c !== chat)];
}
export const readChat = (id: string) => {
  if (chatOf(state, id)?.unread) mutate((s) => (chatOf(s, id)!.unread = 0));
};

export function buildOffer(s: State, chat: Chat, by: 'me' | 'peer', giveIds: string[], cash: number): Offer {
  const l = listingOf(s, chat.listingId)!;
  s.offerNo += 1;
  return {
    id: uid(), no: s.offerNo, chatId: chat.id, by, listingId: l.id, giveIds, cash, status: 'pending', at: Date.now(),
    snapshot: { mine: l.owner === 'me', listing: l.title, gives: giveIds.map((g) => listingOf(s, g)!.title), photo: l.photos[0]?.startsWith('photo:') ? '' : (l.photos[0] ?? '') },
  };
}
/** A new offer replaces the one still waiting in the same chat. */
export function placeOffer(s: State, chat: Chat, offer: Offer) {
  s.offers.forEach((o) => {
    if (o.chatId === chat.id && o.status === 'pending') o.status = o.by === offer.by ? 'withdrawn' : 'declined';
  });
  s.offers.unshift(offer);
  push(s, chat, { from: offer.by, kind: 'offer', offerId: offer.id });
}
export function canAccept(s: State, o: Offer) {
  return [o.listingId, ...o.giveIds].every((id) => listingOf(s, id) && stageOf(s, id) === 'free');
}
export function acceptOffer(s: State, o: Offer) {
  o.status = 'accepted';
  o.at = Date.now();
  const used = new Set([o.listingId, ...o.giveIds]);
  s.offers.forEach((x) => {
    if (x !== o && x.status === 'pending' && [x.listingId, ...x.giveIds].some((id) => used.has(id))) x.status = x.by === 'me' ? 'withdrawn' : 'declined';
  });
}
export const isSwap = (o: Offer) => o.giveIds.length > 0;
