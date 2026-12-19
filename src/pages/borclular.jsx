import { useState } from "react";
import { YAKITLAR, borclular, guncelFiyat, hareketleriGetir } from "../lib/db";

const input =
  "w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200";

const para = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
const yuvarla = (n) => Math.round(n * 100) / 100;
const tarih = (iso) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const gun = (iso) => new Date(iso).toLocaleDateString("tr-TR");
const duzle = (s = "") => s.toLocaleLowerCase("tr");
const borcMetni = (b) =>
  Object.entries(b.litre).filter(([, l]) => l > 0).map(([y, l]) => `${l} lt ${y}`).join(" · ");

export default function Borclular() {
  const [q, setQ] = useState("");
  const [sirala, setSirala] = useState("tl");
  const [acik, setAcik] = useState(null);

  const tum = borclular();
  const hareketler = hareketleriGetir();

  const satirlar = tum.map((m) => {
    const h = hareketler.filter((x) => x.musteriId === m.id).sort((a, b) => b.tarih.localeCompare(a.tarih));
    const eski = h.filter((x) => x.tip === "veresiye" && !x.iptal).map((x) => x.tarih).sort()[0] ?? null;
    return { ...m, h, eski };
  });

  const t = duzle(q.trim());
  const liste = satirlar
    .filter((m) => !t || duzle(`${m.ad} ${m.soyad} ${m.lakap} ${m.plakalar.join(" ")}`).includes(t))
    .sort((a, b) => {
      if (sirala === "eski") return (a.eski ?? "").localeCompare(b.eski ?? "");
      if (sirala === "isim") return `${a.ad} ${a.soyad}`.localeCompare(`${b.ad} ${b.soyad}`, "tr");
      return b.bakiye.tl - a.bakiye.tl;
    });

  const toplamTl = tum.reduce((s, m) => s + m.bakiye.tl, 0);
  const litre = Object.fromEntries(YAKITLAR.map((y) => [y, yuvarla(tum.reduce((s, m) => s + m.bakiye.litre[y], 0))]));
  const eksikFiyat = YAKITLAR.filter((y) => litre[y] > 0 && guncelFiyat(y) == null);

  const csvIndir = () => {
    const satir = [
      ["Ad", "Soyad", "Lakap", "Telefon", ...YAKITLAR.map((y) => `${y} (lt)`), "Toplam TL"],
      ...liste.map((m) => [m.ad, m.soyad, m.lakap, m.telefon, ...YAKITLAR.map((y) => m.bakiye.litre[y]), m.bakiye.tl]),
    ];
    const csv = "\uFEFF" + satir.map((r) => r.join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "borclular.csv";
    a.click();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">Borçlular</h1>
        <button
          onClick={csvIndir}
          disabled={liste.length === 0}
          className="h-11 rounded-xl bg-indigo-600 px-4 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          CSV indir
        </button>
      </div>

      {eksikFiyat.length > 0 && (
        <div role="alert" className="rounded-2xl bg-amber-100 p-4 text-sm text-amber-900">
          <b>Fiyat girilmemiş:</b> {eksikFiyat.join(", ")}. Bu yakıtların TL karşılığı eksik görünür.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-indigo-900/60">Toplam borç (güncel fiyatla)</p>
          <p className="mt-1 text-2xl font-bold text-red-600">{para(toplamTl)}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-indigo-900/60">Borçlu müşteri</p>
          <p className="mt-1 text-2xl font-bold">{tum.length}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-indigo-900/60">Litre</p>
          {YAKITLAR.map((y) => (
            <p key={y} className="text-sm capitalize">{y}: <b>{litre[y]} lt</b></p>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          className={`${input} min-w-0 flex-1`}
          placeholder="İsim, soyisim, lakap ya da plaka ara"
          aria-label="Borçlu ara"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className={`${input} w-auto`} value={sirala} onChange={(e) => setSirala(e.target.value)} aria-label="Sırala">
          <option value="tl">En çok borç</option>
          <option value="eski">En eski veresiye</option>
          <option value="isim">İsme göre</option>
        </select>
      </div>

      {liste.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-indigo-900/60">
          {tum.length === 0 ? "Açık borç yok." : "Bu aramayla borçlu bulunamadı."}
        </p>
      )}

      <ul className="space-y-3">
        {liste.map((m) => {
          const ac = acik === m.id;
          return (
            <li key={m.id} className="overflow-hidden rounded-2xl bg-white shadow-sm">
              <button
                onClick={() => setAcik(ac ? null : m.id)}
                aria-expanded={ac}
                className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-indigo-50"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold">
                    {m.ad} {m.soyad} {m.lakap && <span className="text-indigo-600">“{m.lakap}”</span>}
                    <span className="ml-2 text-xs font-normal text-indigo-900/40">#{m.id.slice(0, 6)}</span>
                  </p>
                  <p className="mt-1 text-sm text-indigo-900/70">{borcMetni(m.bakiye)}</p>
                  {m.eski && <p className="text-xs text-indigo-900/50">İlk veresiye: {gun(m.eski)}</p>}
                </div>
                <strong className="whitespace-nowrap text-lg text-red-600">{para(m.bakiye.tl)}</strong>
              </button>

              {ac && (
                <div className="border-t border-indigo-100 p-4 text-sm">
                  <p>
                    {m.telefon && <>📞 <a className="font-semibold underline" href={`tel:${m.telefon}`}>{m.telefon}</a> · </>}
                    {m.plakalar.length > 0 ? `🚗 ${m.plakalar.join(", ")}` : "Plaka kayıtlı değil"}
                  </p>
                  <h2 className="mb-2 mt-4 font-bold">Hareket geçmişi</h2>
                  <ul className="divide-y divide-indigo-100">
                    {m.h.slice(0, 20).map((h) => (
                      <li key={h.id} className={`py-2 ${h.iptal ? "text-indigo-900/40 line-through" : ""}`}>
                        <span className={h.tip === "veresiye" ? "font-semibold text-red-600" : "font-semibold text-green-700"}>
                          {h.tip === "veresiye" ? "Veresiye" : "Ödeme"}
                        </span>{" "}
                        · {h.litre} lt {h.yakit} · {para(h.tl)} · {tarih(h.tarih)}
                        <span className="block text-xs text-indigo-900/50">
                          {h.plaka && `${h.plaka} · `}
                          {h.tip === "veresiye" ? h.pompaciId && `Pompacı: ${h.pompaciId}` : `${h.yontem ?? ""} · ${h.tahsilEden ?? ""}`}
                          {h.iptal && ` · İptal: ${h.iptalNeden}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}