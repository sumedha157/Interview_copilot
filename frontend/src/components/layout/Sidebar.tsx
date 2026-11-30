import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils';
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  BarChart3,
  Clock,
  User,
  Settings,
  LogOut,
  ChevronRight,
  Sun,
  Moon,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Resume', href: '/resume', icon: FileText },
  { label: 'Interview', href: '/interview/config', icon: MessageSquare },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'History', href: '/history', icon: Clock },
  { label: 'Profile', href: '/profile', icon: User },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-56 bg-white dark:bg-charcoal-900 border-r border-charcoal-200 dark:border-charcoal-800 flex flex-col z-30 transition-colors duration-200">
      {/* Logo */}
      <div className="px-5 py-4 border-b border-charcoal-200 dark:border-charcoal-800">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-sage-600 dark:bg-emerald-500 rounded flex items-center justify-center shadow-xs dark:shadow-emerald-500/30">
            <span className="text-white text-xs font-bold">AI</span>
          </div>
          <span className="text-sm font-semibold text-charcoal-800 dark:text-white">Interview Copilot</span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto scrollbar-thin">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const isActive = location.pathname === href || location.pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              to={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 text-sm rounded transition-colors',
                isActive
                  ? 'bg-sage-100 text-sage-700 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-r-2 dark:border-emerald-500 font-medium'
                  : 'text-charcoal-500 dark:text-charcoal-400 hover:bg-ivory-200 dark:hover:bg-charcoal-800/80 hover:text-charcoal-800 dark:hover:text-white'
              )}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Theme Toggle Button */}
      <div className="px-3 pb-2">
        <button
          onClick={toggleTheme}
          type="button"
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-charcoal-600 dark:text-charcoal-300 rounded-md bg-ivory-50 dark:bg-charcoal-850 border border-charcoal-200 dark:border-charcoal-700/80 hover:bg-ivory-100 dark:hover:bg-charcoal-800 transition-all cursor-pointer"
          title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
        >
          <span className="flex items-center gap-2">
            {isDark ? (
              <Moon className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500" />
            )}
            <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-charcoal-200/60 dark:bg-charcoal-800 text-charcoal-600 dark:text-emerald-400">
            {isDark ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* User info + logout */}
      <div className="px-3 py-3 border-t border-charcoal-200 dark:border-charcoal-800">
        <div className="flex items-center gap-2.5 px-2 py-1.5 mb-1">
          <div className="w-7 h-7 rounded-full bg-sage-200 dark:bg-emerald-950 border dark:border-emerald-800/60 flex items-center justify-center text-xs font-semibold text-sage-700 dark:text-emerald-300 flex-shrink-0">
            {user?.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-charcoal-700 dark:text-charcoal-200 truncate">{user?.full_name}</p>
            <p className="text-xs text-charcoal-400 dark:text-charcoal-400 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-charcoal-500 dark:text-charcoal-400 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          Sign out
        </button>
      </div>
    </aside>
  );
}
