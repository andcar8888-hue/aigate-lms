import { Routes, Route } from 'react-router-dom';

function Placeholder({ label }: { label: string }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <p className="text-lg text-slate-500">{label} — coming in Phase 3</p>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Placeholder label="Home" />} />
      <Route path="/login" element={<Placeholder label="Login" />} />
      <Route path="/contact" element={<Placeholder label="Contact Us" />} />
    </Routes>
  );
}
