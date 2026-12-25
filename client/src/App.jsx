import { Link, Route, Routes } from 'react-router-dom';
import { IncidentListPage } from './pages/IncidentListPage.jsx';
import { IncidentPage } from './pages/IncidentPage.jsx';
import { NewIncidentPage } from './pages/NewIncidentPage.jsx';

export function App() {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">PatchTrail</Link>
        <Link to="/incidents/new" className="button primary">Report incident</Link>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<IncidentListPage />} />
          <Route path="/incidents/new" element={<NewIncidentPage />} />
          <Route path="/incidents/:id" element={<IncidentPage />} />
          <Route path="*" element={<p>Page not found. <Link to="/">Go to all incidents</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
