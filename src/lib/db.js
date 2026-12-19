// Geçici veri katmanı (localStorage). Sayfalar SADECE bu dosyadaki fonksiyonları çağırır.
// Firebase'e geçerken yalnızca bu dosya yeniden yazılır; fonksiyon adları ve dönen veri aynı kalır.

export const YAKITLAR = ["benzin", "motorin", "lpg"];
const PREFIX = "defter_";

const oku = (anahtar) => {
  try { return JSON.parse(localStorage.getItem(PREFIX + anahtar)) ?? []; } catch { return []; }
};
const yaz = (anahtar, veri) => localStorage.setItem(PREFIX + anahtar, JSON.stringify(veri));
const yeniId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random().toString(16).slice(2));
const simdi = () => new Date().toISOString();
const yuvarla = (n) => Math.round(n * 100) / 100;
const duzle = (s = "") => s.toLocaleLowerCase("tr").trim();

/* ---------- Müşteriler ---------- */
export const musterileriGetir = () => oku("musteriler");

export function musteriEkle({ ad, soyad = "", lakap = "", telefon = "", plakalar = [] }) {
  if (!ad?.trim()) throw new Error("Ad zorunlu");
  const m = { id: yeniId(), ad: ad.trim(), soyad: soyad.trim(), lakap: lakap.trim(), telefon: telefon.trim(), plakalar, olusturma: simdi() };
  yaz("musteriler", [...musterileriGetir(), m]);
  return m;
}

export function musteriGuncelle(id, degisiklik) {
  yaz("musteriler", musterileriGetir().map((m) => (m.id === id ? { ...m, ...degisiklik } : m)));
}

// isim, soyisim, lakap ve plakada arar
export function musteriAra(sorgu) {
  const q = duzle(sorgu);
  if (!q) return musterileriGetir();
  return musterileriGetir().filter((m) => duzle(`${m.ad} ${m.soyad} ${m.lakap} ${m.plakalar.join(" ")}`).includes(q));
}

/* ---------- Fiyatlar (tarihli) ---------- */
export const fiyatlariGetir = () => oku("fiyatlar");

export function fiyatEkle({ yakit, fiyat, tarih = simdi() }) {
  if (!YAKITLAR.includes(yakit) || !(fiyat > 0)) throw new Error("Yakıt türü ve fiyat geçerli olmalı");
  yaz("fiyatlar", [...fiyatlariGetir(), { id: yeniId(), yakit, fiyat: Number(fiyat), tarih }]);
}

export function guncelFiyat(yakit, tarih = simdi()) {
  const uygun = fiyatlariGetir()
    .filter((f) => f.yakit === yakit && f.tarih <= tarih)
    .sort((a, b) => b.tarih.localeCompare(a.tarih));
  return uygun[0]?.fiyat ?? null;
}

/* ---------- Hareketler (veresiye / ödeme) ---------- */
export function hareketleriGetir(musteriId) {
  const h = oku("hareketler");
  return musteriId ? h.filter((x) => x.musteriId === musteriId) : h;
}

// girisTipi: "tl" | "litre". Diğer değer otomatik hesaplanır.
// Kayıtta litre, birimFiyat ve tl birlikte saklanır; fiyat sonradan değişse eski kayıt bozulmaz.
function hareketKaydet({ tip, musteriId, yakit, girisTipi, deger, ...diger }) {
  const fiyat = guncelFiyat(yakit, diger.tarih ?? simdi());
  if (fiyat == null) throw new Error(`${yakit} için önce Ayarlar'dan fiyat girin`);
  if (!(deger > 0)) throw new Error("Tutar ya da litre 0'dan büyük olmalı");
  const litre = girisTipi === "litre" ? yuvarla(deger) : yuvarla(deger / fiyat);
  const tl = girisTipi === "litre" ? yuvarla(deger * fiyat) : yuvarla(deger);
  const kayit = { id: yeniId(), tip, musteriId, yakit, litre, birimFiyat: fiyat, tl, tarih: simdi(), girilme: simdi(), iptal: false, ...diger };
  yaz("hareketler", [...hareketleriGetir(), kayit]);
  return kayit;
}

// ekstra alanlar: plaka, pompaciId, girenId, vardiyaId
export const veresiyeEkle = (v) => hareketKaydet({ ...v, tip: "veresiye" });
// hangi yakıt borcundan düşeceği şimdilik "yakit" ile seçilir (otomatik kural sonra)
export const odemeAl = (v) => hareketKaydet({ ...v, tip: "odeme" });

