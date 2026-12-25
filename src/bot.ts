// The other side of every chat. Sample users answer by themselves, there is no server.
import { plain, show, L } from './i18n';
import { PEOPLE, personOf } from './seed';
import { acceptOffer, addNotice, buildOffer, canAccept, chatOf, getState, listingOf, mutate, placeOffer, push, getBanner, showBanner, stageOf, uid } from './store';
import type { Chat, Job, Listing, Offer, State, Text } from './types';

let openChat: string | null = null;
export const setOpenChat = (id: string | null) => {
  openChat = id;
  const b = getBanner();
  if (id && b?.to?.name === 'chat' && b.to.id === id) showBanner(null);
};

const later = (s: State, ms: number, job: Job extends infer J ? (J extends Job ? Omit<J, 'id' | 'at'> : never) : never) =>
  s.jobs.push({ ...job, id: uid(), at: Date.now() + ms } as Job);

const tl = (n: number): Text => ({ tr: `${n.toLocaleString('tr-TR')} TL`, en: `${n.toLocaleString('en-GB')} TL` });
const round = (n: number) => (n >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10);
const both = (tr: string, en: string): Text => ({ tr, en });
const inBoth = (t: Text) => (typeof t === 'string' ? { tr: t, en: t } : t);

function speak(s: State, chat: Chat, text: Text) {
  chat.typing = false;
  push(s, chat, { from: 'peer', kind: 'text', text });
  alertUser(chat, show(text));
  if (openChat !== chat.id) chat.unread += 1;
}
function alertUser(chat: Chat, text: string) {
  if (openChat === chat.id) return;
  queueMicrotask(() => showBanner({ kind: 'message', title: personOf(chat.peer)!.name, text, to: { name: 'chat', id: chat.id } }));
}

function answer(s: State, chat: Chat, said: string): Text[] {
  const me = personOf(chat.peer)!;
  const l = listingOf(s, chat.listingId);
  const q = plain(said);
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  const spot = inBoth(me.spot);
  if (!l) return [both('Bu ilan artık yok gibi görünüyor.', 'This listing seems to be gone.')];
  const mine = l.owner === 'me';
  const count = chat.messages.filter((m) => m.from === 'peer').length;

  if (stageOf(s, l.id) === 'held') {
    if (has('nerede', 'bulus', 'saat', 'where', 'meet', 'when', 'time', 'yarin', 'bugun')) return [both(`Yarın 14.00'te ${spot.tr} olurum, sana uyar mı?`, `I can be ${spot.en} tomorrow at 14:00, does that work?`)];
    if (has('tamam', 'olur', 'uyar', 'ok', 'yes', 'evet', 'sure')) return [both('Harika, orada görüşürüz. Teslimden sonra teklif kartından onaylamayı unutma.', 'Great, see you there. Remember to confirm on the offer card after we meet.')];
    return [both('Tamamdır, buluşunca konuşuruz.', 'Sounds good, let us talk when we meet.')];
  }
  if (has('tesekkur', 'sagol', 'sag ol', 'eyvallah', 'thank')) return [both('Rica ederim, başka sorun olursa yaz.', 'You are welcome, message me if you have other questions.')];
  if (mine) {
    if (has('nerede', 'bulus', 'where', 'meet')) return [both(`Ben ${spot.tr} buluşabilirim.`, `I can meet ${spot.en}.`)];
    return [both('Anladım, bir düşüneyim. Sen de teklif formundan ne istediğini yazabilirsin.', 'Got it, let me think. You can also send what you want with the offer form.')];
  }
  const low = round(l.price * 0.9);
  if (has('takas', 'degis', 'swap', 'trade', 'exchange'))
    return [l.swap
      ? both('Takasa açığım. Aşağıdaki teklif düğmesinden ilanlarından birini seçip gönderebilirsin.', 'I am open to a swap. Pick one of your listings with the offer button below.')
      : both('Bunu takas etmeyi düşünmüyorum, sadece satacağım.', 'I am not swapping this one, only selling.')];
  if (has('son fiyat', 'indirim', 'pazarlik', 'kac para', 'ne kadar', 'fiyat', 'price', 'discount', 'cheaper', 'how much', 'lower', 'olur mu', 'tl'))
    return [both(`İlandaki fiyat ${inBoth(tl(l.price)).tr}. En son ${inBoth(tl(low)).tr} olur, teklif formundan gönderirsen hemen onaylarım.`, `It is listed at ${inBoth(tl(l.price)).en}. My last price is ${inBoth(tl(low)).en}, send it with the offer form and I will accept.`)];
  if (has('nerede', 'bulus', 'teslim', 'elden', 'kargo', 'where', 'meet', 'pick up', 'deliver'))
    return [both(`Elden veriyorum. ${spot.tr.charAt(0).toLocaleUpperCase('tr')}${spot.tr.slice(1)} buluşabiliriz.`, `Hand over in person. We can meet ${spot.en}.`)];
  if (has('durum', 'cizik', 'sorun', 'ariza', 'calisiyor', 'kirik', 'condition', 'scratch', 'work', 'broken', 'problem')) {
    const d = inBoth(l.desc);
    return [both(`Gayet iyi durumda. ${d.tr.split('. ')[0].replace(/\.$/, '')}.`, `It is in good shape. ${d.en.split('. ')[0].replace(/\.$/, '')}.`)];
  }
  if (has('duruyor', 'satilik', 'mevcut', 'hala', 'var mi', 'satildi', 'available', 'still', 'sold')) return [both('Evet, hâlâ duruyor.', 'Yes, it is still available.')];
  if (has('selam', 'merhaba', 'hey', 'hello', 'hi ', 'iyi gunler') || q === 'hi') return [both(`Merhaba! ${inBoth(l.title).tr} için mi yazdın? Hâlâ duruyor.`, `Hi! Are you asking about the ${inBoth(l.title).en}? It is still available.`)];
  const rest = [
    both('Olur. İstersen teklif formundan fiyat ya da takas teklifi gönderebilirsin.', 'Sure. You can send a price or a swap with the offer form.'),
    both(`Yarın kampüsteyim, ${spot.tr} gösterebilirim.`, `I am on campus tomorrow and can show it to you ${spot.en}.`),
    both('Tamam, aklında başka soru varsa yaz.', 'Okay, write if you have any other question.'),
  ];
  return [rest[count % rest.length]];
}

