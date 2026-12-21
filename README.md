# Rapor360

Tek konuşmacılı Türkçe radyoloji dikteleri için Next.js ve JavaScript uygulaması. Görünüm standart CSS ile hazırlanır.

## Çalıştırma

Node.js 24 ile `npm ci`, ardından `npm run dev` çalıştırın. Üretimde `npm run build` ve `npm start` kullanın. Sunucu FFmpeg çalıştırabilmeli ve geçici dizine yazabilmelidir. Linux dağıtımında bağımlılıkları hedef platformda kurun.

`.env.local` içinde OPENAI_API_KEY, NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY gereklidir. TRANSCRIPTION_MODEL ve SPLIT_MODEL isteğe bağlıdır. Varsayılanlar gpt-4o-mini-transcribe ve gpt-4.1-mini. OpenAI anahtarını istemciye açmayın.

## Supabase

Bağlı projede migration dosyaları uygulanmıştır. Yeni bir projede supabase/migrations altındaki SQL dosyalarını sırayla çalıştırın. Authentication → Sign In / Providers altında Allow new users to sign up seçeneğini kapatın. Kullanıcıları Authentication → Users → Add user ile oluşturun. E-posta ve şifreyle giriş için hesabı doğrulayın.

Sesler özel dictations deposuna, döküm parçaları, ham metin, ilk kartlar ve güncel kartlar recordings tablosuna kaydedilir. Kullanıcı sadece kendi verilerine erişir. Bu kayıtlar bağımsız bir felaket kurtarma yedeği oluşturmaz. Veritabanı ve ses deposu için ayrıca saklama ve yedekleme planı belirleyin.

## İşleyiş

Analiz et seçildiğinde ses Supabase'e yüklenir. Sunucu FFmpeg ile sessizlikleri arar, yaklaşık üçer dakikalık parçaları OpenAI'a gönderir. İşlem sırasında sekmeyi açık bırakın. Kesintide arşivden devam edin. Sağlayıcıların yükleme, süre ve kota sınırları geçerlidir.

İkinci model yalnızca sözcük indekslerini döndürür. Sunucu kartları kaynak metinden keser. İlk isimden önceki metin isimsiz kartta tutulur. İstatistikler İstanbul saatine göre tamamlanan dosyaları ve adı dolu kartları sayar. Kopyala düğmesi yalnız rapor gövdesini kopyalar. Dışa aktarma aramadan bağımsız olarak tüm kaydedilmiş kartları içerir. CSV formül yorumlanmasını engellemek için riskli hücrelerin önüne tek tırnak ekler.

Ses tanıma ve ad sınırları hatalı olabilir. Kullanımdan önce hasta eşleşmelerini, ölçüleri, olumsuzlukları ve tıbbi terimleri kayıttan doğrulayın. Gerçek veriler için kurumun dış hizmetlere aktarım ve saklama izinlerini kontrol edin.

## Test

`npm test` metin bütünlüğü, sınır doğrulama ve dışa aktarmayı sınar. `npm run lint` statik kontrolleri çalıştırır. Yerel test hesabı bilgileri Git dışında tutulan .env.test.local dosyasındadır.
