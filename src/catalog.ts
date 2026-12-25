import type { Campus, CategoryId, Condition, Text } from './types';

export interface Category {
  id: CategoryId;
  name: Text;
  photo: string;
  subs: { id: string; name: Text; photo: string }[];
}

const p = (name: string) => `urun/${name}.webp`;

export const CATEGORIES: Category[] = [
  {
    id: 'electronics',
    name: { tr: 'Elektronik', en: 'Electronics' },
    photo: p('laptop-1'),
    subs: [
      { id: 'computer', name: { tr: 'Bilgisayar', en: 'Computers' }, photo: p('laptop-2') },
      { id: 'phone', name: { tr: 'Telefon', en: 'Phones' }, photo: p('phone-1') },
      { id: 'audio', name: { tr: 'Kulaklık', en: 'Audio' }, photo: p('headphones-1') },
      { id: 'console', name: { tr: 'Oyun', en: 'Gaming' }, photo: p('gamepad-1') },
      { id: 'wearable', name: { tr: 'Akıllı Saat', en: 'Watches' }, photo: p('watch-1') },
      { id: 'calculator', name: { tr: 'Hesap Makinesi', en: 'Calculators' }, photo: p('calculator-1') },
    ],
  },
  {
    id: 'clothing',
    name: { tr: 'Giyim', en: 'Clothing' },
    photo: p('backpack-1'),
    subs: [
      { id: 'bag', name: { tr: 'Çanta', en: 'Bags' }, photo: p('backpack-2') },
      { id: 'hat', name: { tr: 'Şapka', en: 'Hats' }, photo: p('cap-1') },
    ],
  },
  {
    id: 'books',
    name: { tr: 'Kitap', en: 'Books' },
    photo: p('books-1'),
    subs: [
      { id: 'textbook', name: { tr: 'Ders Kitabı', en: 'Textbooks' }, photo: p('books-2') },
      { id: 'novel', name: { tr: 'Roman', en: 'Novels' }, photo: p('novel-1') },
    ],
  },
  {
    id: 'hobby',
    name: { tr: 'Hobi', en: 'Hobbies' },
    photo: p('guitar-1'),
    subs: [
      { id: 'music', name: { tr: 'Müzik Aleti', en: 'Instruments' }, photo: p('guitar-2') },
      { id: 'photography', name: { tr: 'Fotoğrafçılık', en: 'Photography' }, photo: p('camera-1') },
    ],
  },
  {
    id: 'home',
    name: { tr: 'Ev Eşyası', en: 'Home' },
    photo: p('chair-1'),
    subs: [
      { id: 'furniture', name: { tr: 'Mobilya', en: 'Furniture' }, photo: p('chair-2') },
      { id: 'lighting', name: { tr: 'Aydınlatma', en: 'Lighting' }, photo: p('lamp-1') },
      { id: 'kitchen', name: { tr: 'Mutfak', en: 'Kitchen' }, photo: p('kettle-1') },
      { id: 'plant', name: { tr: 'Bitki', en: 'Plants' }, photo: p('plant-1') },
    ],
  },
  {
    id: 'sport',
    name: { tr: 'Spor', en: 'Sports' },
    photo: p('bike-1'),
    subs: [
      { id: 'bike', name: { tr: 'Bisiklet', en: 'Bikes' }, photo: p('bike-2') },
      { id: 'skate', name: { tr: 'Kaykay', en: 'Skateboards' }, photo: p('skateboard-1') },
      { id: 'ball', name: { tr: 'Top', en: 'Balls' }, photo: p('basketball-1') },
      { id: 'fitness', name: { tr: 'Fitness', en: 'Fitness' }, photo: p('dumbbell-1') },
    ],
  },
];

export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
export const subOf = (category: CategoryId, id: string) => categoryOf(category).subs.find((s) => s.id === id);

export const CONDITIONS: Record<Condition, Text> = {
  new: { tr: 'Sıfır', en: 'Brand new' },
  like: { tr: 'Yeni gibi', en: 'Like new' },
  good: { tr: 'İyi durumda', en: 'Good' },
  used: { tr: 'Kullanılmış', en: 'Used' },
};

export const CAMPUSES: Record<Campus, Text> = {
  beytepe: { tr: 'Beytepe Kampüsü', en: 'Beytepe Campus' },
  sihhiye: { tr: 'Sıhhiye Kampüsü', en: 'Sıhhiye Campus' },
};

/** Lets someone without a photo at hand try the "add a listing" flow. */
export const SAMPLE_PHOTOS = ['gamepad-2', 'novel-2', 'mug-2', 'cap-2', 'lamp-2', 'basketball-2'].map(p);