/** The user wrote or sent a picture: let the other side read, type and answer. */
export function onUserMessage(chatId: string, text: string | null) {
  mutate((s) => {
    const chat = chatOf(s, chatId)!;
    const replies = text === null ? [both('Fotoğraf için teşekkürler, güzel görünüyor.', 'Thanks for the picture, it looks good.')] : answer(s, chat, text);
    s.jobs = s.jobs.filter((j) => !((j.type === 'say' || j.type === 'typing') && j.chatId === chatId));
    later(s, 700, { type: 'typing', chatId });
    replies.forEach((r, i) => later(s, 2000 + i * 1600 + Math.min(1500, show(r).length * 12), { type: 'say', chatId, text: r }));
  });
}

export function sendOffer(chatId: string, giveIds: string[], cash: number) {
  mutate((s) => {
    const chat = chatOf(s, chatId)!;
    const offer = buildOffer(s, chat, 'me', giveIds, cash);
    placeOffer(s, chat, offer);
    s.jobs = s.jobs.filter((j) => !('chatId' in j) || j.chatId !== chatId);
    s.jobs = s.jobs.filter((j) => !(j.type === 'interest' && j.listingId === chat.listingId));
    later(s, 900, { type: 'typing', chatId });
    later(s, 3200, { type: 'judge', chatId, offerId: offer.id });
  });
}

const worth = (s: State, o: { giveIds: string[]; cash: number }) => o.cash + o.giveIds.reduce((sum, id) => sum + (listingOf(s, id)?.price ?? 0), 0);

