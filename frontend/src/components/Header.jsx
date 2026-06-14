import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSelector, useDispatch } from 'react-redux';
import { markAsRead, markAllAsRead, clearAlerts } from '../redux/slices/notificationSlice.js';
import { Bell, Check, Trash2, Shield, Calendar } from 'lucide-react';

export const Header = ({ title = 'Risk Platform' }) => {
  const { tenant } = useAuth();
  const dispatch = useDispatch();
  const { alerts, unreadCount } = useSelector((state) => state.notifications);
  const [showNotifications, setShowNotifications] = useState(false);

  const getAlertIconClass = (type) => {
    switch (type) {
      case 'workflow': return 'text-amber-400 bg-amber-950/40 border-amber-800/40';
      case 'document': return 'text-indigo-400 bg-indigo-950/40 border-indigo-800/40';
      case 'vendor': return 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40';
      default: return 'text-violet-400 bg-violet-950/40 border-violet-800/40';
    }
  };

  return (
    <header className="h-20 border-b border-slate-800/60 flex items-center justify-between px-8 bg-background/40 backdrop-blur-md sticky top-0 z-20">
      <div>
        <h2 className="text-xl font-bold text-white tracking-wide">{title}</h2>
        <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
          <Calendar className="h-3.5 w-3.5" />
          <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      <div className="flex items-center gap-6">
        {/* Tenant Scope Indicator */}
        {tenant && (
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold text-slate-200">{tenant.name}</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-primary/20 text-primary border border-primary/30 font-bold uppercase tracking-wider">
              {tenant.subscription?.plan || 'Free'} Plan
            </span>
          </div>
        )}

        {/* Real-time Alerts Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative h-10 w-10 bg-slate-900/60 hover:bg-slate-850 border border-slate-800 rounded-xl flex items-center justify-center text-slate-300 hover:text-white transition-all group"
          >
            <Bell className="h-5 w-5 group-hover:rotate-12 transition-transform" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 bg-rose-550 border-2 border-background text-[10px] font-bold text-white rounded-full flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 glass-panel border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                <span className="text-sm font-bold text-white">Notifications ({unreadCount})</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => dispatch(markAllAsRead())}
                    title="Mark all as read"
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/60 transition"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => dispatch(clearAlerts())}
                    title="Clear notifications"
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800/60 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/50">
                {alerts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No active notifications
                  </div>
                ) : (
                  alerts.map((alert) => (
                    <div
                      key={alert.id}
                      onClick={() => dispatch(markAsRead(alert.id))}
                      className={`p-3.5 flex gap-3 cursor-pointer transition ${
                        alert.read ? 'bg-transparent hover:bg-slate-800/20' : 'bg-primary/5 hover:bg-primary/10'
                      }`}
                    >
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border ${getAlertIconClass(alert.type)}`}>
                        <Shield className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs ${alert.read ? 'text-slate-400' : 'text-white font-medium'}`}>
                          {alert.message}
                        </p>
                        <span className="text-[10px] text-slate-500 font-medium block mt-1">
                          {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
