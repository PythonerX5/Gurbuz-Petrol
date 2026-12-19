import { Routes, Route } from "react-router";
import Layout from "./components/layout";
import Musteri from "./pages/musteri";
import Panel from "./pages/panel";
import Vardiya from "./pages/vardiya";
import Veresiye from "./pages/veresiye";
import Odeme from "./pages/odeme";
import Borclular from "./pages/borclular";
import Ayarlar from "./pages/ayarlar";

const Baslik = ({ children }) => <h1 className="text-2xl font-bold">{children}</h1>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Panel />} />
        <Route path="vardiya" element={<Vardiya />} />
        <Route path="veresiye" element={<Veresiye/>} />
        <Route path="odeme" element={<Odeme/>} />
        <Route path="musteri" element={<Musteri />} />
        <Route path="borclular" element={<Borclular/>} />
        <Route path="ayarlar" element={<Ayarlar/>} />
      </Route>
    </Routes>
  );
}