function judge(s: State, chat: Chat, offer: Offer) {
  const l = listingOf(s, offer.listingId);
  if (!l || offer.status !== 'pending' || !canAccept(s, offer)) return;
  const me = personOf(chat.peer)!;
  const spot = inBoth(me.spot);
  const given = worth(s, offer);
  const yes = () => {
    acceptOffer(s, offer);
    addNotice(s, 'offer', both(`${me.name} teklifini kabul etti: ${inBoth(offer.snapshot.listing).tr}`, `${me.name} accepted your offer: ${inBoth(offer.snapshot.listing).en}`), { name: 'chat', id: chat.id });
    speak(s, chat, both(`Teklifini kabul ettim! Yarın 14.00'te ${spot.tr} buluşalım mı?`, `I accept your offer! Shall we meet tomorrow at 14:00 ${spot.en}?`));
  };
  if (l.owner === 'me') {
    // The user asks for something in return for their own listing.
    if (given <= l.price * 1.12) return yes();
    offer.status = 'declined';
    return speak(s, chat, both('Bu benim için biraz fazla. Biraz aşağı inebilirsen anlaşırız.', 'That is a bit much for me. If you can go lower we have a deal.'));
  }
  const ratio = given / l.price;
  if (ratio >= 0.88) return yes();
  offer.status = 'declined';
  if (ratio < 0.5) {
    return speak(s, chat, both('Bu teklif bana çok düşük geldi, kabul edemem.', 'That offer is too low for me, I cannot accept it.'));
  }
  const counter = buildOffer(s, chat, 'peer', offer.giveIds, offer.cash + round(l.price * 0.94 - given));
  speak(s, chat, offer.giveIds.length
    ? both(`Üzerine ${inBoth(tl(counter.cash)).tr} eklersen olur. Karşı teklifimi gönderiyorum.`, `It works if you add ${inBoth(tl(counter.cash)).en}. Here is my counter offer.`)
    : both(`Biraz düşük kaldı. ${inBoth(tl(counter.cash)).tr} olursa hemen veririm.`, `A little low. For ${inBoth(tl(counter.cash)).en} it is yours.`));
  placeOffer(s, chat, counter);
}

/** The user answers an offer that came from the other side. */
export function respond(offerId: string, yes: boolean) {
  mutate((s) => {
    const o = s.offers.find((x) => x.id === offerId)!;
    const chat = chatOf(s, o.chatId)!;
    const spot = inBoth(personOf(chat.peer)!.spot);
    if (yes) acceptOffer(s, o);
    else o.status = 'declined';
    later(s, 700, { type: 'typing', chatId: chat.id });
    later(s, 2600, {
      type: 'say', chatId: chat.id,
      text: yes
        ? both(`Süper! Yarın 14.00'te ${spot.tr} buluşalım mı?`, `Great! Shall we meet tomorrow at 14:00 ${spot.en}?`)
        : both('Anladım, sorun değil. Aklında başka bir şey varsa teklif gönderebilirsin.', 'I understand, no problem. Send me an offer if you have something else in mind.'),
    });
  });
}
export const withdraw = (offerId: string) =>
  mutate((s) => {
    const o = s.offers.find((x) => x.id === offerId)!;
    if (o.status === 'pending') o.status = 'withdrawn';
    if (o.status === 'accepted') {
      o.status = 'cancelled';
      later(s, 700, { type: 'typing', chatId: o.chatId });
      later(s, 2400, { type: 'say', chatId: o.chatId, text: both('Tamam, iptal ettik. İlan yine açık.', 'Okay, cancelled. The listing is open again.') });
    }
    s.jobs = s.jobs.filter((j) => !(j.type === 'judge' && j.offerId === offerId));
  });
export const complete = (offerId: string) =>
  mutate((s) => {
    const o = s.offers.find((x) => x.id === offerId)!;
    o.status = 'done';
    o.doneAt = Date.now();
    later(s, 14_000, { type: 'review', offerId });
  });
export const addReview = (offerId: string, stars: number, text: string) =>
  mutate((s) => {
    const o = s.offers.find((x) => x.id === offerId)!;
    const about = chatOf(s, o.chatId)!.peer;
    s.reviews.unshift({ id: uid(), about, by: 'me', stars, text, at: Date.now(), offerId });
  });

