import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import About from "./pages/About";
import Admin from "./pages/Admin";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import PdfViewer from "./pages/PdfViewer";
import Philosophy from "./pages/Philosophy";
import Resources from "./pages/Resources";
import LegacyResource from "./pages/LegacyResource";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/about" element={<About />} />
        <Route path="/about/philosophy" element={<Philosophy />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/pdf/:name" element={<PdfViewer />} />
        <Route path="/resource/general/PdfDocument" element={<PdfViewer />} />
        <Route
          path="/resource/general/MagicEightBall"
          element={
            <LegacyResource href="https://static.nicholasmcqueen.com/sites/tools/magic-eight-ball/" />
          }
        />
        <Route
          path="/resource/6/Math/6.NS.1/Lesson10Session4"
          element={
            <LegacyResource href="https://static.nicholasmcqueen.com/sites/math-tools/lesson-10-session-4/" />
          }
        />
        <Route path="/resource/*" element={<Navigate to="/resources" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
