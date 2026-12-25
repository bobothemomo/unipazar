import { ChevronRight, Image as ImageIcon, Repeat2, SendHorizontal } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { addReview, complete, onUserMessage, respond, sendOffer, setOpenChat, withdraw } from '../bot';
import { ago, clock, day, L, money, show } from '../i18n';
import { go } from '../nav';
import { personOf } from '../seed';
import { canAccept, chatOf, getState, isSwap, listingOf, mutate, photoUrl, push, readChat, readPhoto, savePhoto, stageOf, useStore } from '../store';
import type { Chat, Message, Offer, State } from '../types';
import { Avatar, Confirm, Done, Empty, Field, Header, Page, Photo, Sheet, SheetHead, Stars } from '../ui';
import { takeOfferWish } from './market';

const number = (o: Offer) => `#${String(o.no).padStart(7, '0')}`;
const offerTitle = (o: Offer) => (isSwap(o) ? L(`Takas ${number(o)}`, `Swap ${number(o)}`) : L(`Satış ${number(o)}`, `Sale ${number(o)}`));
export const STATUS: Record<Offer['status'], () => string> = {
  pending: () => L('Yanıt bekleniyor', 'Waiting for an answer'),
  accepted: () => L('Teslim bekleniyor', 'Waiting for hand-over'),
  declined: () => L('Kabul edilmedi', 'Not accepted'),
  withdrawn: () => L('Geri çekildi', 'Withdrawn'),
  cancelled: () => L('İptal edildi', 'Cancelled'),
  done: () => L('Tamamlandı', 'Completed'),
};

const lastLine = (s: State, m?: Message) => {
  if (!m) return '';
  const you = m.from === 'me' ? L('Sen: ', 'You: ') : '';
  if (m.kind === 'text') return you + show(m.text);
  if (m.kind === 'image') return you + L('Fotoğraf', 'Photo');
  const o = s.offers.find((x) => x.id === m.offerId);
  return you + (o && isSwap(o) ? L('Takas teklifi', 'Swap offer') : L('Fiyat teklifi', 'Price offer'));
};

