import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-ivory-100 dark:bg-charcoal-900 text-charcoal-800 dark:text-charcoal-100 flex transition-colors duration-200">
      <Sidebar />
      <main className="flex-1 ml-56 min-h-screen bg-ivory-100 dark:bg-charcoal-900 transition-colors duration-200">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
