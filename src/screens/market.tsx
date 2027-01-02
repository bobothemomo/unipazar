import { ArrowRight, Bell, Camera, Check, ChevronRight, Copy, Image as ImageIcon, KeyRound, Mail, MessageCircle, MessageSquare, Pencil, Plus, Repeat2, Search, Share2, ShieldCheck, SlidersHorizontal, Star, Tag, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CAMPUSES, CATEGORIES, categoryOf, CONDITIONS, SAMPLE_PHOTOS, subOf } from '../catalog';
import { ago, day, L, money, plain, show } from '../i18n';
import { back, go, leave, swapTop } from '../nav';
import { PEOPLE, personOf } from '../seed';
import { dropPhotos, listingOf, market, markNoticesRead, mutate, openChatWith, photoUrl, readPhoto, removeListing, saveListing, savePhoto, stageOf, useStore } from '../store';
import type { Campus, CategoryId, Condition, Listing, NoticeKind, State } from '../types';
import { Avatar, BellButton, Card, Confirm, Done, Empty, Field, Grid, Header, HeartButton, Page, Photo, Price, Row, Sheet, SheetHead, Stars, useWho, Wordmark } from '../ui';

const Categories4 = ({ all = false }: { all?: boolean }) => (
  <div className="cats">
    {(all ? CATEGORIES : CATEGORIES.slice(0, 4)).map((c) => (
      <button key={c.id} className="cat" onClick={() => go({ name: 'category', id: c.id })}>
        <Photo src={c.photo} />
        <span>{show(c.name)}</span>
      </button>
    ))}
  </div>
);

export function Home() {
  const s = useStore();
  const first = s.account?.name.split(' ')[0] ?? '';
  const items = market(s).filter((l) => l.owner !== 'me');
  const cheaper = items.filter((l) => l.oldPrice && l.oldPrice > l.price);
  return (
    <Page className="home">
      <div className="hero">
        <div className="hero-row">
          <Wordmark />
          <BellButton />
        </div>
        <h1>{L(`Hoş geldin ${first}`, `Welcome ${first}`)}</h1>
        <button className="search-pill" onClick={() => go({ name: 'search' })}>
          <span>{L('Kampüste ne arıyorsun?', 'What are you looking for?')}</span>
          <i>
            <Search size={20} />
          </i>
        </button>
      </div>
      <section>
        <h2>{L('Popüler Kategoriler', 'Popular Categories')}</h2>
        <Categories4 />
      </section>
      {cheaper.length > 0 && (
        <section>
          <h2>{L('Fiyatı Düşenler', 'Price Drops')}</h2>
          <Grid items={cheaper} />
        </section>
      )}
      <section>
        <h2>{L('Yeni Eklenen Ürünler', 'New Listings')}</h2>
        <Grid items={items} />
      </section>
    </Page>
  );
}

export function CategoriesTab() {
  const s = useStore();
  const count = (id: CategoryId) => market(s).filter((l) => l.category === id && l.owner !== 'me').length;
  return (
    <Page header={<Header title={L('Kategoriler', 'Categories')} root />}>
      <div className="cat-list">
        {CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => go({ name: 'category', id: c.id })}>
            <Photo src={c.photo} />
            <b>{show(c.name)}</b>
            <small>{L(`${count(c.id)} ilan`, `${count(c.id)} ${count(c.id) === 1 ? 'listing' : 'listings'}`)}</small>
          </button>
        ))}
      </div>
    </Page>
  );
}

export function CategoryPage({ id }: { id: CategoryId }) {
  const s = useStore();
  const c = categoryOf(id);
  const items = market(s).filter((l) => l.category === id && l.owner !== 'me');
  return (
    <Page header={<Header title={show(c.name)} />}>
      <section>
        <h2>{L('Alt Kategoriler', 'Subcategories')}</h2>
        <div className="cats three">
          {c.subs.map((x) => (
            <button key={x.id} className="cat" onClick={() => go({ name: 'list', category: id, sub: x.id })}>
              <Photo src={x.photo} />
              <span>{show(x.name)}</span>
            </button>
          ))}
        </div>
      </section>
      <section>
        <div className="section-head">
          <h2>{L(`Tüm ${show(c.name)} Ürünleri`, `All ${show(c.name)}`)}</h2>
          {items.length > 4 && (
            <button className="link" onClick={() => go({ name: 'list', category: id })}>
              {L('Tümünü Gör', 'See All')}
            </button>
          )}
        </div>
        <Grid items={items.slice(0, 4)} />
      </section>
    </Page>
  );
}