export function Messages() {
  const s = useStore();
  const chats = s.chats.filter((c) => c.messages.length);
  return (
    <Page header={<Header title={L('Mesajlar', 'Messages')} root />}>
      {chats.length ? (
        <ul className="chats">
          {chats.map((c) => {
            const p = personOf(c.peer)!;
            const l = listingOf(s, c.listingId);
            const m = c.messages[c.messages.length - 1];
            return (
              <li key={c.id}>
                <button onClick={() => go({ name: 'chat', id: c.id })}>
                  <Avatar name={p.name} colour={p.colour} size={52} />
                  <span className="row-text">
                    <b>{p.name}</b>
                    <span className="one-line">{c.typing ? L('yazıyor…', 'typing…') : lastLine(s, m)}</span>
                    {l && <small className="one-line">{show(l.title)}</small>}
                  </span>
                  <span className="chat-end">
                    <small>{ago(m.at)}</small>
                    {c.unread > 0 && <i className="count" aria-label={L(`${c.unread} okunmamış`, `${c.unread} unread`)}>{c.unread}</i>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title={L('Henüz mesajın yok', 'No messages yet')} text={L('Beğendiğin bir ilanın sahibine yaz, sohbetin burada görünür.', 'Write to the owner of a listing you like and the chat shows up here.')} action={L('İlanlara Bak', 'Browse Listings')} onAction={() => go({ name: 'home' })} />
      )}
    </Page>
  );
}

export function ChatPage({ id, visible }: { id: string; visible: boolean }) {
  const s = useStore();
  const chat = chatOf(s, id);
  const [text, setText] = useState('');
  const [form, setForm] = useState(false);
  const [rate, setRate] = useState<string | null>(null);
  const [cancel, setCancel] = useState<string | null>(null);
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const n = chat?.messages.length ?? 0;

  useEffect(() => {
    if (takeOfferWish(id)) setForm(true);
  }, []);
  useEffect(() => {
    if (!visible) return;
    setOpenChat(id);
    readChat(id);
    return () => setOpenChat(null);
  }, [visible, id]);
  useLayoutEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [n, chat?.typing]);
  // The keyboard makes the list shorter: stay at the newest message.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const watch = new ResizeObserver(() => el.scrollTo({ top: el.scrollHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  if (!chat) return <Page header={<Header title={L('Sohbet', 'Chat')} />}><Empty title={L('Bu sohbet yok', 'This chat does not exist')} text="" /></Page>;
  const p = personOf(chat.peer)!;
  const l = listingOf(s, chat.listingId);
  const free = !!l && stageOf(s, l.id) === 'free';

  const send = () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    mutate((d) => push(d, chatOf(d, id)!, { from: 'me', kind: 'text', text: t }));
    onUserMessage(id, t);
  };
  const sendPhoto = async (f?: File) => {
    if (!f) return;
    setError('');
    try {
      const ref = savePhoto(await readPhoto(f));
      if (!ref) return setError(L('Bu cihazda yer kalmadı, fotoğraf gönderilemedi.', 'There is no room left on this device, the photo was not sent.'));
      mutate((d) => push(d, chatOf(d, id)!, { from: 'me', kind: 'image', photo: ref }));
      onUserMessage(id, null);
    } catch {
      setError(L('Bu dosya açılamadı. JPG ya da PNG bir fotoğraf seç.', 'This file could not be opened. Choose a JPG or PNG photo.'));
    }
  };

  let lastDay = '';
  return (
    <>
      <Header title={p.name} plain right={<button className="icon-btn" onClick={() => go({ name: 'seller', id: p.id })} aria-label={L(`${p.name} profili`, `${p.name}'s profile`)}><Avatar name={p.name} colour={p.colour} size={38} /></button>} />
      {l && (
        <button className="about" onClick={() => go({ name: 'listing', id: l.id })}>
          <Photo src={l.photos[0]} />
          <span className="row-text">
            <b className="one-line">{show(l.title)}</b>
            <small>{l.owner === 'me' ? L('Senin ilanın', 'Your listing') : money(l.price)}</small>
          </span>
          <ChevronRight size={20} aria-hidden />
        </button>
      )}
      <div className="scroll talk" ref={list} role="log" aria-label={L('Mesajlar', 'Messages')}>
        <p className="tag">{L('Örnek kullanıcı, otomatik yanıt verir', 'Sample user, answers automatically')}</p>
        {chat.messages.map((m) => {
          const d = day(m.at);
          const head = d !== lastDay ? ((lastDay = d), (<p className="day">{d === day(Date.now()) ? L('Bugün', 'Today') : d}</p>)) : null;
          return (
            <div key={m.id} className={`msg ${m.from}`}>
              {head}
              {m.kind === 'text' && <p className="bubble">{show(m.text)}</p>}
              {m.kind === 'image' && <img className="sent-photo" src={photoUrl(m.photo)} alt={L('Gönderilen fotoğraf', 'Sent photo')} onLoad={() => list.current?.scrollTo({ top: list.current.scrollHeight })} />}
              {m.kind === 'offer' && <OfferCard id={m.offerId} peer={p.name} onRate={setRate} onCancel={setCancel} onCounter={() => setForm(true)} />}
              <small className="time">{clock(m.at)}</small>
            </div>
          );
        })}
        {!n && l && (
          <div className="openers">
            {[L('Merhaba, hâlâ duruyor mu?', 'Hi, is it still available?'), L('Son fiyatı nedir?', 'What is your last price?'), L('Nerede buluşabiliriz?', 'Where can we meet?')].map((t) => (
              <button key={t} className="chip" onClick={() => { mutate((d) => push(d, chatOf(d, id)!, { from: 'me', kind: 'text', text: t })); onUserMessage(id, t); }}>
                {t}
              </button>
            ))}
          </div>
        )}
        {chat.typing && <p className="bubble typing" aria-label={L(`${p.name} yazıyor`, `${p.name} is typing`)}><i /><i /><i /></p>}
      </div>
      {error && <p className="form-error in-chat" role="alert">{error}</p>}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <button type="button" className="icon-btn" onClick={() => file.current?.click()} aria-label={L('Fotoğraf gönder', 'Send a photo')}><ImageIcon size={24} /></button>
        <button type="button" className="icon-btn" disabled={!free} onClick={() => setForm(true)} aria-label={L('Teklif ver', 'Make an offer')}><Repeat2 size={24} /></button>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={L('Bir şeyler yaz…', 'Write something…')} aria-label={L('Mesaj', 'Message')} maxLength={500} enterKeyHint="send" />
        <button className="icon-btn send" disabled={!text.trim()} aria-label={L('Gönder', 'Send')}><SendHorizontal size={22} /></button>
      </form>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { sendPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      {l && <OfferForm open={form} onClose={() => setForm(false)} chat={chat} />}
      <RateSheet offerId={rate} onClose={() => setRate(null)} />
      <Confirm open={!!cancel} onClose={() => setCancel(null)} danger title={L('Anlaşma iptal edilsin mi?', 'Cancel this deal?')} text={L('Ürünler yeniden ilana açılır.', 'The items go back on the market.')} yes={L('İptal Et', 'Cancel Deal')} onYes={() => cancel && withdraw(cancel)} />
    </>
  );
}

function OfferCard({ id, peer, onRate, onCancel, onCounter }: { id: string; peer: string; onRate: (id: string) => void; onCancel: (id: string) => void; onCounter: () => void }) {
  const s = useStore();
  const o = s.offers.find((x) => x.id === id);
  if (!o) return null;
  const ownerIsMe = o.snapshot.mine;
  const gives = [...o.snapshot.gives.map(show), ...(o.cash ? [money(o.cash)] : [])].join(' + ');
  const mine = ownerIsMe ? show(o.snapshot.listing) : gives;
  const theirs = ownerIsMe ? gives : show(o.snapshot.listing);
  const reviewed = s.reviews.some((r) => r.offerId === o.id && r.by === 'me');
  const open = canAccept(s, o);
  return (
    <div className={`offer ${o.status}`}>
      <p className="offer-head">
        <b>{offerTitle(o)}</b>
        <span>{o.by === 'me' ? L('Senin teklifin', 'Your offer') : L(`${peer.split(' ')[0]} teklif etti`, `From ${peer.split(' ')[0]}`)}</span>
      </p>
      <dl>
        <div><dt>{L('Sen verirsin', 'You give')}</dt><dd>{mine}</dd></div>
        <div><dt>{L('Sen alırsın', 'You get')}</dt><dd>{theirs}</dd></div>
      </dl>
      <p className="offer-state">{o.status === 'accepted' ? (o.by === 'me' ? L('Teklifin kabul edildi', 'Your offer was accepted') : L('Teklifi kabul ettin', 'You accepted the offer')) : STATUS[o.status]()}</p>
      {o.status === 'pending' && o.by === 'peer' && (
        <>
          <div className="pair">
            <button className="btn line slim" onClick={() => respond(id, false)}>{L('Reddet', 'Decline')}</button>
            <button className="btn slim" disabled={!open} onClick={() => respond(id, true)}>{L('Kabul Et', 'Accept')}</button>
          </div>
          <button className="link" onClick={onCounter}>{L('Karşı teklif ver', 'Make a counter offer')}</button>
        </>
      )}
      {o.status === 'pending' && o.by === 'me' && <button className="link" onClick={() => withdraw(id)}>{L('Teklifi geri çek', 'Withdraw offer')}</button>}
      {o.status === 'accepted' && (
        <>
          <button className="btn slim" onClick={() => { complete(id); onRate(id); }}>{L('Teslim Ettim, Aldım', 'Handed Over')}</button>
          <button className="link" onClick={() => onCancel(id)}>{L('Anlaşmayı iptal et', 'Cancel deal')}</button>
        </>
      )}
      {o.status === 'done' && !reviewed && <button className="btn slim" onClick={() => onRate(id)}>{L('Değerlendir', 'Leave a Review')}</button>}
    </div>
  );
}

function OfferForm({ open, onClose, chat }: { open: boolean; onClose: () => void; chat: Chat }) {
  const s = useStore();
  const l = listingOf(s, chat.listingId)!;
  const ownIt = l.owner === 'me';
  // What the other side of the listing can put in: my things for their listing, their things for mine.
  const things = s.listings.filter((x) => x.owner === (ownIt ? chat.peer : 'me') && stageOf(s, x.id) === 'free');
  const [mode, setMode] = useState<'swap' | 'price'>('swap');
  const [picked, setPicked] = useState<string[]>([]);
  const [cash, setCash] = useState('');
  useEffect(() => {
    if (!open) return;
    setMode(l.swap && things.length ? 'swap' : 'price');
    setPicked([]);
    setCash('');
  }, [open]);
  const swap = mode === 'swap';
  const ready = swap ? picked.length > 0 : +cash > 0;
  const total = (swap ? picked.reduce((n, id) => n + (listingOf(s, id)?.price ?? 0), 0) : 0) + +cash;
  return (
    <Sheet open={open} onClose={onClose} title={L('Teklif ver', 'Make an offer')}>
      <SheetHead title={L('Teklif Ver', 'Make an Offer')} onClose={onClose} />
      <div className="about flat">
        <Photo src={l.photos[0]} />
        <span className="row-text"><b className="one-line">{show(l.title)}</b><small>{L(`İlan fiyatı ${money(l.price)}`, `Listed at ${money(l.price)}`)}</small></span>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={swap} disabled={!l.swap} onClick={() => { setMode('swap'); setCash(''); }}>{L('Takas', 'Swap')}</button>
        <button role="tab" aria-selected={!swap} onClick={() => { setMode('price'); setCash(''); }}>{L('Fiyat', 'Price')}</button>
      </div>
      {!l.swap && <p className="muted">{L('Bu ilan takasa kapalı, fiyat teklifi verebilirsin.', 'This listing is not open to swaps, you can offer a price.')}</p>}
      {swap && (
        things.length ? (
          <div className="group">
            <h3>{ownIt ? L('Karşılığında ne istiyorsun?', 'What do you want in return?') : L('Ne veriyorsun?', 'What do you give?')}</h3>
            <div className="pick-list">
              {things.map((x) => {
                const on = picked.includes(x.id);
                return (
                  <label key={x.id} className={`pick ${on ? 'on' : ''}`}>
                    <Photo src={x.photos[0]} />
                    <span className="row-text"><b className="one-line">{show(x.title)}</b><small>{money(x.price)}</small></span>
                    <input type="checkbox" checked={on} onChange={() => setPicked(on ? picked.filter((i) => i !== x.id) : [...picked, x.id])} />
                  </label>
                );
              })}
            </div>
          </div>
        ) : (
          <Empty title={L('Takas için ilanın yok', 'You have nothing to swap')} text={L('Önce vermek istediğin ürünü ilana ekle.', 'Add the item you want to give first.')} action={L('İlan Ver', 'Add a Listing')} onAction={() => { onClose(); go({ name: 'edit' }); }} />
        )
      )}
      {(!swap || things.length > 0) && (
        <>
          <Field
            label={swap ? (ownIt ? L('Üstüne istediğin para (isteğe bağlı)', 'Money you want on top (optional)') : L('Üstüne vereceğin para (isteğe bağlı)', 'Money you add (optional)')) : L('Teklifin', 'Your offer')}
            inputMode="numeric" suffix="TL" value={cash} onChange={(v) => setCash(v.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6))}
            hint={swap && picked.length ? L(`Toplam değer ${money(total)}`, `Total value ${money(total)}`) : undefined}
          />
          <button className="btn" disabled={!ready} onClick={() => { sendOffer(chat.id, swap ? picked : [], +cash); onClose(); }}>
            {L('Teklifi Gönder', 'Send Offer')}
          </button>
        </>
      )}
    </Sheet>
  );
}

function RateSheet({ offerId, onClose }: { offerId: string | null; onClose: () => void }) {
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [thanks, setThanks] = useState(false);
  useEffect(() => {
    if (offerId) {
      setStars(0);
      setText('');
    }
  }, [offerId]);
  const o = getState().offers.find((x) => x.id === offerId);
  const chat = o && chatOf(getState(), o.chatId);
  const name = chat ? personOf(chat.peer)!.name : '';
  return (
    <>
      <Sheet open={!!offerId} onClose={onClose} title={L('Değerlendir', 'Leave a review')}>
        <SheetHead title={L('Değerlendir', 'Leave a Review')} onClose={onClose} />
        <p className="lead">{L(`${name} ile alışverişin nasıldı?`, `How was your deal with ${name}?`)}</p>
        <Stars value={stars} size={40} onChange={setStars} />
        <div className="field">
          <label htmlFor="review">{L('Yorumun (isteğe bağlı)', 'Your comment (optional)')}</label>
          <textarea id="review" rows={3} maxLength={240} value={text} onChange={(e) => setText(e.target.value)} placeholder={L('Bir şeyler yaz…', 'Write something…')} />
        </div>
        <button className="btn" disabled={!stars} onClick={() => { addReview(offerId!, stars, text.trim()); onClose(); setThanks(true); }}>
          {L('Gönder', 'Send')}
        </button>
      </Sheet>
      <Done open={thanks} title={L('Tebrikler!', 'Congratulations!')} text={L('Değerlendirmen için teşekkür ederiz.', 'Thank you for your review.')} onClose={() => setThanks(false)} />
    </>
  );
}

export function SwapList({ history = false }: { history?: boolean }) {
  const s = useStore();
  const items = s.offers.filter((o) => (history ? o.status === 'done' : o.status === 'accepted' || o.status === 'done' || o.status === 'pending')).sort((a, b) => (b.doneAt ?? b.at) - (a.doneAt ?? a.at));
  return (
    <Page header={<Header title={history ? L('Geçmiş', 'History') : L('Takaslarım', 'My Swaps')} />}>
      {items.length ? (
        <ul className="swaps">
          {items.map((o) => {
            const chat = chatOf(s, o.chatId);
            const p = chat && personOf(chat.peer);
            return (
              <li key={o.id}>
                <Photo src={o.snapshot.photo || listingOf(s, o.listingId)?.photos[0]} />
                <span className="row-text">
                  <b>{show(o.snapshot.listing)}</b>
                  <small>{[...o.snapshot.gives.map(show), ...(o.cash ? [money(o.cash)] : [])].join(' + ')} {L('karşılığında', 'in return')}</small>
                  <small>{p?.name}, {ago(o.doneAt ?? o.at)}</small>
                  <em className={o.status}>{STATUS[o.status]()}</em>
                </span>
                {chat && <button className="btn line slim" onClick={() => go({ name: 'chat', id: chat.id })}>{L('İncele', 'View')}</button>}
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty title={history ? L('Geçmişin boş', 'Your history is empty') : L('Henüz takasın yok', 'No swaps yet')} text={L('Bir ilana teklif verdiğinde burada takip edersin.', 'When you make an offer you can follow it here.')} action={L('İlanlara Bak', 'Browse Listings')} onAction={() => go({ name: 'home' })} />
      )}
    </Page>
  );
}
