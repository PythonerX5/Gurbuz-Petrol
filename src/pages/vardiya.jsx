import { useState } from "react";
import {
  aktifVardiya,
  hareketleriGetir,
  vardiyaAc,
  vardiyaKapat,
  vardiyaOnayla,
  vardiyalariGetir,
} from "../lib/db";

const BOS = { otomasyonTl: "", otomasyonLitre: "", nakit: "", kart: "" };

const input =
  "w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200";
const btn =
  "h-11 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const para = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: 2 }).format(n);
const zaman = (iso) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const yuvarla = (n) => Math.round(n * 100) / 100;
const sayi = (s) => (s === "" ? 0 : Number(s));

function Alan({ etiket, ...props }) {
  return (
    <label className="block text-sm font-semibold">
      {etiket}
      <input
        type="number"
        step="any"
        min="0"
        inputMode="decimal"
        className={`${input} mt-1 font-normal`}
        {...props}
      />
    </label>
  );
}

function Fark({ fark }) {
  if (fark === 0) return <p className="font-bold text-green-700">Tutuyor ✓</p>;
  return (
    <p className="font-bold text-red-600">
      {fark > 0 ? `Açık: ${para(fark)} eksik` : `Fazla: ${para(-fark)}`}
    </p>
  );
}

export default function Vardiya() {
  const [, setSayac] = useState(0);
  const tazele = () => setSayac((s) => s + 1);

  const [sorumlu, setSorumlu] = useState("");
  const [k, setK] = useState(BOS);
  const [onaylayan, setOnaylayan] = useState("");
  const [hata, setHata] = useState("");

  const vardiya = aktifVardiya();
  const gecmis = vardiyalariGetir().filter((v) => v.durum !== "acik").reverse();

  const veresiyeler = vardiya
    ? hareketleriGetir().filter((h) => h.vardiyaId === vardiya.id && h.tip === "veresiye" && !h.iptal)
    : [];
  const veresiyeTl = yuvarla(veresiyeler.reduce((t, h) => t + h.tl, 0));
  const veresiyeLt = yuvarla(veresiyeler.reduce((t, h) => t + h.litre, 0));
  const odemeler = vardiya
    ? hareketleriGetir().filter((h) => h.vardiyaId === vardiya.id && h.tip === "odeme" && !h.iptal)
    : [];
  const topla = (liste) => yuvarla(liste.reduce((t, h) => t + h.tl, 0));
  const tahsilatNakit = topla(odemeler.filter((h) => h.yontem === "nakit"));
  const tahsilatKart = topla(odemeler.filter((h) => h.yontem === "kart"));
  const fark = yuvarla(
    sayi(k.otomasyonTl) - (sayi(k.nakit) - tahsilatNakit + (sayi(k.kart) - tahsilatKart) + veresiyeTl)
  );

  const degis = (alan) => (e) => setK({ ...k, [alan]: e.target.value });

  const ac = (e) => {
    e.preventDefault();
    try {
      vardiyaAc({ sorumlu: sorumlu.trim() });
      setSorumlu("");
      setHata("");
      tazele();
    } catch (err) {
      setHata(err.message);
    }
  };

  const kapat = (e) => {
    e.preventDefault();
    if (!window.confirm("Vardiya kapatılsın mı? Kapanan vardiya sonradan değiştirilemez, sadece onaylanır.")) return;
    vardiyaKapat(vardiya.id, {
      otomasyonTl: sayi(k.otomasyonTl),
      otomasyonLitre: sayi(k.otomasyonLitre),
      nakit: sayi(k.nakit),
      kart: sayi(k.kart),
    });
    setK(BOS);
    tazele();
  };

  const onayla = (id) => {
    vardiyaOnayla(id, onaylayan.trim());
    tazele();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <h1 className="text-2xl font-bold">Vardiya</h1>

      {!vardiya && (
        <form onSubmit={ac} className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-bold">Vardiya aç</h2>
          <label className="block text-sm font-semibold">
            Sorumlu (ad soyad)
            <input
              className={`${input} mt-1 font-normal`}
              value={sorumlu}
              onChange={(e) => setSorumlu(e.target.value)}
              required
            />
          </label>
          {hata && <p role="alert" className="mt-2 text-sm font-semibold text-red-600">{hata}</p>}
          <button className={`${btn} mt-4`} disabled={!sorumlu.trim()}>Vardiyayı başlat</button>
        </form>
      )}

      {vardiya && (
        <section className="space-y-4">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="font-bold text-green-700">● Açık vardiya</p>
            <p className="mt-1 text-sm">
              {vardiya.sorumlu} · başlangıç {zaman(vardiya.baslangic)}
            </p>
            <p className="mt-2 text-sm">
              Bu vardiyada verilen veresiye: <strong>{para(veresiyeTl)}</strong> · {veresiyeLt} lt ({veresiyeler.length} kayıt)
            </p>
          </div>

          <form onSubmit={kapat} className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2">
            <h2 className="font-bold sm:col-span-2">Vardiyayı kapat</h2>
            <Alan etiket="Otomasyon toplam satış (TL) *" value={k.otomasyonTl} onChange={degis("otomasyonTl")} required />
            <Alan etiket="Otomasyon satılan (litre)" value={k.otomasyonLitre} onChange={degis("otomasyonLitre")} />
            <Alan etiket="Teslim edilen nakit (TL)" value={k.nakit} onChange={degis("nakit")} />
            <Alan etiket="Kart / POS toplamı (TL)" value={k.kart} onChange={degis("kart")} />
            <div className="rounded-xl bg-indigo-50 p-3 sm:col-span-2">
              <p className="text-sm">
                Otomasyon {para(sayi(k.otomasyonTl))} − (nakit {para(sayi(k.nakit))} + kart {para(sayi(k.kart))} + veresiye {para(veresiyeTl)})
              </p>
              {(tahsilatNakit > 0 || tahsilatKart > 0) && (
                <p className="text-sm text-indigo-900/70">
                  Veresiye tahsilatı teslim edilenin içinde, düşüldü: nakit {para(tahsilatNakit)}, kart {para(tahsilatKart)}
                </p>
              )}
              <Fark fark={fark} />
            </div>
            <div className="sm:col-span-2">
              <button className={btn} disabled={k.otomasyonTl === ""}>Vardiyayı kapat</button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold">Geçmiş vardiyalar</h2>
        {gecmis.some((v) => v.durum === "kapali") && (
          <label className="mb-4 block text-sm font-semibold">
            Onaylayan (müdür adı)
            <input
              className={`${input} mt-1 font-normal`}
              value={onaylayan}
              onChange={(e) => setOnaylayan(e.target.value)}
            />
          </label>
        )}
        {gecmis.length === 0 ? (
          <p className="text-sm text-indigo-900/60">Henüz kapanmış vardiya yok.</p>
        ) : (
          <ul className="space-y-3">
            {gecmis.map((v) => (
              <li key={v.id} className="rounded-xl border border-indigo-100 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>{v.sorumlu}</strong>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      v.durum === "onayli" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {v.durum === "onayli" ? "Onaylandı 🔒" : "Onay bekliyor"}
                  </span>
                </div>
                <p className="mt-1 text-indigo-900/60">{zaman(v.baslangic)} → {zaman(v.bitis)}</p>
                <p className="mt-2">
                  Otomasyon {para(v.otomasyonTl)} · nakit {para(v.nakit)} · kart {para(v.kart)} · veresiye {para(v.veresiyeTl)}
                </p>
                <Fark fark={v.fark} />
                {v.durum === "kapali" && (
                  <button className={`${btn} mt-3`} disabled={!onaylayan.trim()} onClick={() => onayla(v.id)}>
                    Onayla ve kilitle
                  </button>
                )}
                {v.durum === "onayli" && <p className="mt-1 text-indigo-900/60">Onaylayan: {v.onaylayan}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}