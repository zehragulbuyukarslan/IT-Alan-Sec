// Vercel fonksiyonu: test sonucunu Neon'daki `sonuclar` tablosuna ekler.
// Bağlantı adresi yalnızca sunucuda, DATABASE_URL ortam değişkeninde durur.
// Bu değişkene VITE_ öneki KOYMA: VITE_ ile başlayanlar tarayıcıya gönderilir.

import { neon } from "@neondatabase/serverless";

const TEST_TURLERI = new Set(["general", "domain-career", "expertise"]);
const MAX_GOVDE_KARAKTER = 8 * 1024;

function metin(deger, max) {
  if (typeof deger !== "string") return null;
  const temiz = deger.trim();
  return temiz ? temiz.slice(0, max) : null;
}

function tamSayi(deger, min, max) {
  return Number.isInteger(deger) && deger >= min && deger <= max ? deger : null;
}

function sayi(deger, min, max) {
  return typeof deger === "number" && Number.isFinite(deger) && deger >= min && deger <= max
    ? deger
    : null;
}

function tarih(deger) {
  if (typeof deger !== "string") return null;
  const d = new Date(deger);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** { kod: sayı } biçimindeki skor nesnesini doğrular; uymuyorsa null döner. */
function skorlar(deger) {
  if (!deger || typeof deger !== "object" || Array.isArray(deger)) return null;
  const girdiler = Object.entries(deger);
  if (girdiler.length === 0 || girdiler.length > 40) return null;
  const temiz = {};
  for (const [kod, skor] of girdiler) {
    if (kod.length > 40 || typeof skor !== "number" || !Number.isFinite(skor)) return null;
    temiz[kod] = skor;
  }
  return temiz;
}

/**
 * İstek gövdesini tabloya yazılacak satıra dönüştürür.
 * Yalnızca bilinen alanlar alınır; geçersiz gövdede null döner.
 */
export function satiriHazirla(govde) {
  if (!govde || typeof govde !== "object" || Array.isArray(govde)) return null;
  if (!TEST_TURLERI.has(govde.testKind)) return null;

  const soruSayisi = tamSayi(govde.soruSayisi, 1, 500);
  const dogruSayisi = soruSayisi == null ? null : tamSayi(govde.dogruSayisi, 0, soruSayisi);

  return {
    testKind: govde.testKind,
    egitim: metin(govde.egitim, 60),
    bolum: metin(govde.bolum, 120),
    startedAt: tarih(govde.startedAt),
    completedAt: tarih(govde.completedAt),
    enGuclu: metin(govde.enGucluKategori, 160),
    skorlar: skorlar(govde.skorlar),
    skorlarYuzde: skorlar(govde.skorlarYuzde),
    domainCode: metin(govde.domainCode, 20),
    expertiseId: metin(govde.expertiseId, 60),
    dogruSayisi,
    soruSayisi,
    yuzde: sayi(govde.yuzde, 0, 100),
  };
}

const json = (deger) => (deger == null ? null : JSON.stringify(deger));

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ hata: "Yalnızca POST isteği kabul edilir." });
  }

  let govde;
  try {
    govde = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ hata: "Gövde geçerli JSON değil." });
  }
  if (JSON.stringify(govde ?? null).length > MAX_GOVDE_KARAKTER) {
    return res.status(413).json({ hata: "Gövde çok büyük." });
  }

  const satir = satiriHazirla(govde);
  if (!satir) return res.status(400).json({ hata: "Geçersiz sonuç verisi." });

  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL ortam değişkeni tanımlı değil.");
    return res.status(500).json({ hata: "Sunucu yapılandırılmamış." });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`
      insert into sonuclar (
        test_kind, egitim, bolum, started_at, completed_at, en_guclu,
        skorlar, skorlar_yuzde, domain_code, expertise_id,
        dogru_sayisi, soru_sayisi, yuzde
      ) values (
        ${satir.testKind}, ${satir.egitim}, ${satir.bolum},
        ${satir.startedAt}, ${satir.completedAt}, ${satir.enGuclu},
        ${json(satir.skorlar)}::jsonb, ${json(satir.skorlarYuzde)}::jsonb,
        ${satir.domainCode}, ${satir.expertiseId},
        ${satir.dogruSayisi}, ${satir.soruSayisi}, ${satir.yuzde}
      )`;
    return res.status(204).end();
  } catch (err) {
    console.error("Sonuç kaydedilemedi:", err);
    return res.status(500).json({ hata: "Kayıt yapılamadı." });
  }
}
