import { useState } from "react";
import { YAKITLAR, fiyatEkle, fiyatlariGetir, guncelFiyat, tumVeriyiSil, yedekAl, yedekYukle } from "../lib/db";

const input =
  "w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200";
const btn =
  "h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const para = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 2 }).format(n);
const tarih = (iso) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const simdiYerel = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function Ayarlar() {
  const [, setSayac] = useState(0);
  const tazele = () => setSayac((s) => s + 1);

  const [yakit, setYakit] = useState(YAKITLAR[1]);
  const [fiyat, setFiyat] = useState("");
  const [zaman, setZaman] = useState(simdiYerel());
  const [hata, setHata] = useState("");
  const [mesaj, setMesaj] = useState("");

  const simdi = new Date().toISOString();
  const tumu = fiyatlariGetir().sort((a, b) => b.tarih.localeCompare(a.tarih));
  const guncel = Object.fromEntries(
    YAKITLAR.map((y) => [y, tumu.find((f) => f.yakit === y && f.tarih <= simdi) ?? null])
  );

  const ekle = (e) => {
    e.preventDefault();
    const yeni = Number(fiyat);
    const zamanIso = new Date(zaman).toISOString();
    const eski = guncelFiyat(yakit, zamanIso);
    if (
      eski &&
      Math.abs(yeni - eski) / eski > 0.2 &&
      !window.confirm(`${yakit} fiyatı ${eski} TL'den ${yeni} TL'ye değişiyor (%20'den fazla). Doğru mu?`)
    )
      return;
    try {
      fiyatEkle({ yakit, fiyat: yeni, tarih: zamanIso });
      setFiyat("");
      setHata("");
      setMesaj(`${yakit} fiyatı kaydedildi.`);
      tazele();
    } catch (err) {
      setHata(err.message);
      setMesaj("");
    }
  };

  const indir = () => {
    const blob = new Blob([JSON.stringify(yedekAl(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `defter-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const yukle = async (e) => {
    const dosya = e.target.files?.[0];
    e.target.value = "";
    if (!dosya) return;
    try {
      const yedek = JSON.parse(await dosya.text());
      if (!window.confirm("Mevcut tüm veri silinip yedektekiyle değiştirilecek. Devam edilsin mi?")) return;
      yedekYukle(yedek);
      setHata("");
      setMesaj("Yedek yüklendi.");
      tazele();
    } catch (err) {
      setHata(err.message || "Yedek dosyası okunamadı");
      setMesaj("");
    }
  };

  const sifirla = () => {
    const cevap = window.prompt("Tüm müşteri, borç ve vardiya verisi silinecek. Onaylamak için sil yaz.");
    if ((cevap ?? "").toLocaleLowerCase("tr").replace("ı", "i").trim() !== "sil") return;
    tumVeriyiSil();
    setHata("");
    setMesaj("Tüm veri silindi.");
    tazele();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Ayarlar</h1>

      {mesaj && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm font-semibold text-green-900">{mesaj}</p>}
      {hata && <p role="alert" className="rounded-xl bg-red-100 p-3 text-sm font-semibold text-red-800">{hata}</p>}

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold">Yakıt fiyatları (litre)</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {YAKITLAR.map((y) => (
            <div key={y} className="rounded-xl bg-indigo-50 p-3">
              <p className="text-sm font-semibold capitalize text-indigo-900/70">{y}</p>
              <p className="text-xl font-bold">{guncel[y] ? para(guncel[y].fiyat) : "Fiyat yok"}</p>
              {guncel[y] && <p className="text-xs text-indigo-900/50">{tarih(guncel[y].tarih)} itibarıyla</p>}
            </div>
          ))}
        </div>

        <form onSubmit={ekle} className="mt-5 grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-semibold">
            Yakıt
            <select className={`${input} mt-1 font-normal capitalize`} value={yakit} onChange={(e) => setYakit(e.target.value)}>
              {YAKITLAR.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Yeni fiyat (TL / lt)
            <input
              type="number" step="any" min="0" inputMode="decimal" required
              className={`${input} mt-1 font-normal`} value={fiyat} onChange={(e) => setFiyat(e.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold">
            Geçerli olduğu zaman
            <input type="datetime-local" required className={`${input} mt-1 font-normal`} value={zaman} onChange={(e) => setZaman(e.target.value)} />
          </label>
          <div className="sm:col-span-3">
            <button className={btn} disabled={!(Number(fiyat) > 0)}>Fiyatı ekle</button>
          </div>
        </form>
        <p className="mt-3 text-sm text-indigo-900/60">
          Fiyat değişince eski kayıtlar bozulmaz, her veresiye kendi fiyatıyla saklanır. Borçların TL karşılığı güncel fiyatla hesaplanır.
        </p>

        <h3 className="mb-2 mt-5 font-bold">Fiyat geçmişi</h3>
        {tumu.length === 0 ? (
          <p className="text-sm text-indigo-900/60">Henüz fiyat girilmemiş.</p>
        ) : (
          <ul className="divide-y divide-indigo-100 text-sm">
            {tumu.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="capitalize"><b>{f.yakit}</b> · {para(f.fiyat)}</span>
                <span className="text-indigo-900/60">
                  {tarih(f.tarih)}
                  {guncel[f.yakit]?.id === f.id && (
                    <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">güncel</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-1 font-bold">Yedek</h2>
        <p className="mb-3 text-sm text-indigo-900/60">
          Veriler şimdilik sadece bu tarayıcıda duruyor. Tarayıcı verisi temizlenirse kaybolur, düzenli yedek al.
        </p>
        <div className="flex flex-wrap gap-3">
          <button onClick={indir} className={btn}>Yedeği indir</button>
          <label className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-indigo-300 px-5 font-semibold hover:bg-indigo-50 focus-within:outline-2 focus-within:outline-indigo-600">
            Yedekten yükle
            <input type="file" accept="application/json,.json" onChange={yukle} className="sr-only" />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-red-200 bg-white p-4 shadow-sm">
        <h2 className="mb-1 font-bold text-red-700">Test verisini sil</h2>
        <p className="mb-3 text-sm text-indigo-900/60">Deneme bittiğinde tüm müşteri, borç, vardiya ve fiyat kayıtlarını siler. Geri alınamaz.</p>
        <button onClick={sifirla} className="h-11 rounded-xl bg-red-600 px-5 font-semibold text-white hover:bg-red-700">
          Tüm veriyi sil
        </button>
      </section>
    </div>
  );
}