// Silme yok: kayıt iptal edilir, izi kalır.
export function hareketIptal(id, neden, kim) {
  yaz("hareketler", oku("hareketler").map((h) =>
    h.id === id ? { ...h, iptal: true, iptalNeden: neden, iptalEden: kim, iptalZamani: simdi() } : h));
}

/* ---------- Bakiye (litre olarak tutulur, kayıtlardan hesaplanır) ---------- */
export function bakiye(musteriId) {
  const litre = Object.fromEntries(YAKITLAR.map((y) => [y, 0]));
  hareketleriGetir(musteriId).filter((h) => !h.iptal).forEach((h) => {
    litre[h.yakit] += h.tip === "veresiye" ? h.litre : -h.litre;
  });
  YAKITLAR.forEach((y) => (litre[y] = yuvarla(litre[y])));
  const tl = yuvarla(YAKITLAR.reduce((t, y) => t + litre[y] * (guncelFiyat(y) ?? 0), 0)); // güncel fiyatla
  return { litre, tl };
}

export function borclular() {
  return musterileriGetir()
    .map((m) => ({ ...m, bakiye: bakiye(m.id) }))
    .filter((m) => Object.values(m.bakiye.litre).some((l) => l > 0))
    .sort((a, b) => b.bakiye.tl - a.bakiye.tl);
}

/* ---------- Vardiya ---------- */
export const vardiyalariGetir = () => oku("vardiyalar");
export const aktifVardiya = () => vardiyalariGetir().find((v) => v.durum === "acik") ?? null;

export function vardiyaAc({ sorumlu }) {
  if (aktifVardiya()) throw new Error("Açık bir vardiya var");
  const v = { id: yeniId(), sorumlu, baslangic: simdi(), bitis: null, durum: "acik" };
  yaz("vardiyalar", [...vardiyalariGetir(), v]);
  return v;
}

export function vardiyaKapat(id, { otomasyonTl, otomasyonLitre, nakit, kart }) {
  const hs = hareketleriGetir().filter((h) => h.vardiyaId === id && !h.iptal);
  const topla = (liste) => yuvarla(liste.reduce((t, h) => t + h.tl, 0));
  const veresiyeTl = topla(hs.filter((h) => h.tip === "veresiye"));
  const tahsilatNakit = topla(hs.filter((h) => h.tip === "odeme" && h.yontem === "nakit"));
  const tahsilatKart = topla(hs.filter((h) => h.tip === "odeme" && h.yontem === "kart"));
  // Teslim edilen nakit/kart içinde veresiye tahsilatı da var; yakıt satışı hesabından düşülür.
  const fark = yuvarla(otomasyonTl - (nakit - tahsilatNakit + (kart - tahsilatKart) + veresiyeTl)); // + : açık, - : fazla
  yaz("vardiyalar", vardiyalariGetir().map((v) =>
    v.id === id && v.durum === "acik"
      ? { ...v, durum: "kapali", bitis: simdi(), otomasyonTl, otomasyonLitre, nakit, kart, veresiyeTl, tahsilatNakit, tahsilatKart, fark }
      : v));
}

// Onaylanan vardiya kilitlenir (değiştirilemez).
export function vardiyaOnayla(id, onaylayan) {
  yaz("vardiyalar", vardiyalariGetir().map((v) =>
    v.id === id && v.durum === "kapali" ? { ...v, durum: "onayli", onaylayan, onayZamani: simdi() } : v));
}

/* ---------- Test için ---------- */
export function tumVeriyiSil() {
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k));
}

/* ---------- Yedek ---------- */
export function yedekAl() {
  const veri = {};
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => { veri[k] = localStorage.getItem(k); });
  return { surum: 1, tarih: simdi(), veri };
}

export function yedekYukle(yedek) {
  if (!yedek?.veri || typeof yedek.veri !== "object") throw new Error("Geçersiz yedek dosyası");
  const anahtarlar = Object.keys(yedek.veri).filter((k) => k.startsWith(PREFIX));
  if (anahtarlar.length === 0) throw new Error("Yedekte veri yok");
  anahtarlar.forEach((k) => JSON.parse(yedek.veri[k])); // bozuksa burada hata verir, mevcut veri silinmez
  tumVeriyiSil();
  anahtarlar.forEach((k) => localStorage.setItem(k, yedek.veri[k]));
}