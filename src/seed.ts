import type { Campus, CategoryId, Chat, Condition, Listing, Notice, Offer, Review, State, Text } from './types';

const HOUR = 3600_000;
const DAY = 24 * HOUR;

export interface Person {
  id: string;
  name: string;
  dept: Text;
  campus: Campus;
  colour: string;
  spot: Text;
}

/** Made-up people. They answer by themselves, see bot.ts. */
export const PEOPLE: Person[] = [
  { id: 'ece', name: 'Ece Yalın', dept: { tr: 'Mimarlık', en: 'Architecture' }, campus: 'beytepe', colour: '#b9e6f7', spot: { tr: 'kütüphanenin önünde', en: 'in front of the library' } },
  { id: 'mert', name: 'Mert Soylu', dept: { tr: 'Bilgisayar Müh.', en: 'Computer Eng.' }, campus: 'beytepe', colour: '#d9dcfb', spot: { tr: 'yemekhanenin girişinde', en: 'at the dining hall entrance' } },
  { id: 'zeynep', name: 'Zeynep Arıkan', dept: { tr: 'Tıp', en: 'Medicine' }, campus: 'sihhiye', colour: '#fbd9d3', spot: { tr: 'Sıhhiye ana kapıda', en: 'at the Sıhhiye main gate' } },
  { id: 'kaan', name: 'Kaan Demirtaş', dept: { tr: 'Spor Bilimleri', en: 'Sport Sciences' }, campus: 'beytepe', colour: '#d3f0d9', spot: { tr: 'spor salonunun önünde', en: 'in front of the gym' } },
  { id: 'selin', name: 'Selin Uçar', dept: { tr: 'İngiliz Dili', en: 'English Literature' }, campus: 'beytepe', colour: '#fbe8c4', spot: { tr: 'Edebiyat Fakültesi kantininde', en: 'at the Faculty of Letters canteen' } },
  { id: 'arda', name: 'Arda Keskin', dept: { tr: 'Müzikoloji', en: 'Musicology' }, campus: 'beytepe', colour: '#eadcf5', spot: { tr: 'konser salonunun kapısında', en: 'at the concert hall door' } },
];
export const personOf = (id: string) => PEOPLE.find((x) => x.id === id);

