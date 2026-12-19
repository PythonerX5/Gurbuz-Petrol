import { useState } from "react";
import { Link } from "react-router";
import {
  YAKITLAR,
  aktifVardiya,
  bakiye,
  fiyatEkle,
  guncelFiyat,
  hareketIptal,
  hareketleriGetir,
  musteriAra,
  musterileriGetir,
  veresiyeEkle,
} from "../lib/db";

const input =
  "w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200";
const btn =
  "h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const para = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 2 }).format(n);
const yuvarla = (n) => Math.round(n * 100) / 100;
const saat = (iso) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const simdiYerel = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const borcMetni = (b) => {
  const parca = Object.entries(b.litre).filter(([, l]) => l > 0).map(([y, l]) => `${l} lt ${y}`);
  return parca.length ? parca.join(" · ") : "Borç yok";
};

export default function Veresiye() {
  const [, setSayac] = useState(0);
  const tazele = () => setSayac((s) => s + 1);

  const [q, setQ] = useState("");
  const [seciliId, setSeciliId] = useState(null);
  const [yakit, setYakit] = useState(YAKITLAR[1]);
  const [tip, setTip] = useState("tl");
  const [deger, setDeger] = useState("");
  const [plaka, setPlaka] = useState("");
  const [pompaci, setPompaci] = useState("");
  const [zaman, setZaman] = useState(simdiYerel());
  const [hizli, setHizli] = useState("");
  const [hata, setHata] = useState("");
  const [basari, setBasari] = useState("");

  const vardiya = aktifVardiya();
  const musteriler = musterileriGetir();
  const secili = musteriler.find((m) => m.id === seciliId) ?? null;
  const sonuc = q.trim() && !secili ? musteriAra(q).slice(0, 8) : [];

  const zamanIso = zaman ? new Date(zaman).toISOString() : new Date().toISOString();
  const fiyat = guncelFiyat(yakit, zamanIso);
  const n = Number(deger);
  const onizleme = fiyat && n > 0 ? (tip === "tl" ? `≈ ${yuvarla(n / fiyat)} lt` : `≈ ${para(n * fiyat)}`) : null;

  const sec = (m) => {
    setSeciliId(m.id);
    setPlaka(m.plakalar[0] ?? "");
    setQ("");
    setBasari("");
  };

  const kaydet = (e) => {
    e.preventDefault();
    try {
      const k = veresiyeEkle({
        musteriId: secili.id,
        yakit,
        girisTipi: tip,
        deger: n,
        plaka: plaka.trim().toUpperCase(),
        pompaciId: pompaci.trim(),
        vardiyaId: vardiya.id,
        tarih: zamanIso,
      });
      const b = bakiye(secili.id);
      setBasari(`${k.litre} lt ${k.yakit} (${para(k.tl)}) yazıldı. Yeni borç: ${borcMetni(b)} ≈ ${para(b.tl)}`);
      setDeger("");
      setSeciliId(null);
      setPlaka("");
      setZaman(simdiYerel());
      setHata("");
    } catch (err) {
      setHata(err.message);
      setBasari("");
    }
  };

  const fiyatKaydet = () => {
    try {
      const bugun = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
      fiyatEkle({ yakit, fiyat: Number(hizli), tarih: bugun });
      setHizli("");
      setHata("");
      tazele();
    } catch (err) {
      setHata(err.message);
    }
  };

  const iptal = (h) => {
    const neden = window.prompt("İptal nedeni?");
    if (!neden?.trim()) return;
    hareketIptal(h.id, neden.trim(), pompaci.trim() || "bilinmiyor");
    tazele();
  };

  const adlar = Object.fromEntries(musteriler.map((m) => [m.id, `${m.ad} ${m.soyad}`.trim()]));
  const son = vardiya
    ? hareketleriGetir().filter((h) => h.vardiyaId === vardiya.id && h.tip === "veresiye").slice(-6).reverse()
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Veresiye ver</h1>

      {!vardiya && (
        <div role="alert" className="rounded-2xl bg-amber-100 p-4 text-amber-900">
          Açık vardiya yok. Veresiye girmek için önce{" "}
          <Link to="/vardiya" className="font-semibold underline">vardiya aç</Link>.
        </div>
      )}
      {basari && <div role="status" className="rounded-2xl bg-green-100 p-4 font-semibold text-green-900">{basari}</div>}

      <form onSubmit={kaydet} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
        <div>
          <span className="text-sm font-semibold">Müşteri</span>
          {secili ? (
            <div className="mt-1 flex items-start justify-between gap-3 rounded-xl bg-indigo-50 p-3">
              <div className="min-w-0 text-sm">
                <p className="font-bold">
                  {secili.ad} {secili.soyad} {secili.lakap && <span className="text-indigo-600">“{secili.lakap}”</span>}
                  <span className="ml-2 text-xs font-normal text-indigo-900/40">#{secili.id.slice(0, 6)}</span>
                </p>
                <p className="mt-1">Mevcut borç: {borcMetni(bakiye(secili.id))}</p>
              </div>
              <button type="button" className="text-sm font-semibold text-indigo-600 underline" onClick={() => setSeciliId(null)}>
                Değiştir
              </button>
            </div>
          ) : (
            <>
              <input
                className={`${input} mt-1`}
                placeholder="İsim, soyisim, lakap ya da plaka ara"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Müşteri ara"
              />
              {q.trim() && sonuc.length === 0 && (
                <p className="mt-2 text-sm text-indigo-900/60">
                  Bulunamadı. <Link to="/musteri" className="font-semibold underline">Müşteri ekle</Link>
                </p>
              )}
              <ul className="mt-2 space-y-1">
                {sonuc.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => sec(m)}
                      className="w-full rounded-xl border border-indigo-100 px-3 py-2 text-left text-sm hover:bg-indigo-50"
                    >
                      <b>{m.ad} {m.soyad}</b> {m.lakap && `“${m.lakap}”`}{" "}
                      <span className="text-indigo-900/50">
                        {m.plakalar.join(", ")} · #{m.id.slice(0, 6)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Plaka
            <input
              className={`${input} mt-1 font-normal uppercase`}
              value={plaka}
              onChange={(e) => setPlaka(e.target.value)}
              list="plakalar"
              placeholder="42 ABC 123"
            />
            <datalist id="plakalar">{secili?.plakalar.map((p) => <option key={p} value={p} />)}</datalist>
          </label>
          <label className="block text-sm font-semibold">
            Pompacı
            <input className={`${input} mt-1 font-normal`} value={pompaci} onChange={(e) => setPompaci(e.target.value)} required />
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Yakıt türü</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {YAKITLAR.map((y) => (
              <button
                type="button"
                key={y}
                onClick={() => setYakit(y)}
                aria-pressed={yakit === y}
                className={`h-11 rounded-xl border px-4 font-semibold capitalize ${
                  yakit === y ? "border-indigo-600 bg-indigo-600 text-white" : "border-indigo-200 bg-white"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </fieldset>

        {fiyat == null ? (
          <div className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
            <p className="font-semibold">{yakit} için fiyat yok.</p>
            <div className="mt-2 flex gap-2">
              <input
                type="number" step="any" min="0" inputMode="decimal"
                className={input} placeholder="Litre fiyatı (TL)"
                value={hizli} onChange={(e) => setHizli(e.target.value)}
              />
              <button type="button" className={btn} disabled={!(Number(hizli) > 0)} onClick={fiyatKaydet}>
                Kaydet
              </button>
            </div>
            <p className="mt-1">Bu fiyat bugünün başından itibaren geçerli olur. Asıl yönetim Ayarlar sayfasında olacak.</p>
          </div>
        ) : (
          <p className="text-sm text-indigo-900/70">Birim fiyat: <b>{para(fiyat)}</b> / lt</p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="text-sm font-semibold">Neyi gireceksin?</span>
            <div className="mt-1 flex gap-2">
              {[["tl", "TL"], ["litre", "Litre"]].map(([v, t]) => (
                <button
                  type="button" key={v} onClick={() => setTip(v)} aria-pressed={tip === v}
                  className={`h-11 flex-1 rounded-xl border font-semibold ${
                    tip === v ? "border-indigo-600 bg-indigo-600 text-white" : "border-indigo-200 bg-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <label className="block text-sm font-semibold">
            {tip === "tl" ? "Tutar (TL)" : "Miktar (litre)"}
            <input
              type="number" step="any" min="0" inputMode="decimal"
              className={`${input} mt-1 font-normal`}
              value={deger} onChange={(e) => setDeger(e.target.value)} required
            />
            {onizleme && <span className="mt-1 block font-bold text-indigo-600">{onizleme}</span>}
          </label>
        </div>

        <label className="block text-sm font-semibold">
          Verildiği zaman <span className="font-normal text-indigo-900/50">(gece sonu girişte düzeltebilirsin)</span>
          <input type="datetime-local" className={`${input} mt-1 font-normal`} value={zaman} onChange={(e) => setZaman(e.target.value)} />
        </label>

        {hata && <p role="alert" className="text-sm font-semibold text-red-600">{hata}</p>}
        <button className={btn} disabled={!vardiya || !secili || !pompaci.trim() || !(n > 0) || fiyat == null}>
          Veresiyeyi kaydet
        </button>
      </form>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold">Bu vardiyadaki son kayıtlar</h2>
        {son.length === 0 ? (
          <p className="text-sm text-indigo-900/60">Henüz kayıt yok.</p>
        ) : (
          <ul className="divide-y divide-indigo-100">
            {son.map((h) => (
              <li key={h.id} className={`flex items-center justify-between gap-2 py-2 text-sm ${h.iptal ? "text-indigo-900/40 line-through" : ""}`}>
                <span className="min-w-0 truncate">
                  {adlar[h.musteriId] ?? "?"} · {h.litre} lt {h.yakit} · {para(h.tl)} · {saat(h.tarih)}
                </span>
                {!h.iptal && (
                  <button type="button" className="shrink-0 font-semibold text-red-600" onClick={() => iptal(h)}>
                    İptal
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}