// ---------- lists with filters ----------
type Sort = 'new' | 'cheap' | 'dear';
interface Filter {
  sort: Sort;
  min: string;
  max: string;
  conditions: Condition[];
  campus: Campus | '';
  swap: boolean;
}
const NONE: Filter = { sort: 'new', min: '', max: '', conditions: [], campus: '', swap: false };
const active = (f: Filter) => Number(f.sort !== 'new') + Number(!!f.min || !!f.max) + Number(f.conditions.length > 0) + Number(!!f.campus) + Number(f.swap);
function apply(items: Listing[], f: Filter) {
  const out = items.filter(
    (l) => (!f.min || l.price >= +f.min) && (!f.max || l.price <= +f.max) && (!f.conditions.length || f.conditions.includes(l.condition)) && (!f.campus || l.campus === f.campus) && (!f.swap || l.swap),
  );
  if (f.sort === 'cheap') out.sort((a, b) => a.price - b.price);
  if (f.sort === 'dear') out.sort((a, b) => b.price - a.price);
  return out;
}
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={onClick}>
    {children}
  </button>
);
const digits = (v: string, max = 6) => v.replace(/\D/g, '').replace(/^0+/, '').slice(0, max);

function FilterSheet({ open, onClose, value, onApply, count }: { open: boolean; onClose: () => void; value: Filter; onApply: (f: Filter) => void; count: (f: Filter) => number }) {
  const [f, setF] = useState(value);
  useEffect(() => {
    if (open) setF(value);
  }, [open]);
  const set = (p: Partial<Filter>) => setF({ ...f, ...p });
  const wrong = !!f.min && !!f.max && +f.min > +f.max;
  const n = count(f);
  return (
    <Sheet open={open} onClose={onClose} title={L('Sırala ve filtrele', 'Sort and filter')}>
      <SheetHead title={L('Sırala ve Filtrele', 'Sort and Filter')} onClose={onClose} />
      <div className="group">
        <h3>{L('Sıralama', 'Sort')}</h3>
        <div className="chips">
          <Chip on={f.sort === 'new'} onClick={() => set({ sort: 'new' })}>{L('En yeni', 'Newest')}</Chip>
          <Chip on={f.sort === 'cheap'} onClick={() => set({ sort: 'cheap' })}>{L('En ucuz', 'Cheapest')}</Chip>
          <Chip on={f.sort === 'dear'} onClick={() => set({ sort: 'dear' })}>{L('En pahalı', 'Most expensive')}</Chip>
        </div>
      </div>
      <div className="group">
        <h3>{L('Fiyat', 'Price')}</h3>
        <div className="pair">
          <Field label={L('En az', 'From')} inputMode="numeric" value={f.min} onChange={(v) => set({ min: digits(v) })} suffix="TL" />
          <Field label={L('En çok', 'To')} inputMode="numeric" value={f.max} onChange={(v) => set({ max: digits(v) })} suffix="TL" error={wrong ? L('En azdan küçük olamaz', 'Cannot be below "from"') : null} />
        </div>
      </div>
      <div className="group">
        <h3>{L('Durumu', 'Condition')}</h3>
        <div className="chips">
          {(Object.keys(CONDITIONS) as Condition[]).map((c) => (
            <Chip key={c} on={f.conditions.includes(c)} onClick={() => set({ conditions: f.conditions.includes(c) ? f.conditions.filter((x) => x !== c) : [...f.conditions, c] })}>
              {show(CONDITIONS[c])}
            </Chip>
          ))}
        </div>
      </div>
      <div className="group">
        <h3>{L('Kampüs', 'Campus')}</h3>
        <div className="chips">
          {(Object.keys(CAMPUSES) as Campus[]).map((c) => (
            <Chip key={c} on={f.campus === c} onClick={() => set({ campus: f.campus === c ? '' : c })}>
              {show(CAMPUSES[c])}
            </Chip>
          ))}
          <Chip on={f.swap} onClick={() => set({ swap: !f.swap })}>{L('Takasa açık', 'Open to swaps')}</Chip>
        </div>
      </div>
      <div className="pair">
        <button className="btn line" onClick={() => setF(NONE)}>{L('Temizle', 'Clear')}</button>
        <button className="btn" disabled={wrong} onClick={() => { onApply(f); onClose(); }}>
          {L(`${n} ilanı göster`, `Show ${n}`)}
        </button>
      </div>
    </Sheet>
  );
}

