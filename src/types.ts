export type Lang = 'tr' | 'en';
/** Sample content comes in both languages, what the user types is a plain string. */
export type Text = string | { tr: string; en: string };

export type CategoryId = 'electronics' | 'clothing' | 'books' | 'hobby' | 'home' | 'sport';
export type Condition = 'new' | 'like' | 'good' | 'used';
export type Campus = 'beytepe' | 'sihhiye';

export interface Listing {
  id: string;
  owner: string; // 'me' or a person's id
  title: Text;
  desc: Text;
  price: number;
  oldPrice?: number;
  category: CategoryId;
  sub: string;
  condition: Condition;
  campus: Campus;
  photos: string[]; // "urun/x.webp" or "photo:<id>"
  swap: boolean;
  createdAt: number;
}

export interface Offer {
  id: string;
  no: number;
  chatId: string;
  by: 'me' | 'peer';
  /** What the listing's owner hands over. */
  listingId: string;
  /** What the other side gives for it. */
  giveIds: string[];
  cash: number;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'cancelled' | 'done';
  at: number;
  doneAt?: number;
  /** Titles stay readable in the history after a listing is deleted. */
  snapshot: { listing: Text; gives: Text[]; photo: string; mine: boolean }; // mine: the listing is the user's
}

export type Message = { id: string; at: number; from: 'me' | 'peer' | 'system' } & (
  | { kind: 'text'; text: Text }
  | { kind: 'image'; photo: string }
  | { kind: 'offer'; offerId: string }
);

export interface Chat {
  id: string;
  peer: string;
  listingId: string;
  messages: Message[];
  unread: number;
  typing?: boolean;
}

export interface Review {
  id: string;
  about: string; // 'me' or a person's id
  by: string;
  stars: number;
  text: Text;
  at: number;
  offerId?: string;
}

export type NoticeKind = 'welcome' | 'message' | 'offer' | 'price' | 'security' | 'review' | 'code';
export interface Notice {
  id: string;
  kind: NoticeKind;
  text: Text;
  at: number;
  read: boolean;
  to?: Route;
}

export interface Account {
  name: string;
  email: string;
  phone: string;
  gender: '' | 'f' | 'm' | 'x';
  address: string;
  salt: string;
  hash: string;
  createdAt: number;
  demo?: boolean;
}

export interface Settings {
  twoFactor: boolean;
  remember: boolean;
  loginAlerts: boolean;
}

export interface Activity {
  id: string;
  at: number;
  text: Text;
  device: string;
}

/** Things the sample users will do later, kept in the saved state so a reload does not lose them. */
export type Job = { id: string; at: number } & (
  | { type: 'typing'; chatId: string }
  | { type: 'say'; chatId: string; text: Text }
  | { type: 'judge'; chatId: string; offerId: string }
  | { type: 'review'; offerId: string }
  | { type: 'interest'; listingId: string; step: 'hello' | 'offer' }
  | { type: 'priceDrop'; listingId: string }
);

export interface State {
  v: 1;
  lang: Lang;
  onboarded: boolean;
  account: Account | null;
  signedIn: boolean;
  settings: Settings;
  startedAt: number;
  listings: Listing[];
  favourites: string[];
  chats: Chat[];
  offers: Offer[];
  reviews: Review[];
  notices: Notice[];
  activity: Activity[];
  searches: string[];
  jobs: Job[];
  offerNo: number;
}

export type Tab = 'home' | 'categories' | 'messages' | 'profile';

export type Route =
  | { name: Tab }
  | { name: 'notices' }
  | { name: 'favourites' }
  | { name: 'search'; q?: string }
  | { name: 'category'; id: CategoryId }
  | { name: 'list'; category?: CategoryId; sub?: string }
  | { name: 'listing'; id: string }
  | { name: 'seller'; id: string }
  | { name: 'edit'; id?: string }
  | { name: 'chat'; id: string }
  | { name: 'account' }
  | { name: 'mine' }
  | { name: 'privacy' }
  | { name: 'policy' }
  | { name: 'security' }
  | { name: 'activity' }
  | { name: 'swaps' }
  | { name: 'history' }
  | { name: 'reviews' }
  | { name: 'faq' }
  | { name: 'password' }
  | { name: 'language' }
  | { name: 'about' };
