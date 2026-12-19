import { useEffect, useState } from "react";
import { Outlet } from "react-router";
import Sidebar from "./sidebar/Sidebar";

export default function Layout() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex min-h-screen bg-indigo-50 text-indigo-950">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <main className="min-w-0 flex-1 p-3 md:p-5">
        <div className="mb-4 flex items-center gap-3 md:hidden">
          <button
            onClick={() => setOpen(true)}
            aria-label="Menüyü aç"
            aria-expanded={open}
            className="h-11 w-11 rounded-xl bg-white text-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            ☰
          </button>
          <strong>Defter</strong>
        </div>
        <Outlet />
      </main>
    </div>
  );
}