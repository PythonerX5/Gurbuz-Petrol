import { NavLink } from "react-router";
import { NAV } from "../../config/nav";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <aside
        aria-label="Ana menü"
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col gap-1 overflow-y-auto bg-white p-3 transition-transform duration-200 motion-reduce:transition-none
          md:sticky md:top-0 md:h-screen md:w-[72px] md:translate-x-0 md:items-center
          lg:w-[230px] lg:items-stretch
          ${open ? "translate-x-0" : "invisible -translate-x-full md:visible"}`}
      >
        <div className="mb-4 flex items-center gap-2 px-3 py-2 text-xl font-extrabold text-indigo-600 md:px-0 lg:px-3">
          <span aria-hidden="true">📒</span>
          <span className="md:hidden lg:inline">Gurbuz Petrol</span>
        </div>

        <nav className="flex w-full flex-col gap-1">
          {NAV.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              title={label}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-3 font-semibold md:justify-center md:px-3 lg:justify-start lg:px-3.5 ${focus} ${
                  isActive ? "bg-indigo-600 text-white" : "text-indigo-950 hover:bg-indigo-50"
                }`
              }
            >
              <span aria-hidden="true">{icon}</span>
              <span className="md:hidden lg:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-20 bg-black/40 md:hidden ${open ? "block" : "hidden"}`}
      />
    </>
  );
}