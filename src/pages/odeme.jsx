import { useState } from "react";
import { Link } from "react-router";
import {
  YAKITLAR,
  aktifVardiya,
  bakiye,
  guncelFiyat,
  hareketIptal,
  hareketleriGetir,
  musteriAra,
  musterileriGetir,
  odemeAl,
} from "../lib/db";

const input =
  "w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200";
const btn =
  "h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";
const secBtn = (aktif) =>
  `h-11 rounded-xl border px-4 font-semibold capitalize disabled:cursor-not-allowed disabled:opacity-40 ${
    aktif ? "border-indigo-600 bg-indigo-600 text-white" : "border-indigo-200 bg-white"
  }`;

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

export default function Odeme() {
  const [, setSayac] = useState(0);
  const tazele = () => setSayac((s) => s + 1);

  const [q, setQ] = useState("");
  const [seciliId, setSeciliId] = useState(null);
  const [yakit, setYakit] = useState(null);
  const [tip, setTip] = useState("tl");
  const [deger, setDeger] = useState("");
  const [yontem, setYontem] = useState("nakit");
  const [alan, setAlan] = useState("");
  const [zaman, setZaman] = useState(simdiYerel());
  const [hata, setHata] = useState("");
  const [basari, setBasari] = useState("");

  const vardiya = aktifVardiya();
  const musteriler = musterileriGetir();
  const secili = musteriler.find((m) => m.id === seciliId) ?? null;
  const sonuc = q.trim() && !secili ? musteriAra(q).slice(0, 8) : [];

  const b = secili ? bakiye(secili.id) : null;
  const borcluYakitlar = b ? YAKITLAR.filter((y) => b.litre[y] > 0) : [];
  const aktifYakit = borcluYakitlar.includes(yakit) ? yakit : borcluYakitlar[0] ?? null;
  const borcLitre = aktifYakit ? b.litre[aktifYakit] : 0;

  const zamanIso = zaman ? new Date(zaman).toISOString() : new Date().toISOString();
  const fiyat = aktifYakit ? guncelFiyat(aktifYakit, zamanIso) : null;
  const n = Number(deger);
  const odenenLitre = fiyat && n > 0 ? yuvarla(tip === "tl" ? n / fiyat : n) : 0;
  const odenenTl = fiyat && n > 0 ? yuvarla(tip === "tl" ? n : n * fiyat) : 0;
  const fazla = odenenLitre > borcLitre + 0.01;
  const kalan = yuvarla(borcLitre - odenenLitre);

  const sec = (m) => {
    setSeciliId(m.id);
    setYakit(null);
    setQ("");
    setBasari("");
  };

  const kaydet = (e) => {
    e.preventDefault();
    try {
      const k = odemeAl({
        musteriId: secili.id,
        yakit: aktifYakit,
        girisTipi: tip,
        deger: n,
        yontem,
        tahsilEden: alan.trim(),
        vardiyaId: vardiya.id,
        tarih: zamanIso,
      });
      const yeni = bakiye(secili.id);
      setBasari(`${para(k.tl)} (${yontem}) alındı, ${k.litre} lt ${k.yakit} düşüldü. Kalan borç: ${borcMetni(yeni)}`);
      setDeger("");
      setSeciliId(null);
      setZaman(simdiYerel());
      setHata("");
    } catch (err) {
      setHata(err.message);
      setBasari("");
    }
  };

  const iptal = (h) => {
    const neden = window.prompt("İptal nedeni?");
    if (!neden?.trim()) return;
    hareketIptal(h.id, neden.trim(), alan.trim() || "bilinmiyor");
    tazele();
  };

  const adlar = Object.fromEntries(musteriler.map((m) => [m.id, `${m.ad} ${m.soyad}`.trim()]));
  const son = vardiya
    ? hareketleriGetir().filter((h) => h.vardiyaId === vardiya.id && h.tip === "odeme").slice(-6).reverse()
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Ödeme al</h1>

      {!vardiya && (
        <div role="alert" className="rounded-2xl bg-amber-100 p-4 text-amber-900">
          Açık vardiya yok. Ödeme almak için önce{" "}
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
                <p className="mt-1">Borç: {borcMetni(b)} {b.tl > 0 && `≈ ${para(b.tl)}`}</p>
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
              {q.trim() && sonuc.length === 0 && <p className="mt-2 text-sm text-indigo-900/60">Müşteri bulunamadı.</p>}
              <ul className="mt-2 space-y-1">
                {sonuc.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => sec(m)}
                      className="w-full rounded-xl border border-indigo-100 px-3 py-2 text-left text-sm hover:bg-indigo-50"
                    >
                      <b>{m.ad} {m.soyad}</b> {m.lakap && `“${m.lakap}”`}{" "}
                      <span className="text-indigo-900/50">{borcMetni(bakiye(m.id))} · #{m.id.slice(0, 6)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {secili && borcluYakitlar.length === 0 && (
          <p className="rounded-xl bg-green-100 p-3 text-sm font-semibold text-green-900">Bu müşterinin açık borcu yok.</p>
        )}

        {secili && borcluYakitlar.length > 0 && (
          <>
            <fieldset>
              <legend className="text-sm font-semibold">Hangi yakıt borcuna?</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {YAKITLAR.map((y) => (
                  <button
                    type="button" key={y} disabled={!borcluYakitlar.includes(y)}
                    onClick={() => setYakit(y)} aria-pressed={aktifYakit === y} className={secBtn(aktifYakit === y)}
                  >
                    {y} · {b.litre[y]} lt
                  </button>
                ))}
              </div>
            </fieldset>

            {fiyat == null ? (
              <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
                {aktifYakit} için fiyat yok. Veresiye sayfasındaki fiyat kutusundan ya da Ayarlar'dan ekle.
              </p>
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
                      className={`${secBtn(tip === v)} flex-1`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block text-sm font-semibold">
                {tip === "tl" ? "Alınan tutar (TL)" : "Düşülecek miktar (litre)"}
                <input
                  type="number" step="any" min="0" inputMode="decimal"
                  className={`${input} mt-1 font-normal`}
                  value={deger} onChange={(e) => setDeger(e.target.value)} required
                />
                <button
                  type="button"
                  className="mt-1 text-sm font-semibold text-indigo-600 underline"
                  onClick={() => { setTip("litre"); setDeger(String(borcLitre)); }}
                >
                  Tamamını öde ({borcLitre} lt)
                </button>
              </label>
            </div>

            {odenenLitre > 0 && (
              <div className={`rounded-xl p-3 text-sm ${fazla ? "bg-red-100 text-red-800" : "bg-indigo-50"}`}>
                {fazla
                  ? `Bu tutar borçtan fazla (borç ${borcLitre} lt).`
                  : `${odenenLitre} lt düşer (${para(odenenTl)}). Kalan: ${kalan} lt ${aktifYakit}`}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="text-sm font-semibold">Ödeme şekli</span>
                <div className="mt-1 flex gap-2">
                  {[["nakit", "Nakit"], ["kart", "Kart"]].map(([v, t]) => (
                    <button
                      type="button" key={v} onClick={() => setYontem(v)} aria-pressed={yontem === v}
                      className={`${secBtn(yontem === v)} flex-1`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <label className="block text-sm font-semibold">
                Tahsil eden
                <input className={`${input} mt-1 font-normal`} value={alan} onChange={(e) => setAlan(e.target.value)} required />
              </label>
            </div>

            <label className="block text-sm font-semibold">
              Alındığı zaman
              <input type="datetime-local" className={`${input} mt-1 font-normal`} value={zaman} onChange={(e) => setZaman(e.target.value)} />
            </label>
          </>
        )}

        {hata && <p role="alert" className="text-sm font-semibold text-red-600">{hata}</p>}
        <button
          className={btn}
          disabled={!vardiya || !secili || !aktifYakit || fiyat == null || !(n > 0) || fazla || !alan.trim()}
        >
          Ödemeyi kaydet
        </button>
      </form>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold">Bu vardiyadaki son ödemeler</h2>
        {son.length === 0 ? (
          <p className="text-sm text-indigo-900/60">Henüz ödeme yok.</p>
        ) : (
          <ul className="divide-y divide-indigo-100">
            {son.map((h) => (
              <li key={h.id} className={`flex items-center justify-between gap-2 py-2 text-sm ${h.iptal ? "text-indigo-900/40 line-through" : ""}`}>
                <span className="min-w-0 truncate">
                  {adlar[h.musteriId] ?? "?"} · {para(h.tl)} {h.yontem} · {h.litre} lt {h.yakit} · {saat(h.tarih)}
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