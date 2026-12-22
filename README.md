# Rapor360

Tek konuşmacılı Türkçe radyoloji dikteleri için Next.js ve JavaScript uygulaması. Görünüm standart CSS ile hazırlanır.

## Çalıştırma

Node.js 24 ile `npm ci`, ardından `npm run dev` çalıştırın. Üretimde `npm run build` ve `npm start` kullanın. Sunucu FFmpeg çalıştırabilmeli ve geçici dizine yazabilmelidir. Linux dağıtımında bağımlılıkları hedef platformda kurun.

`.env.local` içinde OPENAI_API_KEY, NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY gereklidir. Ses modeli yükleme ekranında seçilir. Varsayılan gpt-transcribe, alternatifler gpt-4o-transcribe ve gpt-4o-mini-transcribe. Seçim kayda sabitlenir. Eski kayıtlar Mini ile devam eder. SPLIT_MODEL varsayılan olarak gpt-4.1-mini kullanır. OpenAI anahtarını istemciye açmayın.

## Supabase

Bağlı projede migration dosyaları uygulanmıştır. Yeni bir projede supabase/migrations altındaki SQL dosyalarını sırayla çalıştırın. Authentication → Sign In / Providers altında Allow new users to sign up seçeneğini kapatın. Kullanıcıları Authentication → Users → Add user ile oluşturun. E-posta ve şifreyle giriş için hesabı doğrulayın.

Sesler özel dictations deposuna, döküm parçaları, ham metin, ilk kartlar ve güncel kartlar recordings tablosuna kaydedilir. Kullanıcı sadece kendi verilerine erişir. Bu kayıtlar bağımsız bir felaket kurtarma yedeği oluşturmaz. Veritabanı ve ses deposu için ayrıca saklama ve yedekleme planı belirleyin.

## İşleyiş

Analiz et seçildiğinde ses Supabase'e yüklenir. Sunucu FFmpeg ile sessizlikleri arar ve yaklaşık üçer dakikalık parçaları 16 kHz mono PCM WAV olarak OpenAI'a gönderir. Radyoloji terim ipuçları lib/speech.mjs içindedir. İşlem sırasında sekmeyi açık bırakın. Kesintide arşivden devam edin. Sağlayıcıların yükleme, süre ve kota sınırları geçerlidir.

İkinci model yalnızca sözcük indekslerini döndürür. Sunucu kartları kaynak metinden keser. İlk isimden önceki metin isimsiz kartta tutulur. İstatistikler İstanbul saatine göre tamamlanan dosyaları ve adı dolu kartları sayar. Kopyala düğmesi yalnız rapor gövdesini kopyalar. Dışa aktarma aramadan bağımsız olarak tüm kaydedilmiş kartları içerir. CSV formül yorumlanmasını engellemek için riskli hücrelerin önüne tek tırnak ekler.

Ses tanıma ve ad sınırları hatalı olabilir. Kullanımdan önce hasta eşleşmelerini, ölçüleri, olumsuzlukları ve tıbbi terimleri kayıttan doğrulayın. Gerçek veriler için kurumun dış hizmetlere aktarım ve saklama izinlerini kontrol edin.

## Test

`npm test` metin bütünlüğü, sınır doğrulama ve dışa aktarmayı sınar. `npm run lint` statik kontrolleri çalıştırır. Yerel test hesabı bilgileri Git dışında tutulan .env.test.local dosyasındadır.

## Ses oynatma ve kart zamanları

İlk `npm run dev` veya `npm run build` sırasında scripts/model.mjs Türkçe Wav2Vec2 modelini indirir ve SHA-256 değerini doğrular. Çevrimdışı dağıtımda `npm run model` komutunu önceden çalıştırın ve .models/turkish.onnx dosyasını sunucuya dahil edin. Model kaynağı [ceyda/wav2vec2-base-760-turkish](https://huggingface.co/ceyda/wav2vec2-base-760-turkish), kullanılan sürüm [ONNX Community](https://huggingface.co/onnx-community/wav2vec2-base-760-turkish-ONNX/tree/3b2c54bdba684411155e09f6e91841ec66da2c8f). Sunucuda onnxruntime-node ve FFmpeg çalışabilmelidir.

Rapor açıldığında sunucu ilk kartların metnini sesle eşleştirir ve yalnızca saniyeleri playback_marks tablosunda saklar. Bu işlem ek OpenAI çağrısı yapmaz. İlk açılışta uzun kayıtlarda birkaç dakika sürebilir. Hasta düğmesi, ilk heceyi kaçırmamak için hesaplanan konumun 0,4 saniye önünden oynatır. Başlangıçlar tahminidir. Diktede atlanan veya yanlış yazılan bölümler kaymaya yol açabilir. Sonradan kaydedilen düzeltmeler zamanları değiştirmez.

Oynatıcı, desteklenen sesleri oturum sahibinin yetkileriyle doğrudan özel Supabase Storage deposundan indirir. Tarayıcıda çalınamayan biçimler için sunucu FFmpeg ile MP3 üretir. Kayıtlı zamanlar doğrudan playback_marks tablosundan okunur. ONNX yalnızca eksik zamanlar hesaplanırken yüklenir.
