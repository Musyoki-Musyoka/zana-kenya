import { Navigate, Route, Routes } from 'react-router-dom';
import Nav from './components/Nav.jsx';
import Catalog from './pages/Catalog.jsx';
import EquipmentDetail from './pages/EquipmentDetail.jsx';
import Login from './pages/Login.jsx';
import MyRentals from './pages/MyRentals.jsx';
import Shortlist from './pages/Shortlist.jsx';
import Admin from './pages/Admin.jsx';
import { useAuth } from './context/AuthContext.jsx';

function Private({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/equipment/:id" element={<EquipmentDetail />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/rentals"
            element={
              <Private>
                <MyRentals />
              </Private>
            }
          />
          <Route
            path="/shortlist"
            element={
              <Private>
                <Shortlist />
              </Private>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminOnly>
                <Admin />
              </AdminOnly>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
