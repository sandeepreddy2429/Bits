import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Users, Mail, LogOut, Database, LayoutDashboard, Menu, X, PieChart, BarChart3, Shield 
} from 'lucide-react';
import AdminChatbot from './AdminChatbot';

export default function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adminUser, setAdminUser] = useState('Manoj');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    // Check administrative session
    const isAdmin = localStorage.getItem('admin') === 'true';
    setIsLoggedIn(isAdmin);
    
    if (!isAdmin) {
      navigate('/admin/login');
    }
    
    const user = localStorage.getItem('adminUser');
    if (user) setAdminUser(user);
  }, [location, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('admin');
    localStorage.removeItem('adminUser');
    setIsLoggedIn(false);
    navigate('/admin/login');
  };

  const menuItems = [
    { name: 'Admin Dashboard', path: '/admin/admission-analytics', icon: BarChart3 },
    { name: 'Contact Inquiries', path: '/admin/contact-dashboard', icon: Mail },
    { name: 'Analytics', path: '/admin/fee-analytics', icon: PieChart },
    { name: 'Student Database', path: '/admin/dashboard', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans">
      
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800 flex flex-col z-50 transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900">
          <Link to="/" className="flex items-center space-x-3">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white font-extrabold text-lg flex items-center justify-center shadow-lg">
              B
            </span>
            <div className="flex flex-col">
              <strong className="text-white text-sm font-bold leading-tight">BITS Admin</strong>
              <span className="text-[9px] text-emerald-400 font-medium tracking-wider uppercase">Control Panel</span>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <div className="text-[10px] text-slate-500 uppercase tracking-widest px-3 mb-2 font-semibold">Management</div>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-600/20 to-teal-600/20 border border-emerald-500/20 text-emerald-400'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-3 rounded-xl">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-xs">
                {adminUser[0]?.toUpperCase()}
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-200 leading-tight">{adminUser}</span>
                <span className="text-[8px] text-slate-500">Administrator</span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <header className="sticky top-0 bg-slate-950/80 backdrop-blur-md border-b border-slate-900 py-4 px-6 flex justify-between items-center z-30">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center space-x-2 text-xs text-slate-400">
              <Database className="w-3.5 h-3.5 text-emerald-500" />
              <span>Production Database Connected</span>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <Link to="/admin/admission-analytics" className="text-white bg-emerald-600/20 px-3 py-1.5 rounded-lg border border-emerald-500/30 flex items-center gap-2 text-xs font-semibold">
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Panel</span>
              </Link>
            ) : (
              <Link to="/admin/login" className="text-white bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 text-xs font-semibold">
                Admin Login
              </Link>
            )}
            
            <div className="h-3 w-px bg-slate-800"></div>
            
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-850 hover:bg-rose-950/20 hover:text-rose-400 transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 relative">
          {children}
        </main>
      </div>

      <AdminChatbot />
    </div>
  );
}