import { App as Native } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { House, LayoutGrid, MessageCircle, Plus, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { startBot } from './bot';
import { L } from './i18n';
import { back, go, resetNav, useNav } from './nav';
import { getState, listingOf, showBanner, useBanner, useStore } from './store';
import type { Route, Tab } from './types';
import { Auth, Onboarding, Splash } from './screens/auth';
import { ChatPage, Messages, SwapList } from './screens/chat';
import { CategoriesTab, CategoryPage, EditPage, Favourites, Home, ListingPage, ListPage, MyListings, NOTICE_ICON, Notices, SearchPage, SellerPage } from './screens/market';
import { AboutPage, AccountPage, ActivityPage, FaqPage, LanguagePage, PasswordPage, PolicyPage, PrivacyPage, Profile, ReviewsPage, SecurityPage } from './screens/profile';

function Screen({ route: r, visible }: { route: Route; visible: boolean }) {
  switch (r.name) {
    case 'home': return <Home />;
    case 'categories': return <CategoriesTab />;
    case 'messages': return <Messages />;
    case 'profile': return <Profile />;
    case 'notices': return <Notices />;
    case 'favourites': return <Favourites />;
    case 'search': return <SearchPage q={r.q} />;
    case 'category': return <CategoryPage id={r.id} />;
    case 'list': return <ListPage category={r.category} sub={r.sub} />;
    case 'listing': return <ListingPage id={r.id} />;
    case 'seller': return <SellerPage id={r.id} />;
    case 'edit': return <EditPage id={r.id} />;
    case 'chat': return <ChatPage id={r.id} visible={visible} />;
    case 'account': return <AccountPage />;
    case 'mine': return <MyListings />;
    case 'privacy': return <PrivacyPage />;
    case 'policy': return <PolicyPage />;
    case 'security': return <SecurityPage />;
    case 'activity': return <ActivityPage />;
    case 'swaps': return <SwapList />;
    case 'history': return <SwapList history />;
    case 'reviews': return <ReviewsPage />;
    case 'faq': return <FaqPage />;
    case 'password': return <PasswordPage />;
    case 'language': return <LanguagePage />;
    case 'about': return <AboutPage />;
  }
}

function Banner() {
  const b = useBanner();
  useEffect(() => {
    if (!b || b.sticky) return;
    const t = setTimeout(() => showBanner(null), 5000);
    return () => clearTimeout(t);
  }, [b]);
  if (!b) return null;
  const Icon = NOTICE_ICON[b.kind];
  return (
    <button key={b.id} className="banner" role="status" onClick={() => { showBanner(null); if (b.to) go(b.to); }}>
      <Icon size={22} aria-hidden />
      <span className="row-text">
        <b>{b.title}</b>
        <span>{b.text}</span>
      </span>
    </button>
  );
}

const TABS: { name: Tab; Icon: typeof House; text: () => string }[] = [
  { name: 'home', Icon: House, text: () => L('Ana sayfa', 'Home') },
  { name: 'categories', Icon: LayoutGrid, text: () => L('Kategoriler', 'Categories') },
  { name: 'messages', Icon: MessageCircle, text: () => L('Mesajlar', 'Messages') },
  { name: 'profile', Icon: UserRound, text: () => L('Profil', 'Profile') },
];

function Main() {
  const nav = useNav();
  const s = useStore();
  useEffect(() => startBot(), []);
  const top = nav.stack[nav.stack.length - 1];
  const unread = s.chats.reduce((n, c) => n + c.unread, 0);
  // Pages with their own bottom row, a chat or a form, take the whole height.
  const bar = !top || !['chat', 'edit', 'listing', 'password', 'account'].includes(top.route.name);
  const tab = ({ name, Icon, text }: (typeof TABS)[number]) => {
    const n = name === 'messages' ? unread : 0;
    const on = nav.tab === name;
    return (
      <button key={name} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} aria-label={n ? L(`${text()}, ${n} okunmamış`, `${text()}, ${n} unread`) : text()} onClick={() => go({ name })}>
        <Icon size={26} strokeWidth={on ? 2.7 : 2} />
        {n > 0 && <i className="count">{n}</i>}
      </button>
    );
  };
  return (
    <>
      <div className="stage">
        {nav.seen.map((name) => (
          <div key={name} className="screen" inert={!!top || nav.tab !== name} data-off={!!top || nav.tab !== name || undefined}>
            <Screen route={{ name }} visible={!top && nav.tab === name} />
          </div>
        ))}
        {nav.stack.map((x) => (
          <div key={x.key} className="screen pushed" inert={x !== top} data-off={x !== top || undefined}>
            <Screen route={x.route} visible={x === top} />
          </div>
        ))}
      </div>
      {bar && (
        <nav className="tabbar" aria-label={L('Ana menü', 'Main menu')}>
          {TABS.slice(0, 2).map(tab)}
          <button className="plus" onClick={() => go({ name: 'edit' })} aria-label={L('İlan ver', 'Add a listing')}>
            <Plus size={30} />
          </button>
          {TABS.slice(2).map(tab)}
        </nav>
      )}
    </>
  );
}

export function App() {
  const s = useStore();
  const [splash, setSplash] = useState(() => !new URLSearchParams(location.search).has('demo'));
  useEffect(() => {
    const t = setTimeout(() => setSplash(false), 1100);
    let handle: { remove: () => void } | undefined;
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Light }).catch(() => {});
      StatusBar.setBackgroundColor({ color: '#5bc5ec' }).catch(() => {});
      Native.addListener('backButton', () => {
        if (!back()) Native.exitApp();
      }).then((h) => (handle = h));
    }
    return () => {
      clearTimeout(t);
      handle?.remove();
    };
  }, []);
  // A shared link opens its listing once the user is in.
  useEffect(() => {
    if (!s.signedIn) return resetNav();
    const id = new URLSearchParams(location.search).get('ilan');
    if (!id) return;
    if (listingOf(getState(), id)) go({ name: 'listing', id });
    history.replaceState(history.state, '', location.pathname);
  }, [s.signedIn]);
  return (
    <div className="phone">
      {splash ? <Splash /> : !s.onboarded ? <Onboarding /> : s.signedIn && s.account ? <Main /> : <Auth />}
      <Banner />
    </div>
  );
}
