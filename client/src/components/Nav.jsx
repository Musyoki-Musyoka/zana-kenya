import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const link = ({ isActive }) =>
  `px-3 py-2 rounded-lg text-sm transition ${
    isActive
      ? 'bg-gold/15 text-gold-soft'
      : 'text-parchment-dim hover:text-parchment hover:bg-white/5'
  }`;

export default function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-ground-deep/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gold font-display text-lg font-bold text-ground-deep">
            Z
          </span>
          <span className="font-display text-xl text-parchment">Zana</span>
        </Link>

        <nav className="ml-4 flex items-center gap-1">
          <NavLink to="/" className={link} end>
            Catalog
          </NavLink>
          {user && (
            <NavLink to="/rentals" className={link}>
              My rentals
            </NavLink>
          )}
          {user && (
            <NavLink to="/shortlist" className={link}>
              Shortlist
            </NavLink>
          )}
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={link}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden text-sm text-parchment-dim sm:inline">
                {user.name}
              </span>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="rounded-lg border border-white/15 px-3 py-2 text-sm text-parchment-dim hover:border-gold/40 hover:text-gold-soft"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ground-deep hover:bg-gold-soft"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