function Results({ items, empty }: { items: Listing[]; empty: React.ReactNode }) {
  const [f, setF] = useState(NONE);
  const [open, setOpen] = useState(false);
  const shown = apply(items, f);
  const n = active(f);
  if (!items.length) return <>{empty}</>;
  return (
    <>
      <div className="result-bar">
        <span role="status">{L(`${shown.length} ilan`, `${shown.length} listing${shown.length === 1 ? '' : 's'}`)}</span>
        <button className={`chip ${n ? 'on' : ''}`} onClick={() => setOpen(true)}>
          <SlidersHorizontal size={18} />
          {L('Filtrele', 'Filter')}
          {n > 0 && ` (${n})`}
        </button>
      </div>
      {shown.length ? (
        <Grid items={shown} />
      ) : (
        <Empty title={L('Bu filtrelere uyan ilan yok', 'Nothing matches these filters')} text={L('Fiyat aralığını genişletmeyi dene.', 'Try a wider price range.')} action={L('Filtreleri Temizle', 'Clear Filters')} onAction={() => setF(NONE)} />
      )}
      <FilterSheet open={open} onClose={() => setOpen(false)} value={f} onApply={setF} count={(x) => apply(items, x).length} />
    </>
  );
}

export function ListPage({ category, sub }: { category?: CategoryId; sub?: string }) {
  const s = useStore();
  const items = market(s).filter((l) => (!category || l.category === category) && (!sub || l.sub === sub) && l.owner !== 'me');
  const title = category ? (sub ? show(subOf(category, sub)!.name) : show(categoryOf(category).name)) : L('Tüm İlanlar', 'All Listings');
  return (
    <Page header={<Header title={title} />}>
      <Results
        items={items}
        empty={<Empty title={L('Burada henüz ilan yok', 'No listings here yet')} text={L('Evinde duran bir şey varsa ilk ilanı sen ver.', 'If you have something at home, add the first listing.')} action={L('İlan Ver', 'Add a Listing')} onAction={() => go({ name: 'edit' })} />}
      />
    </Page>
  );
}

// ---------- search ----------
const words = (l: Listing) => {
  const t = (x: Listing['title']) => (typeof x === 'string' ? x : `${x.tr} ${x.en}`);
  const c = categoryOf(l.category);
  return plain(`${t(l.title)} ${t(l.desc)} ${t(c.name)} ${t(subOf(l.category, l.sub)?.name ?? '')}`);
};
const find = (items: Listing[], q: string) => {
  const parts = plain(q).split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  const hit = items.filter((l) => {
    const w = words(l);
    return parts.every((p) => w.includes(p));
  });
  const inTitle = (l: Listing) => (plain(show(l.title)).includes(parts[0]) ? 0 : 1);
  return hit.sort((a, b) => inTitle(a) - inTitle(b));
};

export function SearchPage({ q: initial = '' }: { q?: string }) {
  const s = useStore();
  const [q, setQ] = useState(initial);
  const [sent, setSent] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  const items = market(s).filter((l) => l.owner !== 'me');
  const live = q.trim() && q !== sent ? find(items, q) : [];
  const names = [...new Set(live.map((l) => show(l.title)))].slice(0, 6);
  useEffect(() => {
    if (!initial) input.current?.focus();
  }, []);
  const send = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setQ(t);
    setSent(t);
    input.current?.blur();
    mutate((d) => (d.searches = [t, ...d.searches.filter((x) => plain(x) !== plain(t))].slice(0, 6)));
  };
  return (
    <Page header={<Header title={L('Ara', 'Search')} />}>
      <form className="search-pill" onSubmit={(e) => { e.preventDefault(); send(q); }} role="search">
        <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Ürün, kategori…', 'Item, category…')} aria-label={L('İlan ara', 'Search listings')} enterKeyHint="search" maxLength={60} />
        {q && (
          <button type="button" className="icon-btn" onClick={() => { setQ(''); setSent(''); input.current?.focus(); }} aria-label={L('Aramayı temizle', 'Clear search')}>
            <X size={20} />
          </button>
        )}
        <button className="go" aria-label={L('Ara', 'Search')}>
          <Search size={20} />
        </button>
      </form>
      {q && q === sent ? (
        <Results items={find(items, sent)} empty={<Empty title={L(`"${sent}" için ilan yok`, `Nothing found for "${sent}"`)} text={L('Daha kısa bir kelime dene ya da kategorilere bak.', 'Try a shorter word or browse the categories.')} action={L('Kategorilere Bak', 'Browse Categories')} onAction={() => go({ name: 'categories' })} />} />
      ) : q.trim() ? (
        <div className="suggest">
          {names.map((n) => (
            <Row key={n} icon={<Search size={20} />} title={n} onClick={() => send(n)} />
          ))}
          <Row icon={<ArrowRight size={20} />} title={L(`"${q.trim()}" ara`, `Search for "${q.trim()}"`)} onClick={() => send(q)} />
        </div>
      ) : (
        <>
          {s.searches.length > 0 && (
            <section>
              <div className="section-head">
                <h2>{L('Son Aramalar', 'Recent Searches')}</h2>
                <button className="link" onClick={() => mutate((d) => (d.searches = []))}>{L('Temizle', 'Clear')}</button>
              </div>
              <div className="chips">
                {s.searches.map((x) => (
                  <Chip key={x} on={false} onClick={() => send(x)}>{x}</Chip>
                ))}
              </div>
            </section>
          )}
          <section>
            <h2>{L('Kategoriler', 'Categories')}</h2>
            <Categories4 all />
          </section>
        </>
      )}
    </Page>
  );
}

