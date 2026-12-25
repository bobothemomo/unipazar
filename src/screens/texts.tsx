import { L } from '../i18n';

const Block = ({ title, children }: { title: string; children: string }) => (
  <>
    <h3>{title}</h3>
    <p>{children}</p>
  </>
);

export const TermsText = () => (
  <div className="prose">
    <Block title={L('Bu bir demo', 'This is a demo')}>{L('UniPazar bir arayüz tasarımı projesidir. Buradaki ilanlar ve kişiler örnektir, gerçek bir alışveriş yapılmaz ve para alınmaz.', 'UniPazar is an interface design project. The listings and people here are samples, nothing is really bought and no money is taken.')}</Block>
    <Block title={L('Hesabın', 'Your account')}>{L('Hesabın yalnızca bu cihazda açılır. Başka yerde kullandığın bir şifreyi yazma.', 'Your account exists on this device only. Do not use a password you use elsewhere.')}</Block>
    <Block title={L('İlan kuralları', 'Listing rules')}>{L('Ürünü olduğu gibi anlat, kendi fotoğrafını ekle ve yalnızca sana ait eşyaları paylaş.', 'Describe the item as it is, add your own photo and only list things that belong to you.')}</Block>
    <Block title={L('Teslim', 'Hand-over')}>{L('Ürünler kampüste, elden teslim edilir. Kalabalık ve aydınlık bir yerde buluş.', 'Items change hands on campus. Meet somewhere busy and well lit.')}</Block>
  </div>
);

export const PolicyText = () => (
  <div className="prose">
    <Block title={L('Hangi bilgiler tutulur?', 'What is kept?')}>{L('Adın, e-postan, isteğe bağlı profil bilgilerin, ilanların, fotoğrafların, mesajların ve ayarların.', 'Your name, e-mail, optional profile details, listings, photos, messages and settings.')}</Block>
    <Block title={L('Nerede tutulur?', 'Where is it kept?')}>{L('Yalnızca bu cihazda, uygulamanın kendi deposunda. UniPazar’ın bir sunucusu yoktur ve bu bilgiler hiçbir yere gönderilmez.', 'Only on this device, in the app’s own storage. UniPazar has no server and this data is not sent anywhere.')}</Block>
    <Block title={L('Şifren', 'Your password')}>{L('Şifrenin kendisi saklanmaz. Yerine, geri çevrilemeyen bir özeti tutulur.', 'The password itself is not stored. A digest that cannot be turned back is kept instead.')}</Block>
    <Block title={L('Paylaşım', 'Sharing')}>{L('Bir ilanı paylaştığında bilgisi, seçtiğin uygulamaya senin isteğinle geçer.', 'When you share a listing, its details go to the app you choose, at your request.')}</Block>
    <Block title={L('Silme', 'Deleting')}>{L('Güvenlik sayfasındaki "Hesabımı Sil" tüm bilgilerini bu cihazdan kaldırır.', '"Delete My Account" on the Security page removes all your data from this device.')}</Block>
  </div>
);

export const FAQ = (): [string, string][] => [
  [L('UniPazar nedir?', 'What is UniPazar?'), L('Hacettepe öğrencileri için tasarlanmış bir ikinci el ve takas pazarı. Bu sürüm, tasarımın çalışan demosudur.', 'A second-hand and swap market designed for Hacettepe students. This version is the working demo of the design.')],
  [L('Nasıl ilan veririm?', 'How do I add a listing?'), L('Alttaki + düğmesine dokun, fotoğraf ekle, başlık, kategori, durum ve fiyatı doldurup yayınla.', 'Tap the + at the bottom, add a photo, fill in the title, category, condition and price, then publish.')],
  [L('Takas nasıl yapılır?', 'How does a swap work?'), L('Beğendiğin ilanda Teklif Ver düğmesine dokun, kendi ilanlarından birini seç. İstersen üstüne para ekleyebilirsin. Karşı taraf kabul edince kampüste buluşursunuz.', 'Tap Make Offer on a listing you like and pick one of your own. You can add money on top. When the other side accepts, you meet on campus.')],
  [L('Teklifim kabul edilmedi, ne yapabilirim?', 'My offer was not accepted, what now?'), L('Sohbetten yeni bir teklif gönderebilirsin. Karşı taraf bazen kendi teklifiyle yanıt verir.', 'Send a new one from the chat. Sometimes the other side answers with an offer of their own.')],
  [L('Ödeme uygulamadan mı yapılıyor?', 'Do I pay in the app?'), L('Hayır. Uygulamada ödeme yoktur, ürünler elden teslim edilir.', 'No. There is no payment in the app, items are handed over in person.')],
  [L('Karşımdaki kişiler gerçek mi?', 'Are the other people real?'), L('Bu demoda değil. Örnek kullanıcılar mesajlarına ve tekliflerine otomatik yanıt verir.', 'Not in this demo. Sample users answer your messages and offers automatically.')],
  [L('Şifremi unuttum, ne yapmalıyım?', 'I forgot my password, what do I do?'), L('Giriş sayfasındaki "Şifreni mi unuttun?" bağlantısına dokun ve 4 haneli kodla yeni şifre belirle.', 'Tap "Forgot your password?" on the sign-in page and set a new one with the 4-digit code.')],
];
