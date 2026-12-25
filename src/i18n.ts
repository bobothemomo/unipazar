import type { Lang, Text } from './types';

let lang: Lang = 'tr';
export const setLang = (next: Lang) => {
  lang = next;
  document.documentElement.lang = next;
};
export const getLang = () => lang;

/** Both languages sit next to each other where they are used. */
export const L = (tr: string, en: string) => (lang === 'tr' ? tr : en);
export const show = (t: Text) => (typeof t === 'string' ? t : t[lang]);

const locale = () => (lang === 'tr' ? 'tr-TR' : 'en-GB');
export const money = (n: number) => `${Math.round(n).toLocaleString(locale())} TL`;
export const clock = (at: number) => new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
export const day = (at: number) => new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });

export function ago(at: number) {
  const min = Math.floor((Date.now() - at) / 60000);
  if (min < 1) return L('Şimdi', 'Now');
  if (min < 60) return L(`${min} dk önce`, `${min} min ago`);
  const hours = Math.floor(min / 60);
  if (hours < 24) return L(`${hours} sa önce`, `${hours} h ago`);
  const days = Math.floor(hours / 24);
  if (days === 1) return L('Dün', 'Yesterday');
  if (days < 7) return L(`${days} gün önce`, `${days} days ago`);
  return new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
}

/** Search ignores case and Turkish letters, so "sirt" finds "Sırt". */
export const plain = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
