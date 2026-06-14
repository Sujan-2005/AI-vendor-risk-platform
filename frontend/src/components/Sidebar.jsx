import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  ClipboardCheck, 
  CreditCard, 
  History, 
  Settings, 
  LogOut,
  ShieldCheck
} from 'lucide-react';

export const Sidebar = () => {
  const { user, logout } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['Admin', 'RiskAssessor', 'Viewer'] },
    { name: 'Vendor Directory', path: '/vendors', icon: Users, roles: ['Admin', 'RiskAssessor', 'Viewer'] },
    { name: 'Contracts & RAG', path: '/documents', icon: FileText, roles: ['Admin', 'RiskAssessor', 'Viewer', 'VendorContact'] },
    { name: 'Workflow Approvals', path: '/approvals', icon: ClipboardCheck, roles: ['Admin', 'RiskAssessor'] },
    { name: 'Billing & Portal', path: '/billing', icon: CreditCard, roles: ['Admin'] },
    { name: 'Audit Logs', path: '/audit-logs', icon: History, roles: ['Admin'] },
    { name: 'System Settings', path: '/settings', icon: Settings, roles: ['Admin'] },
  ];

  const filteredNavItems = navItems.filter(
    item => user && item.roles.includes(user.role)
  );

  return (
    <aside className="w-64 glass-panel border-r border-slate-800 flex flex-col justify-between h-screen fixed left-0 top-0 z-30">
      <div className="flex flex-col">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-slate-800/60">
          <div className="h-10 w-10 bg-primary/20 rounded-xl flex items-center justify-center border border-primary/40 glow-effect">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-wide uppercase text-white">VentiGuard</h1>
            <span className="text-[10px] text-emerald-400 font-semibold tracking-wider uppercase">AI Risk Engine</span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="mt-8 px-4 space-y-2 flex-grow">
          {filteredNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${
                    isActive
                      ? 'bg-primary text-white shadow-lg shadow-primary/25'
                      : 'text-slate-400 hover:bg-slate-800/40 hover:text-white'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0 group-hover:scale-105 transition-transform" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* User Info / Logout */}
      <div className="p-4 border-t border-slate-800/60">
        <div className="flex items-center gap-3 p-2 bg-slate-800/30 rounded-xl mb-3 border border-slate-800/40">
          <div className="h-9 w-9 bg-primary/30 text-primary rounded-lg flex items-center justify-center font-bold text-sm">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user?.firstName} {user?.lastName}</p>
            <p className="text-[10px] text-slate-400 font-medium truncate">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 transition-all duration-200"
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
};
