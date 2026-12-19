import { IoIosHome } from "react-icons/io";
import { FaClock } from "react-icons/fa";
import { BsFillFuelPumpFill } from "react-icons/bs";
import { FaMoneyBillWave } from "react-icons/fa";
import { PiUsersFill } from "react-icons/pi";
import { LuNotepadText } from "react-icons/lu";
import { IoSettings } from "react-icons/io5";


export const NAV = [
    { to: "/", label: "Panel", icon: <IoIosHome /> },
    { to: "/vardiya", label: "Vardiya", icon: <FaClock /> },
    { to: "/veresiye", label: "Veresiye ver", icon: <BsFillFuelPumpFill /> },
    { to: "/odeme", label: "Ödeme al", icon: <FaMoneyBillWave /> },
    { to: "/musteri", label: "Müşteriler", icon: <PiUsersFill /> },
    { to: "/borclular", label: "Borçlular", icon: <LuNotepadText /> },
    { to: "/ayarlar", label: "Ayarlar", icon: <IoSettings /> },
];