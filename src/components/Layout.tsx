import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Settings, UserCircle, LogOut, Menu, X } from 'lucide-react';
import { LOGIN_DISABLED } from '../config';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  pageLabel: string;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  children: ReactNode;
}

export default function Layout({ pageLabel, searchQuery, onSearchChange, children }: LayoutProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [localSearch, setLocalSearch] = useState('');

  const mainNav = [
    { label: 'Home', path: '/dashboard' },
    { label: 'Accounts', path: '/accounts' },
    { label: 'Payments', path: '/payments' },
    { label: 'Markets', path: '/markets' },
    { label: 'Loans', path: '/loans' },
  ];

  const handleLogout = async () => {
    if (LOGIN_DISABLED) {
      navigate('/');
      return;
    }
    await logout();
    navigate('/login');
  };

  const activeSearchValue = searchQuery !== undefined ? searchQuery : localSearch;
  const handleSearch = (val: string) => {
    if (onSearchChange) {
      onSearchChange(val);
    } else {
      setLocalSearch(val);
    }
  };

  const isHomeActive = location.pathname === '/dashboard' || location.pathname === '/';

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#2C221E] flex">
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Espresso Brown Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-56 bg-[#4E3B31] text-white flex flex-col justify-between transition-transform duration-150 lg:static lg:translate-x-0 shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand Crest & Bank Name */}
          <div className="pt-6 pb-7 px-6 flex flex-col items-center relative">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden absolute top-4 right-4 text-white/80 hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <Link to="/dashboard" className="flex flex-col items-center gap-2 group">
              <svg
                viewBox="0 0 64 64"
                fill="none"
                className="w-12 h-12 text-white"
                aria-hidden="true"
              >
                <path
                  d="M27 31C23 23 19 14 23 8C27 14 31 20 34 25C39 19 45 12 49 11C49 19 46 27 42 33C45 36 46 41 42 46C38 51 31 53 26 50C25 53 22 55 18 55C20 51 20 48 18 44C15 41 14 36 16 32C12 31 10 29 9 27C13 27 17 28 20 30C22 30 24 31 27 31Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="17" cy="31" r="1.2" fill="currentColor" />
              </svg>
              <span className="text-sm font-semibold tracking-wide text-white">UIU Bank</span>
            </Link>
          </div>

          {/* Primary Navigation */}
          <nav className="space-y-1">
            {mainNav.map((item) => {
              const active =
                item.path === '/dashboard' ? isHomeActive : location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`block px-6 py-2.5 text-sm transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#6F584D] text-white font-medium rounded-r-md'
                      : 'text-white/90 hover:bg-[#5D493E]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Links */}
        <div className="px-6 pb-8 pt-6 space-y-5">
          <div className="space-y-3.5">
            <Link
              to="/security"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                location.pathname === '/security' ? 'text-white underline' : 'text-white/90 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Settings</span>
            </Link>
            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                location.pathname === '/profile' ? 'text-white underline' : 'text-white/90 hover:text-white'
              }`}
            >
              <UserCircle className="w-4 h-4 shrink-0" />
              <span>Profile</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-100 text-[#1D5BB8] text-xs font-medium px-4 py-1.5 rounded-full transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top White Header */}
        <header className="h-[68px] bg-white border-b border-[#DFC6C0] px-6 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-[#4E3B31]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-sm font-medium text-[#2C221E] whitespace-nowrap shrink-0">
              {pageLabel}
            </span>

            <input
              type="search"
              value={activeSearchValue}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="search"
              aria-label="Search"
              className="w-40 sm:w-64 md:w-72 border border-[#DFC6C0] rounded-lg px-4 py-1.5 text-sm text-center focus:text-left placeholder:text-[#2C221E] text-[#2C221E] focus:outline-none focus:border-[#C57B57]"
            />
          </div>

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => setShowNotifications((v) => !v)}
              className="border border-[#DFC6C0] hover:bg-[#FAF6F2] text-[#2C221E] text-sm px-4 sm:px-5 py-1.5 rounded-lg transition-colors whitespace-nowrap"
            >
              Notification
            </button>

            <Link
              to="/profile"
              className="border border-[#DFC6C0] hover:bg-[#FAF6F2] text-[#2C221E] text-sm px-5 sm:px-6 py-1.5 rounded-lg transition-colors whitespace-nowrap"
            >
              Owner
            </Link>

            {showNotifications && (
              <div className="absolute right-0 top-12 w-72 bg-white border border-[#DFC6C0] rounded-lg shadow-sm p-4 z-50">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#2C221E]">Notifications</p>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-[#7B6960] hover:text-[#2C221E]"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 text-xs text-[#5E4E47]">
                  <p className="pb-2 border-b border-[#F2EAE4]">
                    Account access is active for {user?.full_name || 'Customer'}.
                  </p>
                  <p>
                    Use Accounts or Payments to deposit, transfer, or adjust transaction limits.
                  </p>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-6 sm:px-10 py-8 max-w-6xl w-full">{children}</main>
      </div>
    </div>
  );
}
