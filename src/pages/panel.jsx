import { Link } from "react-router";
import { YAKITLAR, aktifVardiya, borclular, guncelFiyat, hareketleriGetir, musterileriGetir } from "../lib/db";
import { FaClock, FaMoneyBillWave, FaRegClock } from "react-icons/fa";


const yuvarla = (n) => Math.round(n * 100) / 100;
const para = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
const saat = (iso) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function Kart({ baslik, deger, alt, renk = "text-indigo-950" }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-indigo-900/60">{baslik}</p>
      <p className={`mt-1 text-2xl font-bold ${renk}`}>{deger}</p>
      {alt && <p className="mt-1 text-sm text-indigo-900/60">{alt}</p>}
    </div>
  );
}

export default function Panel() {
  const liste = borclular();
  const toplamTl = liste.reduce((t, m) => t + m.bakiye.tl, 0);
  const litre = Object.fromEntries(
    YAKITLAR.map((y) => [y, liste.reduce((t, m) => t + m.bakiye.litre[y], 0)])
  );
  const toplamLitre = Object.values(litre).reduce((a, b) => a + b, 0);
  const vardiya = aktifVardiya();
  const musteriler = musterileriGetir();
  const adlar = Object.fromEntries(musteriler.map((m) => [m.id, `${m.ad} ${m.soyad}`.trim()]));
  const fiyatYok = YAKITLAR.filter((y) => guncelFiyat(y) == null);
  const son = hareketleriGetir().filter((h) => !h.iptal).slice(-6).reverse();

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="text-2xl font-bold">Panel</h1>

      {fiyatYok.length > 0 && (
        <div role="alert" className="rounded-2xl bg-amber-100 p-4 text-amber-900">
          <strong>Fiyat girilmemiş:</strong> {fiyatYok.join(", ")}. Veresiye girmek için önce{" "}
          <Link to="/ayarlar" className="font-semibold underline">Ayarlar</Link>'dan fiyat ekle.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kart baslik="Açık borç" deger={para(toplamTl)} alt={`${liste.length} borçlu müşteri`} renk="text-red-600" />
        <Kart
          baslik="Borç (litre)"
          deger={`${yuvarla(toplamLitre)} lt`}
          alt={YAKITLAR.map((y) => `${yuvarla(litre[y])} ${y}`).join(" · ")}
        />
        <Kart
          baslik="Vardiya"
          deger={vardiya ? "Açık" : "Kapalı"}
          alt={vardiya ? `${vardiya.sorumlu} · ${saat(vardiya.baslangic)}` : "Açık vardiya yok"}
          renk={vardiya ? "text-green-700" : "text-indigo-950"}
        />
        <Kart baslik="Müşteri" deger={musteriler.length} alt="kayıtlı" />
      </div>

      <div className="flex flex-wrap gap-3">
        {[
          ["/veresiye", <FaRegClock />, "Veresiye ver"],
          ["/odeme", <FaMoneyBillWave />, "Ödeme al"],
          ["/vardiya", <FaClock />, vardiya ? "Vardiyayı kapat" : "Vardiya aç"],
        ].map(([to, icon, etiket]) => (
          <Link
            key={to}
            to={to}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 font-semibold text-white hover:bg-indigo-700"
          >
            <span aria-hidden="true">{icon}</span>
            {etiket}
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-bold">En çok borcu olanlar</h2>
          {liste.length === 0 ? (
            <p className="text-sm text-indigo-900/60">Açık borç yok.</p>
          ) : (
            <ul className="divide-y divide-indigo-100">
              {liste.slice(0, 5).map((m) => (
                <li key={m.id} className="flex justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {m.ad} {m.soyad}
                    {m.lakap && ` “${m.lakap}”`}
                  </span>
                  <strong className="text-red-600">{para(m.bakiye.tl)}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-bold">Son hareketler</h2>
          {son.length === 0 ? (
            <p className="text-sm text-indigo-900/60">Henüz hareket yok.</p>
          ) : (
            <ul className="divide-y divide-indigo-100">
              {son.map((h) => (
                <li key={h.id} className="flex justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0 truncate">
                    {h.tip === "veresiye" ? "⛽" : "💵"} {adlar[h.musteriId] ?? "?"} · {h.litre} lt {h.yakit}
                  </span>
                  <span className="whitespace-nowrap text-indigo-900/60">
                    {para(h.tl)} · {saat(h.tarih)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}