-- IT Alan Seç: Neon veritabanı şeması
-- Neon panelindeki SQL Editor'de, veritabanının sahibi olan rolle
-- (ör. neondb_owner) bir kez çalıştır.

-- 1) Test sonuçları tablosu
-- Takma ad, IP vb. kimliği belirleyebilecek bilgi tutulmaz.
create table if not exists sonuclar (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  test_kind     text not null check (test_kind in ('general', 'domain-career', 'expertise')),
  egitim        text check (char_length(egitim) <= 60),
  bolum         text check (char_length(bolum) <= 120),
  started_at    timestamptz,
  completed_at  timestamptz,
  en_guclu      text check (char_length(en_guclu) <= 160),
  skorlar       jsonb,          -- genel test: alan kodu → ağırlıklı puan
  skorlar_yuzde jsonb,          -- genel test: alan kodu → yüzde
  domain_code   text check (char_length(domain_code) <= 20),
  expertise_id  text check (char_length(expertise_id) <= 60),
  dogru_sayisi  integer check (dogru_sayisi >= 0),
  soru_sayisi   integer check (soru_sayisi > 0),
  yuzde         numeric(5, 1) check (yuzde between 0 and 100)
);

-- 2) Vercel fonksiyonunun kullanacağı, YALNIZCA kayıt ekleyebilen rol
-- Bu rol okuyamaz, değiştiremez, silemez. Bağlantı adresi sızsa bile
-- mevcut verilere erişilemez.
-- <PAROLA> yerine kendi ürettiğin güçlü bir parola yaz. Gerçek parolayı
-- bu dosyaya kaydedip commit'leme.
create role sonuc_yazici with login password '<PAROLA>';
grant usage on schema public to sonuc_yazici;
grant insert on sonuclar to sonuc_yazici;
grant usage on sequence sonuclar_id_seq to sonuc_yazici;

-- Örnek analiz sorguları (sahip rolüyle çalıştır):
-- select egitim, en_guclu, count(*) from sonuclar
--   where test_kind = 'general' group by 1, 2 order by 1, 3 desc;
-- select bolum, domain_code, round(avg(yuzde), 1) as ort_yuzde, count(*) from sonuclar
--   where test_kind <> 'general' group by 1, 2 order by 1, 2;
