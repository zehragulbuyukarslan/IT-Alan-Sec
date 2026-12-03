# IT-Alan-Sec
Bu depoda henüz hangi bilgi teknolojisi alanında ilerleyeceğine karar vermemiş öğrencilerin kendilerini keşfetmesine yardımcı olacakları bir yetenek testi bulunmaktadır.

Link: https://it-alan-sec.vercel.app/

## Geliştirme

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # yayın çıktısı dist/ klasörüne
```

`npm run dev` yalnızca siteyi çalıştırır; `/api` fonksiyonlarını yerelde denemek için
[Vercel CLI](https://vercel.com/docs/cli) ile `vercel dev` kullanılır.

## Yayın (Vercel + Neon)

Site Vercel'de yayınlanır, test sonuçları Neon'daki PostgreSQL veritabanına yazılır:

```
Tarayıcı ──POST /api/sonuc──▶ Vercel fonksiyonu (api/sonuc.js) ──DATABASE_URL──▶ Neon
```

1. Neon SQL Editor'de [db/schema.sql](db/schema.sql) dosyasını çalıştır; `sonuclar` tablosunu oluşturur.
2. Vercel'de depoyu içe aktar; Vite otomatik tanınır.
3. Vercel → Project Settings → Environment Variables'a `DATABASE_URL` ekle: Neon'daki
   **Connect** penceresinin verdiği bağlantı adresi (örnek: [.env.example](.env.example)).

Sonuçlar anonimdir: takma ad ve IP adresi veritabanına kaydedilmez.