type Row = [string, string, Text, Text, number, CategoryId, string, Condition, boolean, number];
const ROWS: Row[] = [
  ['laptop', 'mert', { tr: '14" Dizüstü Bilgisayar', en: '14" Laptop' }, { tr: '16 GB bellek, 512 GB SSD. İki yıl ders ve proje için kullandım, pili beş saat gidiyor. Şarj aletiyle birlikte veriyorum.', en: '16 GB memory, 512 GB SSD. I used it for classes and projects for two years, the battery lasts five hours. Comes with its charger.' }, 18500, 'electronics', 'computer', 'good', true, 3 * HOUR],
  ['guitar', 'arda', { tr: 'Klasik Gitar', en: 'Classical Guitar' }, { tr: 'Telleri geçen ay değişti, sapı düzgün. Yeni başlayan biri için ideal, kılıfı da var.', en: 'New strings last month and a straight neck. Ideal for a beginner, the case is included.' }, 3200, 'hobby', 'music', 'good', true, 5 * HOUR],
  ['backpack', 'ece', { tr: 'Sırt Çantası', en: 'Backpack' }, { tr: '15 inç bilgisayar sığıyor, fermuarları sağlam. Yağmurda içi ıslanmıyor.', en: 'Fits a 15 inch laptop and all zips work. Stays dry inside in the rain.' }, 550, 'clothing', 'bag', 'like', true, 9 * HOUR],
  ['books', 'zeynep', { tr: 'Ders Kitabı Seti (4 kitap)', en: 'Textbook Set (4 books)' }, { tr: 'Birinci sınıf için dört temel kitap. Birkaç sayfada kurşun kalemle alınmış notlar var.', en: 'Four core first-year books. A few pages have pencil notes.' }, 480, 'books', 'textbook', 'used', true, 14 * HOUR],
  ['bike', 'kaan', { tr: 'Şehir Bisikleti', en: 'City Bike' }, { tr: 'Kampüs içinde gidip gelmek için birebir. Lastikleri yeni, frenleri ayarlı. Kilidini de veriyorum.', en: 'Perfect for getting around campus. New tyres, brakes adjusted. The lock is included.' }, 6500, 'sport', 'bike', 'good', true, 20 * HOUR],
  ['calculator', 'mert', { tr: 'Bilimsel Hesap Makinesi', en: 'Scientific Calculator' }, { tr: 'Sınavlarda kullanılabilen model. Ekranında çizik yok.', en: 'A model allowed in exams. No scratches on the screen.' }, 650, 'electronics', 'calculator', 'like', true, 1.2 * DAY],
  ['plant', 'selin', { tr: 'Saksılı Salon Bitkisi', en: 'Potted House Plant' }, { tr: 'Yurttan taşınıyorum, iyi bakacak birine gitsin istiyorum. Haftada bir su yetiyor.', en: 'I am moving out of the dorm and want it to go to someone who will look after it. Water once a week.' }, 220, 'home', 'plant', 'good', true, 1.6 * DAY],
  ['phone', 'ece', { tr: 'Akıllı Telefon 128 GB', en: 'Smartphone 128 GB' }, { tr: 'Pil sağlığı %88. İlk günden beri kılıfla kullanıldı, kutusu duruyor.', en: 'Battery health 88%. Always kept in a case, still has the box.' }, 14500, 'electronics', 'phone', 'like', false, 2.1 * DAY],
  ['lamp', 'ece', { tr: 'Masa Lambası', en: 'Desk Lamp' }, { tr: 'Kolu ve başlığı ayarlanıyor. Çizim yaparken çok işime yaradı.', en: 'Adjustable arm and head. It helped me a lot while drawing.' }, 320, 'home', 'lighting', 'like', true, 2.8 * DAY],
  ['basketball', 'kaan', { tr: 'Basketbol Topu', en: 'Basketball' }, { tr: '7 numara, salonda kullanıldı. Havasını iyi tutuyor.', en: 'Size 7, used indoors. Holds its air well.' }, 280, 'sport', 'ball', 'good', true, 3.3 * DAY],
  ['camera', 'selin', { tr: 'Aynasız Fotoğraf Makinesi', en: 'Mirrorless Camera' }, { tr: 'Lensi, askısı ve iki bataryası var. Kulüp gezilerinde kullandım, sorunsuz çalışıyor.', en: 'With lens, strap and two batteries. I used it on club trips and it works perfectly.' }, 8900, 'hobby', 'photography', 'good', true, 4 * DAY],
  ['headphones', 'arda', { tr: 'Kablosuz Kulaklık', en: 'Wireless Headphones' }, { tr: 'Kulak üstü, 30 saat pil. Pedleri yeni değişti.', en: 'Over-ear, 30 hours of battery. New ear pads.' }, 1450, 'electronics', 'audio', 'good', true, 4.7 * DAY],
  ['chair', 'zeynep', { tr: 'Minderli Ahşap Sandalye', en: 'Wooden Chair with Cushion' }, { tr: 'Öğrenci evinden kalan tek sandalye. Taşıması kolay, minderi yıkanabiliyor.', en: 'The last chair from our student flat. Easy to carry, washable cushion.' }, 750, 'home', 'furniture', 'used', true, 5.5 * DAY],
  ['watch', 'mert', { tr: 'Akıllı Saat', en: 'Smartwatch' }, { tr: 'Nabız ve uyku takibi var, iki kordonla veriyorum.', en: 'Tracks heart rate and sleep, comes with two straps.' }, 2400, 'electronics', 'wearable', 'like', true, 6.2 * DAY],
  ['skateboard', 'kaan', { tr: 'Kaykay', en: 'Skateboard' }, { tr: 'Tekerlekleri yumuşak, asfaltta rahat gidiyor. Zımparası yeni.', en: 'Soft wheels that roll well on asphalt. New grip tape.' }, 1100, 'sport', 'skate', 'good', true, 7 * DAY],
  ['novel', 'selin', { tr: 'İki Roman Birlikte', en: 'Two Novels Together' }, { tr: 'Birer kez okundu, sayfalarında katlama yok. Ayracı hediye.', en: 'Read once, no folded pages. The bookmark is a gift.' }, 140, 'books', 'novel', 'like', true, 8 * DAY],
  ['kettle', 'zeynep', { tr: 'Su Isıtıcısı', en: 'Kettle' }, { tr: '1,7 litre, kireci temizlendi. Yurt odasında sessiz çalışıyor.', en: '1.7 litres, descaled. Quiet enough for a dorm room.' }, 420, 'home', 'kitchen', 'good', false, 9 * DAY],
  ['dumbbell', 'kaan', { tr: 'Dambıl Çifti 2 x 5 kg', en: 'Pair of Dumbbells 2 x 5 kg' }, { tr: 'Evde az kullanıldı. Ağır olduğu için spor salonunda elden teslim.', en: 'Hardly used at home. Heavy, so hand over at the gym.' }, 780, 'sport', 'fitness', 'like', true, 10 * DAY],
  ['mug', 'arda', { tr: 'Kupa Çifti', en: 'Pair of Mugs' }, { tr: 'Seramik, bulaşık makinesine giriyor. Çatlak yok.', en: 'Ceramic, dishwasher safe, no cracks.' }, 160, 'home', 'kitchen', 'like', true, 11 * DAY],
];

