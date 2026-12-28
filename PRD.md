# King Online: Ürün Gereksinimleri (PRD)

## Amaç
Dört arkadaşın farklı ağlardan, tarayıcıyla, ücretsiz olarak King oynaması.

## Kapsam
- Oda kurma, 4 haneli kodla katılma, hesap açmadan yalnızca isimle giriş.
- 4 oyuncu, 20 el, otomatik dağıtım, kural denetimi ve puanlama.
- Sayfa yenilenirse veya bağlantı koparsa yerine geri dönme.
- Telefon ve bilgisayar tarayıcısı.

Kapsam dışı (v1): bot (yalnız test için sonradan eklendi), sohbet, kalıcı skor, herkese açık lobi.

## Akış
1. Kurucu oda açar, kodu ve bağlantıyı paylaşır.
2. Giren kişi masayı görür, boş sandalyelerden birine oturur. Dört sandalye dolunca ilk el dağıtılır.
3. Sırası gelen kartlarına bakıp ceza veya koz seçer ve ilk kartı atar.
4. Seçme sırası her el bir sonraki oyuncuya geçer.
5. 20 el sonunda sıralama ve skor tablosu açılır; oturan biri "Tekrar oyna" derse aynı masada yeni parti başlar.

## Kurallar
Her oyuncunun 3 ceza, 2 koz hakkı vardır. Herkes bir ceza söylemeden koz söylenemez (ilk 4 el cezadır). Her ceza oyunda en fazla 2 kez seçilir.

| Oyun | Puan | Özel kural |
|---|---|---|
| El almaz | El başı −50 | |
| Kupa almaz | Kupa başı −30 | Kupa çıkmadan kupa ile başlanmaz (elde yalnız kupa varsa hariç); çıktıktan sonra başlanabilir. Renk yoksa kupa atılır. |
| Erkek almaz | Papaz/vale başı −60 | Renk yoksa papaz/vale atılır. Yerde daha büyüğü varsa eldeki papaz/vale atılır. |
| Kız almaz | Kız başı −100 | Erkek almaz ile aynı mantık, kızlar için. |
| Son iki | Son iki elin her biri −180 | |
| Rıfkı (kupa papazı) | −320 | Kupa çıkmadan kupa ile başlanmaz (Kupa almaz ile aynı). Renk yoksa rıfkı atılır. Yerde kupa ası varsa rıfkı atılır. |
| Koz | El başı +50 | Renge uyulur; yükseltme zorunluluğu yalnız kozdadır. Renk yoksa koz çakılır, mümkünse büyüğü. Koz kırılmadan kozla çıkılmaz. |

Ceza kartlarının hepsi çıkınca el erken biter. Toplam puan sıfırdır.
Kurallar yöreye göre değişir; farklı oynuyorsanız `server.js` içindeki `legal` fonksiyonu güncellenir.

## Teknik tasarım
- Node.js (18+), harici paket yok, veritabanı yok.
- Arayüz tek HTML dosyası; durum isteği bir şey değişene kadar (en çok 10 sn) sunucuda bekler, hamleler anında görünür.
- Kartlar ve kurallar sunucudadır; her oyuncu yalnız kendi elini görür.
- İnternet erişimi: Render (sabit adres) ya da kendi bilgisayarından Cloudflare Quick Tunnel (ücretsiz, hesapsız).

## Sınırlar
Oyun boyunca sunucuyu çalıştıran bilgisayar açık kalmalıdır. Sunucu kapanırsa oyun silinir. Tünel adresi her açılışta değişir ve kesintisizlik garantisi yoktur.

## Kabul ölçütleri
- Farklı internet bağlantısındaki 4 kişi 20 eli tamamlayabilir.
- Kural dışı kart oynanamaz.
- 20 el sonunda puanların toplamı 0 olur.

## v2 arayüz
- Kart atma ve eli toplama animasyonu (kapatılabilir).
- Kişiye özel ayarlar: 4 deste, masa rengi, kart boyu. Tarayıcıda saklanır.
- El kupa, sinek, karo, maça olarak gruplanır; küçükten büyüğe dizilir.
- Davet kopyalama, çevrimdışı oyuncu göstergesi.
- Oyunlar `oyunlar.json` dosyasına kaydedilir; sunucu yeniden açılınca aynı kod ve isimle devam edilir.


## v3: sandalyeler
- Oturmayanlar masayı izler, kimsenin elini göremez.
- Oyun başlamadan sandalye değiştirilebilir.
- Oyun sırasında çıkanın veya 90 saniyeden uzun kopanın yerine başkası oturur; el ve puan sandalyede kalır.

## v4: desteler ve animasyonlar
- Resimli desteler: King özel (varsayılan), Klasik resimli, İngiliz. Lisanslar: `desteler/LISANS.md`.
- Kart dağıtma, el sonunda puan ve oyun sonunda kazanan animasyonları. "Animasyonlar" ayarıyla kapanır.

## v5: masa ve akıcılık
- Dokulu çuha, ahşap kenar, lamba ışığı ve 5 masa teması.
- Seçilen oyunun afişi, koz filigranı, yerdeki eli alan kartın vurgusu.
- Sandalyede oynanan ceza ve koz sayısı, kalan kart, alınan el ve o oyundaki puan; oyunu seçende taç.
- Süren oyunda çıkan ceza kartları sol üstte tek sırada; her el toplanınca güncellenir.
- Puanlar ortada açılıp kapanan pencerede.
- Sol üstte ceza özeti: her ceza kaç kez oynandı, kim kaç puan aldı; altında koz elleri tek tek ve toplam. Düğmesiyle açılıp kapanır.
- Ön seçim: sıra gelmeden işaretlenen kart, sıra gelince kurala uyuyorsa atılır. Tekrar tıklamak iptal eder.
- Tek oynanabilir kartı kendiliğinden atma (ayar, varsayılan kapalı).