function interest(s: State, l: Listing, step: 'hello' | 'offer') {
  if (stageOf(s, l.id) !== 'free') return;
  const fits = (x: Listing) => x.owner !== 'me' && x.swap && stageOf(s, x.id) === 'free' && x.price >= l.price * 0.7 && x.price <= l.price * 1.25;
  const thing = l.swap ? s.listings.filter(fits).sort((a, b) => Math.abs(a.price - l.price) - Math.abs(b.price - l.price))[0] : undefined;
  const existing = s.chats.find((c) => c.listingId === l.id);
  const peer = existing?.peer ?? thing?.owner ?? PEOPLE[l.price % PEOPLE.length].id;
  const chat = existing ?? { id: `${peer}:${l.id}`, peer, listingId: l.id, messages: [], unread: 0 };
  if (!existing) s.chats.unshift(chat);
  const title = inBoth(l.title);
  const name = personOf(peer)!.name;
  if (step === 'hello') {
    speak(s, chat, both(`Merhaba, "${title.tr}" ilanını gördüm. Hâlâ duruyor mu?`, `Hi, I saw your listing "${title.en}". Is it still available?`));
    later(s, 14_000, { type: 'interest', listingId: l.id, step: 'offer' });
    return;
  }
  const gives = thing && thing.owner === peer ? [thing.id] : [];
  const offer = buildOffer(s, chat, 'peer', gives, gives.length ? 0 : Math.max(10, round(l.price * 0.9)));
  speak(s, chat, gives.length
    ? both(`${inBoth(thing!.title).tr} ile takas eder misin?`, `Would you swap it for my ${inBoth(thing!.title).en}?`)
    : both(`${inBoth(tl(offer.cash)).tr} olur mu?`, `Would you take ${inBoth(tl(offer.cash)).en}?`));
  placeOffer(s, chat, offer);
  addNotice(s, 'offer', both(`${name}, ${title.tr} ilanın için teklif verdi.`, `${name} made an offer for your ${title.en}.`), { name: 'chat', id: chat.id });
}

const PRAISE = [
  both('Çok kolay anlaştık, buluşmaya zamanında geldi.', 'Easy to deal with and on time.'),
  both('Ürün anlattığı gibiydi, teşekkürler.', 'The item was just as described, thanks.'),
  both('Güvenle takas yapabilirsiniz.', 'You can swap with confidence.'),
];

function run(s: State, j: Job) {
  if (j.type === 'interest') {
    const l = listingOf(s, j.listingId);
    if (l) interest(s, l, j.step);
    return;
  }
  if (j.type === 'priceDrop') {
    const l = listingOf(s, j.listingId);
    if (!l || !s.favourites.includes(l.id) || stageOf(s, l.id) !== 'free') return;
    l.oldPrice = l.price;
    l.price = round(l.price * 0.92);
    const text = both(`Favorindeki ${inBoth(l.title).tr} ucuzladı: ${inBoth(tl(l.price)).tr}`, `Your favourite ${inBoth(l.title).en} is cheaper now: ${inBoth(tl(l.price)).en}`);
    addNotice(s, 'price', text, { name: 'listing', id: l.id });
    queueMicrotask(() => showBanner({ kind: 'price', title: L('Fiyat düştü', 'Price drop'), text: show(text), to: { name: 'listing', id: l.id } }));
    return;
  }
  if (j.type === 'review') {
    const o = s.offers.find((x) => x.id === j.offerId);
    const peer = o && chatOf(s, o.chatId)?.peer;
    if (!o || !peer) return;
    const stars = 4 + (o.no % 2);
    s.reviews.unshift({ id: uid(), about: 'me', by: peer, stars, text: PRAISE[o.no % PRAISE.length], at: Date.now(), offerId: o.id });
    const text = both(`${personOf(peer)!.name} seni ${stars} yıldızla değerlendirdi.`, `${personOf(peer)!.name} gave you ${stars} stars.`);
    addNotice(s, 'review', text, { name: 'reviews' });
    queueMicrotask(() => showBanner({ kind: 'review', title: L('Yeni değerlendirme', 'New review'), text: show(text), to: { name: 'reviews' } }));
    return;
  }
  const chat = chatOf(s, j.chatId);
  if (!chat) return;
  if (j.type === 'typing') chat.typing = true;
  if (j.type === 'say') speak(s, chat, j.text);
  if (j.type === 'judge') {
    chat.typing = false;
    const o = s.offers.find((x) => x.id === j.offerId);
    if (o) judge(s, chat, o);
  }
}

export function startBot() {
  const timer = setInterval(() => {
    const s = getState();
    const now = Date.now();
    if (!s.signedIn || !s.jobs.some((j) => j.at <= now)) return;
    mutate((next) => {
      const due = next.jobs.filter((j) => j.at <= now).sort((a, b) => a.at - b.at);
      next.jobs = next.jobs.filter((j) => j.at > now);
      due.forEach((j) => run(next, j));
    });
  }, 300);
  return () => clearInterval(timer);
}