const REVIEWS: [string, string, number, Text, number][] = [
  ['mert', 'ece', 5, { tr: 'Ürün anlattığı gibiydi, buluşmaya da tam saatinde geldi.', en: 'The item was as described and Mert was right on time.' }, 12],
  ['mert', 'selin', 4, { tr: 'Hızlı cevap verdi, sorunsuz bir alışverişti.', en: 'Quick answers, a smooth deal.' }, 30],
  ['arda', 'kaan', 5, { tr: 'Gitarı denememe izin verdi, çok yardımcı oldu.', en: 'Let me try the guitar first, very helpful.' }, 18],
  ['ece', 'zeynep', 5, { tr: 'Çok temiz kullanılmış, teşekkürler.', en: 'Very well kept, thank you.' }, 9],
  ['ece', 'arda', 4, { tr: 'Takas kolay oldu.', en: 'The swap was easy.' }, 41],
  ['zeynep', 'mert', 5, { tr: 'Kitaplar tertemiz geldi.', en: 'The books were spotless.' }, 25],
  ['kaan', 'arda', 4, { tr: 'Bisiklet sağlam, biraz geç buluştuk.', en: 'The bike is solid, we met a little late.' }, 22],
  ['selin', 'ece', 5, { tr: 'Bitki harika durumda, bakım notu bile yazmış.', en: 'The plant is in great shape, it even came with care notes.' }, 6],
];

function sampleListings(now: number): Listing[] {
  return ROWS.map(([id, owner, title, desc, price, category, sub, condition, swap, age]) => ({
    id, owner, title, desc, price, category, sub, condition, swap,
    campus: personOf(owner)!.campus,
    photos: [`urun/${id}-1.webp`, `urun/${id}-2.webp`],
    createdAt: now - age,
  }));
}

