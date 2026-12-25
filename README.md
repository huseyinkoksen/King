# King Online

## Kurulum (yalnız oyunu barındıran kişi, bir kez)
Arkadaşlarının hiçbir şey kurması gerekmez.

1. [Node.js](https://nodejs.org) LTS sürümünü kur.
2. `cloudflared` kur:
   - Windows: `winget install --id Cloudflare.cloudflared`
   - macOS: `brew install cloudflared`

## Oynama
- **Windows, internetteki oyun:** `King.exe` Render'daki oyunu (https://king-2dxt.onrender.com) kendi penceresinde açar. Tek başına çalışır, Node.js gerekmez.
- **Windows, kendi bilgisayarında sunucu:** `King-Sunucu.exe` sunucuyu açar; oyuna penceredeki adresten girilir. Oyun klasöründe durmalıdır, Node.js gerekir. Pencere kapanınca sunucu durur.
- Exe'ler depoda yoktur, `exe/derle.bat` ile üretilir.
- **Windows:** `baslat.bat` dosyasına çift tıkla.
- **macOS / Linux:** bu klasörde `node server.js` çalıştır.

Birkaç saniye sonra pencerede `Oyun adresi: https://....trycloudflare.com` yazar.

1. Bu adresi **sen de** tarayıcıda aç, ismini yazıp "Yeni masa kur" de.
2. Adres çubuğundaki `?oda=1234` ile biten bağlantıyı arkadaşlarına gönder.
3. Giren herkes masayı ve dolu sandalyeleri hemen görür, boş bir sandalyeye tıklayıp oturur.
4. Dört sandalye dolunca kartlar dağıtılır.

Oyun sırasında "Çık" diyenin sandalyesi boşalır; masadaki başka biri oturup onun eliyle devam edebilir.
Bağlantısı 90 saniyeden uzun kopan oyuncunun yerine de oturulabilir.

Oyun bitene kadar pencereleri kapatma ve bilgisayarın uykuya geçmesine izin verme.
Koptuysan aynı bağlantıyı açıp aynı isimle tekrar katıl (birkaç saniye bekle).

## Render'da yayınlama (bilgisayar açık kalmadan)
1. Bu klasörü bir GitHub deposuna yükle (gizli olabilir).
2. [Render](https://render.com) hesabında **New > Web Service** ile depoyu seç.
3. Ayarlar: Language **Node**, Region **Frankfurt**, Build Command `npm install`, Start Command `npm start`, Instance Type **Free**.

15 dakika kimse girmezse sunucu uyur, sonraki açılış yaklaşık 1 dakika sürer.
Uyuma, yeniden başlama ve yeni sürümde kayıtlı oyunlar silinir.

## Tek başına deneme
Masa kurup bir sandalyeye otur, üstteki **Test: bot ekle** düğmesine bas. Kalan boş sandalyelere bot oturur ve oyun başlar.
Oyun sırasında biri çıkarsa aynı düğmeyle yerine bot konabilir.

Botsuz denemek için: oyun adresini dört ayrı sekmede açıp dört farklı isimle katıl, her sekmede bir sandalyeye otur.
