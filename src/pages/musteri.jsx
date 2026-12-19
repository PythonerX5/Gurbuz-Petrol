import { useState } from "react";
import { Link } from "react-router";
import { bakiye, hareketleriGetir, musteriAra, musteriEkle, musteriGuncelle, musterileriGetir } from "../lib/db";

const BOS = { ad: "", soyad: "", lakap: "", telefon: "", plaka: "" };

const input =
  "w-full rounded-xl border border-indigo-200 bg-white px-3 py-2.5 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-200";
const btn =
  "h-11 rounded-xl bg-indigo-600 px-4 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";
const linkBtn =
  "inline-flex h-10 items-center rounded-xl border border-indigo-200 px-3 text-sm font-semibold hover:bg-indigo-50";

const duzle = (s = "") => s.toLocaleLowerCase("tr").trim();
const plakaListesi = (s) => s.split(",").map((p) => p.trim().toUpperCase()).filter(Boolean);
const para = (n) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(n);
const tarih = (iso) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const borcMetni = (b) => {
  const p = Object.entries(b.litre).filter(([, l]) => l > 0).map(([y, l]) => `${l} lt ${y}`);
  return p.length ? p.join(" · ") : "Borç yok";
};

function Alan({ etiket, ...props }) {
  return (
    <label className="block text-sm font-semibold">
      {etiket}
      <input className={`${input} mt-1 font-normal`} {...props} />
    </label>
  );
}