export function freshState(): State {
  const now = Date.now();
  return {
    v: 1,
    lang: (navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en',
    onboarded: false,
    account: null,
    signedIn: false,
    settings: { twoFactor: false, remember: true, loginAlerts: true },
    startedAt: now,
    listings: sampleListings(now),
    favourites: [],
    chats: [],
    offers: [],
    reviews: REVIEWS.map(([about, by, stars, text, days], i) => ({ id: `r${i}`, about, by, stars, text, at: now - days * DAY })),
    notices: [],
    activity: [],
    searches: [],
    jobs: [],
    offerNo: 41,
  };
}

/** The ready-made account behind "try with the demo account": listings, a chat in progress and a finished swap. */
export function demoContent(s: State) {
  const now = Date.now();
  const mine: Listing[] = [
    {
      id: 'demo-gamepad', owner: 'me', title: { tr: 'Oyun Kolu', en: 'Game Controller' },
      desc: { tr: 'Bilgisayarda ve telefonda çalışıyor. Çubuklarında kayma yok, kablosu yanında.', en: 'Works with computers and phones. No stick drift, cable included.' },
      price: 1250, category: 'electronics', sub: 'console', condition: 'good', campus: 'beytepe',
      photos: ['urun/gamepad-1.webp', 'urun/gamepad-2.webp'], swap: true, createdAt: now - 2 * DAY,
    },
    {
      id: 'demo-cap', owner: 'me', title: { tr: 'Kırmızı Şapka', en: 'Red Cap' },
      desc: { tr: 'Bir kez takıldı, arkasından ayarlanıyor.', en: 'Worn once, adjustable at the back.' },
      price: 180, category: 'clothing', sub: 'hat', condition: 'like', campus: 'beytepe',
      photos: ['urun/cap-1.webp', 'urun/cap-2.webp'], swap: true, createdAt: now - 6 * DAY,
    },
  ];
  const oldOffer: Offer = {
    id: 'demo-offer-1', no: 27, chatId: 'demo-chat-2', by: 'me', listingId: 'demo-sold', giveIds: ['demo-given'], cash: 0, status: 'done',
    at: now - 16 * DAY, doneAt: now - 15 * DAY,
    snapshot: { mine: false, listing: { tr: 'Masa Lambası (beyaz)', en: 'Desk Lamp (white)' }, gives: [{ tr: 'Roman Seti', en: 'Novel Set' }], photo: 'urun/lamp-2.webp' },
  };
  const incoming: Offer = {
    id: 'demo-offer-2', no: 41, chatId: 'demo-chat-1', by: 'peer', listingId: 'demo-gamepad', giveIds: ['skateboard'], cash: 0, status: 'pending', at: now - 24 * 60_000,
    snapshot: { mine: true, listing: mine[0].title, gives: [{ tr: 'Kaykay', en: 'Skateboard' }], photo: 'urun/gamepad-1.webp' },
  };
  const chats: Chat[] = [
    {
      id: 'demo-chat-1', peer: 'kaan', listingId: 'demo-gamepad', unread: 2,
      messages: [
        { id: 'm1', at: now - 40 * 60_000, from: 'peer', kind: 'text', text: { tr: 'Selam, oyun kolu hâlâ duruyor mu?', en: 'Hi, is the controller still available?' } },
        { id: 'm2', at: now - 36 * 60_000, from: 'me', kind: 'text', text: { tr: 'Selam! Evet duruyor.', en: 'Hi! Yes, it is.' } },
        { id: 'm3', at: now - 25 * 60_000, from: 'peer', kind: 'text', text: { tr: 'Kaykayımla takas eder misin?', en: 'Would you swap it for my skateboard?' } },
        { id: 'm4', at: now - 24 * 60_000, from: 'peer', kind: 'offer', offerId: incoming.id },
      ],
    },
    {
      id: 'demo-chat-2', peer: 'ece', listingId: 'lamp', unread: 0,
      messages: [
        { id: 'm1', at: now - 16 * DAY, from: 'me', kind: 'offer', offerId: oldOffer.id },
        { id: 'm2', at: now - 16 * DAY + HOUR, from: 'peer', kind: 'text', text: { tr: 'Anlaştık, yarın kütüphanenin önünde buluşalım.', en: 'Deal, let us meet in front of the library tomorrow.' } },
        { id: 'm3', at: now - 15 * DAY, from: 'me', kind: 'text', text: { tr: 'Teşekkürler, lamba çok iyi!', en: 'Thanks, the lamp is great!' } },
      ],
    },
  ];
  const reviews: Review[] = [
    { id: 'demo-r1', about: 'me', by: 'ece', stars: 5, text: { tr: 'Kitaplar tertemizdi, buluşma da çok rahat oldu.', en: 'The books were spotless and meeting up was easy.' }, at: now - 15 * DAY, offerId: oldOffer.id },
    { id: 'demo-r2', about: 'ece', by: 'me', stars: 5, text: { tr: 'Lamba anlattığı gibi, teşekkürler.', en: 'The lamp is just as described, thanks.' }, at: now - 15 * DAY, offerId: oldOffer.id },
  ];
  const notices: Notice[] = [
    { id: 'demo-n1', kind: 'offer', text: { tr: 'Kaan Demirtaş, Oyun Kolu ilanın için takas teklif etti.', en: 'Kaan Demirtaş offered a swap for your Game Controller.' }, at: now - 24 * 60_000, read: false, to: { name: 'chat', id: 'demo-chat-1' } },
    { id: 'demo-n2', kind: 'review', text: { tr: 'Ece Yalın seni 5 yıldızla değerlendirdi.', en: 'Ece Yalın gave you 5 stars.' }, at: now - 15 * DAY, read: true, to: { name: 'reviews' } },
  ];
  s.listings = [...mine, ...s.listings.filter((l) => l.owner !== 'me')];
  s.offers = [incoming, oldOffer];
  s.chats = chats;
  s.reviews = [...reviews, ...s.reviews.filter((r) => !r.id.startsWith('demo-'))];
  s.notices = notices;
  s.favourites = ['guitar', 'camera'];
}
