import React from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { CreditCard, Check, Sparkles, ShieldCheck, Flame, Zap } from 'lucide-react';

export const Billing = () => {
  const { tenant, refreshTenant } = useAuth();

  const handleCheckout = async (planName) => {
    try {
      // Check if mock mode or normal Stripe is configured
      const isMock = true; // For sandboxing presentation, we always allow mock-upgrades as a quick link option

      const res = await api.post('/billing/checkout', { plan: planName });
      
      if (res.data.success) {
        const { checkoutUrl, sessionId } = res.data.data;
        if (sessionId.startsWith('mock_session')) {
          // It is a mock session. Propose mock confirm directly or redirect
          handleMockConfirm(planName);
        } else {
          // Redirect to real Stripe Checkout page
          window.location.href = checkoutUrl;
        }
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Checkout failed.');
    }
  };

  const handleMockConfirm = async (planName) => {
    try {
      const res = await api.post('/billing/mock-confirm', { plan: planName });
      if (res.data.success) {
        alert(`Plan upgraded successfully in Sandbox mode to '${planName.toUpperCase()}'!`);
        refreshTenant();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Mock activation failed.');
    }
  };

  const openPortal = async () => {
    try {
      const res = await api.post('/billing/portal');
      if (res.data.success) {
        window.location.href = res.data.data.url;
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Billing portal error.');
    }
  };

  const plans = [
    {
      name: 'Basic',
      price: '$99',
      icon: Zap,
      features: [
        'Up to 10 active vendors',
        'AI Contract summaries',
        'Basic compliance scanner',
        'Standard email support',
      ],
      color: 'border-slate-800 bg-slate-900/10',
      badgeColor: 'bg-slate-800 text-slate-350',
    },
    {
      name: 'Professional',
      price: '$249',
      icon: Flame,
      features: [
        'Up to 50 active vendors',
        'Advanced vector RAG contract chat',
        'Google Authenticator MFA',
        'Real-time WebSocket alerts',
        'Audit logs history',
      ],
      color: 'border-primary/50 bg-primary/5 shadow-lg shadow-primary/5',
      badgeColor: 'bg-primary/20 text-primary border border-primary/30',
      popular: true,
    },
    {
      name: 'Enterprise',
      price: '$599',
      icon: Sparkles,
      features: [
        'Unlimited active vendors',
        'OCR bulk document indexing',
        'Stripe billing profiles',
        'Custom workflow approvals configuration',
        'Dedicated success team',
      ],
      color: 'border-slate-800 bg-slate-900/10',
      badgeColor: 'bg-emerald-950/20 text-emerald-400 border border-emerald-900/40',
    },
  ];

  return (
    <Layout title="Billing & Pricing Plans">
      {/* Current plan card */}
      <div className="glass-panel p-6 rounded-2xl mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex gap-4 items-center">
          <div className="h-12 w-12 bg-primary/20 rounded-2xl flex items-center justify-center border border-primary/30 text-primary shrink-0">
            <CreditCard className="h-6 w-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">Current Subscription Workspace</h4>
            <div className="flex flex-wrap gap-2.5 items-center mt-1.5 text-xs text-slate-400 font-medium">
              <span>Active Plan: <strong className="text-white capitalize">{tenant?.subscription?.plan || 'Free'}</strong></span>
              <span>•</span>
              <span>Status: <strong className="text-emerald-400 capitalize">{tenant?.subscription?.status || 'Active'}</strong></span>
              {tenant?.subscription?.expiresAt && (
                <>
                  <span>•</span>
                  <span>Renews: <strong className="text-slate-350">{new Date(tenant.subscription.expiresAt).toLocaleDateString()}</strong></span>
                </>
              )}
            </div>
          </div>
        </div>

        {tenant?.subscription?.stripeCustomerId && (
          <button
            onClick={openPortal}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-850 text-xs font-semibold text-slate-200 border border-slate-800 rounded-xl transition"
          >
            Manage Billing Portal
          </button>
        )}
      </div>

      {/* Pricing packages grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((p) => {
          const Icon = p.icon;
          const isActivePlan = tenant?.subscription?.plan === p.name.toLowerCase();
          
          return (
            <div
              key={p.name}
              className={`border p-6 rounded-3xl flex flex-col justify-between min-h-[420px] transition relative ${p.color}`}
            >
              {p.popular && (
                <span className="absolute -top-3.5 left-6 px-3 py-1 bg-primary text-white text-[10px] font-extrabold rounded-full uppercase tracking-wider shadow">
                  Most Popular
                </span>
              )}

              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="font-bold text-base text-white">{p.name}</h5>
                    <span className="text-xs text-slate-500 font-medium block mt-1">Vendor compliance engine</span>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-extrabold uppercase tracking-wide ${p.badgeColor}`}>
                    {p.name === 'Basic' ? 'Starter' : p.name === 'Professional' ? 'Standard' : 'Enterprise'}
                  </span>
                </div>

                <div className="mt-6">
                  <span className="text-4xl font-extrabold text-white tracking-tight">{p.price}</span>
                  <span className="text-slate-400 text-xs font-semibold"> / month</span>
                </div>

                <ul className="mt-8 space-y-3.5">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex gap-2.5 items-center text-xs text-slate-400 font-medium">
                      <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-8">
                {isActivePlan ? (
                  <div className="w-full py-3 bg-emerald-950/20 text-emerald-400 border border-emerald-900/40 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-2">
                    <ShieldCheck className="h-4.5 w-4.5" />
                    <span>Your Active Subscription</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleCheckout(p.name)}
                      className={`w-full py-3 text-xs font-bold rounded-xl transition ${
                        p.popular 
                          ? 'bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/20' 
                          : 'bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800'
                      }`}
                    >
                      Subscribe via Stripe
                    </button>
                    <button
                      onClick={() => handleMockConfirm(p.name)}
                      className="w-full py-1.5 text-[9px] font-bold text-slate-500 hover:text-slate-400 text-center transition uppercase tracking-wider"
                    >
                      Instant Sandbox Unlock
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Layout>
  );
};
export default Billing;
