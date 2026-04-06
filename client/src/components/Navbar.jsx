import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

function Navbar() {
  const { isAuthenticated, logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/" className="text-lg font-semibold tracking-wide text-white">
          InterviewForge
        </Link>

        {isAuthenticated ? (
          <div className="flex items-center gap-4 text-sm text-slate-200">
            <NavLink to="/dashboard" className="hover:text-white">
              Dashboard
            </NavLink>
            <NavLink to="/history" className="hover:text-white">
              History
            </NavLink>
            <span className="hidden rounded-full border border-orange-400/30 bg-orange-500/10 px-3 py-1 text-orange-100 sm:inline-flex">
              {user?.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-white px-4 py-2 font-medium text-slate-950 transition hover:bg-orange-200"
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-slate-200 hover:text-white">
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-orange-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-orange-400"
            >
              Create account
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;