export default function Musteri() {
  const [, setSayac] = useState(0);
  const tazele = () => setSayac((s) => s + 1);

  const [q, setQ] = useState("");
  const [yeniAcik, setYeniAcik] = useState(false);
  const [form, setForm] = useState(BOS);
  const [hata, setHata] = useState("");
  const [acikId, setAcikId] = useState(null);
  const [duz, setDuz] = useState(BOS);
  const [duzHata, setDuzHata] = useState("");
  const [mesaj, setMesaj] = useState("");

  const liste = musteriAra(q);
  const degis = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const duzDegis = (k) => (e) => setDuz({ ...duz, [k]: e.target.value });

  const benzer = form.ad.trim()
    ? musterileriGetir().filter(
        (m) => duzle(m.ad) === duzle(form.ad) && duzle(m.soyad) === duzle(form.soyad)
      )
    : [];

  const kaydet = (e) => {
    e.preventDefault();
    const ayni = benzer.some((m) => duzle(m.lakap) === duzle(form.lakap));
    if (ayni) {
      setHata("Aynı ad, soyad ve lakapla müşteri zaten var. Ayırt etmek için farklı bir lakap yaz.");
      return;
    }
    try {
      musteriEkle({
        ad: form.ad,
        soyad: form.soyad,
        lakap: form.lakap,
        telefon: form.telefon,
        plakalar: plakaListesi(form.plaka),
      });
      setForm(BOS);
      setHata("");
      setYeniAcik(false);
      setMesaj("Müşteri eklendi.");
    } catch (err) {
      setHata(err.message);
    }
  };

  const ac = (m) => {
    if (acikId === m.id) return setAcikId(null);
    setAcikId(m.id);
    setDuz({ ad: m.ad, soyad: m.soyad, lakap: m.lakap, telefon: m.telefon, plaka: m.plakalar.join(", ") });
    setDuzHata("");
    setMesaj("");
  };

  const guncelle = (e, m) => {
    e.preventDefault();
    if (!duz.ad.trim()) return setDuzHata("Ad zorunlu");
    const cakisma = musterileriGetir().some(
      (x) =>
        x.id !== m.id &&
        duzle(x.ad) === duzle(duz.ad) &&
        duzle(x.soyad) === duzle(duz.soyad) &&
        duzle(x.lakap) === duzle(duz.lakap)
    );
    if (cakisma) return setDuzHata("Aynı ad, soyad ve lakapla başka bir müşteri var.");
    musteriGuncelle(m.id, {
      ad: duz.ad.trim(),
      soyad: duz.soyad.trim(),
      lakap: duz.lakap.trim(),
      telefon: duz.telefon.trim(),
      plakalar: plakaListesi(duz.plaka),
    });
    setDuzHata("");
    setMesaj("Değişiklikler kaydedildi.");
    tazele();
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-bold">Müşteriler</h1>
        <button onClick={() => setYeniAcik(!yeniAcik)} className={btn}>
          {yeniAcik ? "Kapat" : "+ Yeni müşteri"}
        </button>
      </div>

      {mesaj && <p role="status" className="mb-4 rounded-xl bg-green-100 p-3 text-sm font-semibold text-green-900">{mesaj}</p>}

      {yeniAcik && (
        <form onSubmit={kaydet} className="mb-5 grid gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2">
          <Alan etiket="Ad *" value={form.ad} onChange={degis("ad")} required />
          <Alan etiket="Soyad" value={form.soyad} onChange={degis("soyad")} />
          <Alan etiket="Lakap" value={form.lakap} onChange={degis("lakap")} placeholder="Aynı isimdekileri ayırır" />
          <Alan etiket="Telefon" type="tel" value={form.telefon} onChange={degis("telefon")} />
          <div className="sm:col-span-2">
            <Alan etiket="Plaka (birden fazlaysa virgülle)" value={form.plaka} onChange={degis("plaka")} placeholder="42 ABC 123, 42 XYZ 45" />
          </div>
          {benzer.length > 0 && (
            <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900 sm:col-span-2">
              Bu isimde {benzer.length} müşteri zaten var
              {benzer.some((m) => m.lakap) ? ` (${benzer.map((m) => m.lakap || "lakapsız").join(", ")})` : ""}. Karışmaması için lakap ekle.
            </p>
          )}
          {hata && <p className="text-sm font-semibold text-red-600 sm:col-span-2" role="alert">{hata}</p>}
          <div className="sm:col-span-2">
            <button className={btn}>Kaydet</button>
          </div>
        </form>
      )}

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="İsim, soyisim, lakap ya da plaka ara"
        aria-label="Müşteri ara"
        className={`${input} mb-5 h-12`}
      />

      {liste.length === 0 && (
        <p className="rounded-2xl bg-white p-6 text-center text-indigo-900/60">
          {q ? "Bu aramayla müşteri bulunamadı." : "Henüz müşteri yok. Yukarıdan ilkini ekle."}
        </p>
      )}

      <ul className="grid items-start gap-3 sm:grid-cols-2">
        {liste.map((m) => {
          const b = bakiye(m.id);
          const borclu = Object.values(b.litre).some((l) => l > 0);
          const acik = acikId === m.id;
          const h = acik ? hareketleriGetir(m.id).sort((x, y) => y.tarih.localeCompare(x.tarih)).slice(0, 10) : [];
          return (
            <li key={m.id} className={`overflow-hidden rounded-2xl bg-white shadow-sm ${acik ? "sm:col-span-2" : ""}`}>
              <button onClick={() => ac(m)} aria-expanded={acik} className="w-full p-4 text-left hover:bg-indigo-50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-bold">{m.ad} {m.soyad}</p>
                    {m.lakap && <p className="text-sm text-indigo-600">“{m.lakap}”</p>}
                  </div>
                  <span className="text-xs text-indigo-900/40" title="Kullanıcı ID">#{m.id.slice(0, 6)}</span>
                </div>
                {m.telefon && <p className="mt-2 text-sm">📞 {m.telefon}</p>}
                {m.plakalar.length > 0 && <p className="mt-1 text-sm">🚗 {m.plakalar.join(", ")}</p>}
                <p className={`mt-3 text-sm font-semibold ${borclu ? "text-red-600" : "text-green-700"}`}>
                  {borcMetni(b)} {borclu && b.tl > 0 && `· ${para(b.tl)}`}
                </p>
              </button>

              {acik && (
                <div className="space-y-5 border-t border-indigo-100 p-4">
                  <div className="flex flex-wrap gap-2">
                    <Link to="/veresiye" className={linkBtn}>⛽ Veresiye ver</Link>
                    <Link to="/odeme" className={linkBtn}>💵 Ödeme al</Link>
                  </div>

                  <form onSubmit={(e) => guncelle(e, m)} className="grid gap-3 sm:grid-cols-2">
                    <h2 className="font-bold sm:col-span-2">Bilgileri düzenle</h2>
                    <Alan etiket="Ad *" value={duz.ad} onChange={duzDegis("ad")} />
                    <Alan etiket="Soyad" value={duz.soyad} onChange={duzDegis("soyad")} />
                    <Alan etiket="Lakap" value={duz.lakap} onChange={duzDegis("lakap")} />
                    <Alan etiket="Telefon" type="tel" value={duz.telefon} onChange={duzDegis("telefon")} />
                    <div className="sm:col-span-2">
                      <Alan etiket="Plakalar (virgülle)" value={duz.plaka} onChange={duzDegis("plaka")} />
                    </div>
                    {duzHata && <p role="alert" className="text-sm font-semibold text-red-600 sm:col-span-2">{duzHata}</p>}
                    <div className="sm:col-span-2">
                      <button className={btn}>Değişiklikleri kaydet</button>
                    </div>
                  </form>

                  <div>
                    <h2 className="mb-2 font-bold">Borç ve ödeme geçmişi</h2>
                    {h.length === 0 ? (
                      <p className="text-sm text-indigo-900/60">Henüz hareket yok.</p>
                    ) : (
                      <ul className="divide-y divide-indigo-100 text-sm">
                        {h.map((x) => (
                          <li key={x.id} className={`py-2 ${x.iptal ? "text-indigo-900/40 line-through" : ""}`}>
                            <span className={x.tip === "veresiye" ? "font-semibold text-red-600" : "font-semibold text-green-700"}>
                              {x.tip === "veresiye" ? "Veresiye" : "Ödeme"}
                            </span>{" "}
                            · {x.litre} lt {x.yakit} · {para(x.tl)} · {tarih(x.tarih)}
                            {x.iptal && ` · İptal: ${x.iptalNeden}`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}