// ---------- one listing ----------
export function Gallery({ photos, title }: { photos: string[]; title: string }) {
  const [at, setAt] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const move = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: 'smooth' });
  return (
    <div className="gallery">
      <div className="gallery-strip" ref={strip} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} tabIndex={photos.length > 1 ? 0 : -1}>
        {photos.map((p, i) => (
          <Photo key={p} src={p} alt={L(`${title}, ${i + 1}. fotoğraf`, `${title}, photo ${i + 1}`)} />
        ))}
      </div>
      {photos.length > 1 && (
        <div className="dots">
          {photos.map((p, i) => (
            <button key={p} className={i === at ? 'on' : ''} onClick={() => move(i)} aria-label={L(`${i + 1}. fotoğraf`, `Photo ${i + 1}`)} />
          ))}
        </div>
      )}
    </div>
  );
}

const SITE = 'https://bobothemomo.github.io/projects/unipazar/app/';
function ShareSheet({ l, open, onClose }: { l: Listing; open: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const title = show(l.title);
  // A listing the user added exists on this device only, a link to it would lead nowhere.
  const link = l.owner === 'me' ? '' : `${SITE}?ilan=${l.id}`;
  const text = `${title}, ${money(l.price)}, UniPazar${link ? `\n${link}` : ''}`;
  const e = encodeURIComponent;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link || text);
    } catch {
      const t = document.createElement('textarea');
      t.value = link || text;
      document.body.append(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const open_ = (url: string) => {
    window.open(url, '_blank', 'noopener');
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={L('Paylaş', 'Share')}>
      <SheetHead title={L('Paylaş', 'Share')} onClose={onClose} />
      <div className="share">
        <button onClick={() => open_(`mailto:?subject=${e(title)}&body=${e(text)}`)}><i><Mail size={24} /></i>{L('E-posta', 'E-mail')}</button>
        <button onClick={() => open_(`sms:?body=${e(text)}`)}><i><MessageSquare size={24} /></i>SMS</button>
        <button onClick={copy}><i>{copied ? <Check size={24} /> : <Copy size={24} />}</i><span role="status">{copied ? L('Kopyalandı', 'Copied') : link ? L('Bağlantı Kopyala', 'Copy Link') : L('Metni Kopyala', 'Copy Text')}</span></button>
        <button onClick={() => open_(`https://wa.me/?text=${e(text)}`)}><i><MessageCircle size={24} /></i>WhatsApp</button>
      </div>
      {!link && <p className="demo-note">{L('Kendi ilanların yalnızca bu cihazda durduğu için bağlantı değil, metin paylaşılır.', 'Your own listings stay on this device, so the text is shared instead of a link.')}</p>}
    </Sheet>
  );
}

const rating = (s: State, id: string) => {
  const all = s.reviews.filter((r) => r.about === id);
  return { count: all.length, mean: all.length ? all.reduce((n, r) => n + r.stars, 0) / all.length : 0 };
};
export const Rating = ({ id }: { id: string }) => {
  const s = useStore();
  const r = rating(s, id);
  if (!r.count) return <small>{L('Henüz değerlendirme yok', 'No reviews yet')}</small>;
  return (
    <small className="rating">
      <Star size={16} className="on" />
      {r.mean.toLocaleString(L('tr', 'en'), { maximumFractionDigits: 1 })} · {L(`${r.count} değerlendirme`, `${r.count} review${r.count === 1 ? '' : 's'}`)}
    </small>
  );
};

export function ListingPage({ id }: { id: string }) {
  const s = useStore();
  const l = listingOf(s, id);
  const [share, setShare] = useState(false);
  const [remove, setRemove] = useState(false);
  const who = useWho(l?.owner ?? 'me');
  if (!l)
    return (
      <Page header={<Header title={L('İlan', 'Listing')} />}>
        <Empty title={L('Bu ilan kaldırılmış', 'This listing was removed')} text={L('Sahibi ilanı silmiş olabilir.', 'The owner may have deleted it.')} action={L('Ana Sayfaya Dön', 'Go Home')} onAction={() => go({ name: 'home' })} />
      </Page>
    );
  const mine = l.owner === 'me';
  const stage = stageOf(s, id);
  const c = categoryOf(l.category);
  const sub = subOf(l.category, l.sub);
  const more = market(s).filter((x) => x.category === l.category && x.id !== id && x.owner !== 'me').slice(0, 4);
  const write = (offer: boolean) => {
    const chat = openChatWith(l.owner, l.id);
    if (offer) sessionOffer = chat;
    go({ name: 'chat', id: chat });
  };
  return (
    <Page
      header={
        <Header
          title={L('İlan', 'Listing')}
          right={
            <button className="icon-btn" onClick={() => setShare(true)} aria-label={L('Paylaş', 'Share')}>
              <Share2 size={23} />
            </button>
          }
        />
      }
      foot={
        mine ? (
          stage === 'free' && (
            <div className="pair">
              <button className="btn line danger-text" onClick={() => setRemove(true)}>
                <Trash2 size={20} />
                {L('Sil', 'Delete')}
              </button>
              <button className="btn" onClick={() => go({ name: 'edit', id })}>
                <Pencil size={20} />
                {L('Düzenle', 'Edit')}
              </button>
            </div>
          )
        ) : stage === 'gone' ? undefined : (
          <div className="pair">
            {stage === 'free' && (
              <button className="btn line" onClick={() => write(true)}>
                <Repeat2 size={20} />
                {L('Teklif Ver', 'Make Offer')}
              </button>
            )}
            <button className="btn" onClick={() => write(false)}>
              {L('Mesaj Gönder', 'Send Message')}
            </button>
          </div>
        )
      }
    >
      <div className="listing">
        <h2 className="listing-title">{show(l.title)}</h2>
        <p className="muted">{show(CAMPUSES[l.campus])}</p>
        <Gallery photos={l.photos} title={show(l.title)} />
        <div className="listing-price">
          <Price l={l} />
          {!mine && <HeartButton id={id} big />}
        </div>
        {stage !== 'free' && (
          <p className="notice-line">{stage === 'held' ? L('Bu ürün için anlaşıldı, teslim bekleniyor.', 'A deal was made for this item, hand-over is pending.') : L('Bu ürün yeni sahibini buldu.', 'This item has a new owner.')}</p>
        )}
        <p className="crumbs">
          <button className="link inline" onClick={() => go({ name: 'category', id: l.category })}>{show(c.name)}</button>
          {sub && (
            <>
              <ChevronRight size={16} aria-hidden />
              <button className="link inline" onClick={() => go({ name: 'list', category: l.category, sub: sub.id })}>{show(sub.name)}</button>
            </>
          )}
        </p>
        <h3>{L('Ürün Detayı', 'Details')}</h3>
        <p className="desc">{show(l.desc)}</p>
        <dl className="facts">
          <div><dt>{L('Durumu', 'Condition')}</dt><dd>{show(CONDITIONS[l.condition])}</dd></div>
          <div><dt>{L('Takas', 'Swap')}</dt><dd>{l.swap ? L('Takasa açık', 'Open to swaps') : L('Yalnızca satılık', 'For sale only')}</dd></div>
          <div><dt>{L('İlan Tarihi', 'Listed on')}</dt><dd>{day(l.createdAt)}</dd></div>
        </dl>
        {!mine && (
          <>
            <h3>{L('İlan Sahibi', 'Owner')}</h3>
            <button className="owner" onClick={() => go({ name: 'seller', id: l.owner })}>
              <Avatar name={who.name} colour={who.colour} />
              <span className="row-text">
                <b>{who.name}</b>
                <Rating id={l.owner} />
              </span>
              <ChevronRight size={22} aria-hidden />
            </button>
            {more.length > 0 && (
              <>
                <h3>{L('Benzer İlanlar', 'Similar Listings')}</h3>
                <Grid items={more} />
              </>
            )}
          </>
        )}
      </div>
      <ShareSheet l={l} open={share} onClose={() => setShare(false)} />
      <Confirm
        open={remove} onClose={() => setRemove(false)} danger
        title={L('Bu ilanı silmek istiyor musun?', 'Delete this listing?')}
        text={L('İlan ve fotoğrafları silinir, bekleyen teklifler kapanır.', 'The listing and its photos are deleted and waiting offers are closed.')}
        yes={L('İlanı Sil', 'Delete Listing')}
        onYes={() => { leave(); removeListing(id); }}
      />
    </Page>
  );
}
/** Set when a chat is opened with "make an offer": the chat then starts with the form open. */
let sessionOffer: string | null = null;
export const takeOfferWish = (chat: string) => {
  const yes = sessionOffer === chat;
  if (yes) sessionOffer = null;
  return yes;
};

export function SellerPage({ id }: { id: string }) {
  const s = useStore();
  const p = personOf(id) ?? PEOPLE[0];
  const items = market(s).filter((l) => l.owner === id);
  const reviews = s.reviews.filter((r) => r.about === id);
  return (
    <Page header={<Header title={L('Satıcı', 'Seller')} />}>
      <div className="person">
        <Avatar name={p.name} colour={p.colour} size={84} />
        <h2>{p.name}</h2>
        <p className="muted">{show(p.dept)}, {show(CAMPUSES[p.campus])}</p>
        <Rating id={id} />
        <p className="tag">{L('Örnek kullanıcı', 'Sample user')}</p>
      </div>
      <section>
        <h2>{L('İlanları', 'Listings')}</h2>
        {items.length ? <Grid items={items} /> : <p className="muted">{L('Şu an açık ilanı yok.', 'No open listings right now.')}</p>}
      </section>
      <section>
        <h2>{L('Değerlendirmeler', 'Reviews')}</h2>
        <ReviewList items={reviews} />
      </section>
    </Page>
  );
}

export function ReviewList({ items }: { items: State['reviews'] }) {
  const s = useStore();
  if (!items.length) return <p className="muted">{L('Henüz değerlendirme yok.', 'No reviews yet.')}</p>;
  return (
    <ul className="reviews">
      {items.map((r) => {
        const p = personOf(r.by);
        const name = p?.name ?? s.account?.name ?? '';
        return (
          <li key={r.id}>
            <Avatar name={name} colour={p?.colour} size={44} />
            <div>
              <b>{name}</b>
              <span className="review-line"><Stars value={r.stars} size={16} /> <small>{ago(r.at)}</small></span>
              {show(r.text) && <p>{show(r.text)}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ---------- favourites and notifications ----------
export function Favourites() {
  const s = useStore();
  const items = s.favourites.map((id) => listingOf(s, id)).filter((l): l is Listing => !!l);
  return (
    <Page header={<Header title={L('Favoriler', 'Favourites')} />}>
      {items.length ? (
        <Grid items={items} />
      ) : (
        <Empty title={L('Henüz favorin yok', 'No favourites yet')} text={L('Bir ilanın kalbine dokun, fiyatı düşünce haber verelim.', 'Tap the heart on a listing and we tell you when its price drops.')} action={L('İlanlara Bak', 'Browse Listings')} onAction={() => go({ name: 'home' })} />
      )}
    </Page>
  );
}

export const NOTICE_ICON: Record<NoticeKind, typeof Bell> = { welcome: Bell, message: MessageCircle, offer: Repeat2, price: Tag, security: ShieldCheck, review: Star, code: KeyRound };
export function Notices() {
  const s = useStore();
  const [ask, setAsk] = useState(false);
  const fresh = useRef(new Set(s.notices.filter((n) => !n.read).map((n) => n.id)));
  useEffect(() => () => markNoticesRead(), []);
  return (
    <Page
      header={
        <Header
          title={L('Bildirimler', 'Notifications')} plain
          right={s.notices.length > 0 && <button className="link" onClick={() => setAsk(true)}>{L('Hepsini Sil', 'Delete All')}</button>}
        />
      }
    >
      {s.notices.length ? (
        <ul className="notices">
          {s.notices.map((n) => {
            const Icon = NOTICE_ICON[n.kind];
            return (
              <li key={n.id}>
                <button onClick={() => { mutate((d) => { const x = d.notices.find((y) => y.id === n.id); if (x) x.read = true; }); fresh.current.delete(n.id); if (n.to) go(n.to); }}>
                  <Icon size={22} aria-hidden />
                  <span className="row-text">
                    {show(n.text)}
                    <small>{ago(n.at)}</small>
                  </span>
                  {(!n.read || fresh.current.has(n.id)) && <i className="dot" role="img" aria-label={L('Yeni', 'New')} />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title={L('Bildirimin yok', 'No notifications')} text={L('Teklifler, fiyat düşüşleri ve değerlendirmeler burada görünür.', 'Offers, price drops and reviews show up here.')} />
      )}
      <Confirm open={ask} onClose={() => setAsk(false)} danger title={L('Tüm bildirimler silinsin mi?', 'Delete all notifications?')} yes={L('Hepsini Sil', 'Delete All')} onYes={() => mutate((d) => (d.notices = []))} />
    </Page>
  );
}

// ---------- add or edit ----------
interface Draft {
  photos: string[];
  title: string;
  category: CategoryId | '';
  sub: string;
  condition: Condition | '';
  campus: Campus;
  price: string;
  desc: string;
  swap: boolean;
}
const blank = (): Draft => ({ photos: [], title: '', category: '', sub: '', condition: '', campus: 'beytepe', price: '', desc: '', swap: true });
/** An unfinished listing is still there when the user comes back to the form. */
let kept: Draft | null = null;

export function EditPage({ id }: { id?: string }) {
  const s = useStore();
  const old = id ? listingOf(s, id) : undefined;
  const [d, setD] = useState<Draft>(() =>
    old ? { photos: old.photos, title: show(old.title), category: old.category, sub: old.sub, condition: old.condition, campus: old.campus, price: String(old.price), desc: show(old.desc), swap: old.swap } : (kept ?? blank()),
  );
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [pick, setPick] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [done, setDone] = useState('');
  const camera = useRef<HTMLInputElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLDivElement>(null);
  const touch = useMemo(() => window.matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/.test(navigator.userAgent), []);
  const set = (p: Partial<Draft>) => {
    const next = { ...d, ...p };
    setD(next);
    if (!id) kept = next;
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p))));
  };
  const add = async (list: FileList | null) => {
    setPick(false);
    if (!list?.length) return;
    setPhotoError('');
    const next = [...d.photos];
    for (const file of [...list].slice(0, 3 - next.length)) {
      try {
        const ref = savePhoto(await readPhoto(file));
        if (!ref) {
          setPhotoError(L('Bu cihazda yer kalmadı. Eski ilanlarından birini silip tekrar dene.', 'There is no room left on this device. Delete an old listing and try again.'));
          break;
        }
        next.push(ref);
      } catch {
        setPhotoError(L('Bu dosya açılamadı. JPG ya da PNG bir fotoğraf seç.', 'This file could not be opened. Choose a JPG or PNG photo.'));
      }
    }
    set({ photos: next });
  };
  const submit = () => {
    const e: typeof errors = {};
    if (!d.photos.length) e.photos = L('En az bir fotoğraf ekle.', 'Add at least one photo.');
    if (d.title.trim().length < 3) e.title = L('En az 3 harflik bir başlık yaz.', 'Write a title of at least 3 letters.');
    if (!d.category) e.category = L('Bir kategori seç.', 'Choose a category.');
    else if (!d.sub) e.sub = L('Bir alt kategori seç.', 'Choose a subcategory.');
    if (!d.condition) e.condition = L('Ürünün durumunu seç.', 'Choose the condition.');
    if (!+d.price) e.price = L('Bir fiyat yaz.', 'Enter a price.');
    setErrors(e);
    if (Object.keys(e).length) {
      setTimeout(() => form.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
      return;
    }
    const same = old && d.title.trim() === show(old.title) ? old.title : d.title.trim();
    const sameDesc = old && d.desc.trim() === show(old.desc) ? old.desc : d.desc.trim() || L('Açıklama eklenmemiş.', 'No description.');
    const key = saveListing({ photos: d.photos, title: same, category: d.category as CategoryId, sub: d.sub, condition: d.condition as Condition, campus: d.campus, price: +d.price, desc: sameDesc, swap: d.swap }, id);
    if (id) return back();
    kept = null;
    setDone(key);
  };
  const note = (k: keyof Draft) => errors[k] && <p className="form-error" role="alert">{errors[k]}</p>;
  return (
    <Page
      header={<Header title={id ? L('İlanı Düzenle', 'Edit Listing') : L('Ürün Ekle', 'Add a Listing')} plain />}
      foot={<button className="btn" onClick={submit}>{id ? L('Değişiklikleri Kaydet', 'Save Changes') : L('İlanı Yayınla', 'Publish Listing')}</button>}
    >
      <div className="edit" ref={form}>
        <div className="photos">
          {d.photos.map((p, i) => (
            <div key={p} className="shot">
              <img src={photoUrl(p)} alt={L(`${i + 1}. fotoğraf`, `Photo ${i + 1}`)} />
              <button className="shot-x" aria-label={L(`${i + 1}. fotoğrafı kaldır`, `Remove photo ${i + 1}`)} onClick={() => { if (!old?.photos.includes(p)) dropPhotos([p]); set({ photos: d.photos.filter((x) => x !== p) }); }}>
                <X size={18} />
              </button>
              {i === 0 && <span className="flag">{L('Kapak', 'Cover')}</span>}
            </div>
          ))}
          {d.photos.length < 3 && (
            <button className={`shot-add ${d.photos.length ? '' : 'wide'}`} onClick={() => setPick(true)}>
              <Camera size={d.photos.length ? 28 : 44} strokeWidth={1.8} />
              {d.photos.length ? L('Ekle', 'Add') : L('Fotoğraf Yükle', 'Upload Photo')}
              {!d.photos.length && <small>{L('En fazla 3 fotoğraf', 'Up to 3 photos')}</small>}
            </button>
          )}
        </div>
        {photoError && <p className="form-error" role="alert">{photoError}</p>}
        {note('photos')}
        <Field label={L('Başlık', 'Title')} value={d.title} onChange={(title) => set({ title })} maxLength={50} error={errors.title} placeholder={L('Örneğin: Masa lambası', 'For example: Desk lamp')} />
        <div className="group">
          <h3>{L('Kategori', 'Category')}</h3>
          <div className="chips">
            {CATEGORIES.map((c) => <Chip key={c.id} on={d.category === c.id} onClick={() => set({ category: c.id, sub: c.id === d.category ? d.sub : '' })}>{show(c.name)}</Chip>)}
          </div>
          {note('category')}
        </div>
        {d.category && (
          <div className="group">
            <h3>{L('Alt Kategori', 'Subcategory')}</h3>
            <div className="chips">
              {categoryOf(d.category).subs.map((c) => <Chip key={c.id} on={d.sub === c.id} onClick={() => set({ sub: c.id })}>{show(c.name)}</Chip>)}
            </div>
            {note('sub')}
          </div>
        )}
        <div className="group">
          <h3>{L('Durumu', 'Condition')}</h3>
          <div className="chips">
            {(Object.keys(CONDITIONS) as Condition[]).map((c) => <Chip key={c} on={d.condition === c} onClick={() => set({ condition: c })}>{show(CONDITIONS[c])}</Chip>)}
          </div>
          {note('condition')}
        </div>
        <Field label={L('Fiyat', 'Price')} inputMode="numeric" value={d.price} onChange={(v) => set({ price: digits(v) })} suffix="TL" error={errors.price} />
        <div className="field">
          <label htmlFor="desc">{L('Açıklama', 'Description')}</label>
          <textarea id="desc" rows={4} maxLength={400} value={d.desc} onChange={(e) => set({ desc: e.target.value })} placeholder={L('Ne kadar kullandın, eksiği var mı?', 'How long did you use it, is anything missing?')} />
        </div>
        <div className="group">
          <h3>{L('Teslim Kampüsü', 'Hand-over Campus')}</h3>
          <div className="chips">
            {(Object.keys(CAMPUSES) as Campus[]).map((c) => <Chip key={c} on={d.campus === c} onClick={() => set({ campus: c })}>{show(CAMPUSES[c])}</Chip>)}
          </div>
        </div>
        <label className="toggle">
          <span className="row-text">
            <b>{L('Takasa açık', 'Open to swaps')}</b>
            <small>{L('Başkaları kendi ürünüyle teklif verebilir.', 'Others can offer their own item.')}</small>
          </span>
          <input type="checkbox" role="switch" checked={d.swap} onChange={(e) => set({ swap: e.target.checked })} />
        </label>
      </div>
      <input ref={files} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <Sheet open={pick} onClose={() => setPick(false)} title={L('Fotoğraf ekle', 'Add a photo')}>
        <SheetHead title={L('Fotoğraf Ekle', 'Add a Photo')} onClose={() => setPick(false)} />
        {touch && <Row icon={<Camera size={22} />} title={L('Fotoğraf çek', 'Take a photo')} onClick={() => camera.current?.click()} />}
        <Row icon={<ImageIcon size={22} />} title={touch ? L('Galeriden seç', 'Choose from gallery') : L('Dosyadan seç', 'Choose a file')} onClick={() => files.current?.click()} />
        <h3 className="sheet-sub">{L('Ya da örnek bir fotoğraf kullan', 'Or use a sample photo')}</h3>
        <div className="samples">
          {SAMPLE_PHOTOS.map((p) => (
            <button key={p} disabled={d.photos.includes(p)} onClick={() => { set({ photos: [...d.photos, p] }); setPick(false); }} aria-label={L('Örnek fotoğraf', 'Sample photo')}>
              <Photo src={p} />
            </button>
          ))}
        </div>
      </Sheet>
      <Done open={!!done} title={L('İlanın yayında', 'Your listing is live')} text={L('Biri yazınca bildirim alacaksın.', 'You will be notified when someone writes.')} onClose={() => swapTop({ name: 'listing', id: done })} />
    </Page>
  );
}

export function MyListings() {
  const s = useStore();
  const items = s.listings.filter((l) => l.owner === 'me');
  return (
    <Page header={<Header title={L('İlanlarım', 'My Listings')} />}>
      {items.length ? (
        <div className="grid">
          {items.map((l) => <Card key={l.id} l={l} />)}
        </div>
      ) : (
        <Empty title={L('Henüz ilanın yok', 'You have no listings yet')} text={L('Kullanmadığın bir eşyayı iki dakikada ilana koy.', 'List something you no longer use in two minutes.')} action={L('İlan Ver', 'Add a Listing')} onAction={() => go({ name: 'edit' })} />
      )}
      {items.length > 0 && (
        <button className="btn line more" onClick={() => go({ name: 'edit' })}>
          <Plus size={20} />
          {L('Yeni İlan', 'New Listing')}
        </button>
      )}
    </Page>
  );
}
