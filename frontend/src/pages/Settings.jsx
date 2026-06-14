import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { ShieldCheck, Lock, ToggleLeft, ToggleRight, QrCode, AlertTriangle, Key } from 'lucide-react';

export const Settings = () => {
  const { user, tenant, refreshTenant } = useAuth();

  // Tenant configurations state
  const [mfaEnforced, setMfaEnforced] = useState(tenant?.settings?.mfaRequired || false);

  // User TOTP setup states
  const [userMfaEnabled, setUserMfaEnabled] = useState(user?.mfaEnabled || false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [step, setStep] = useState(1); // 1 = initial, 2 = QR Code displayed
  const [loading, setLoading] = useState(false);

  // Save general organization settings
  const handleSaveTenantSettings = async () => {
    try {
      const res = await api.put('/tenant/settings', { mfaRequired: mfaEnforced });
      if (res.data.success) {
        alert('Workspace settings updated successfully.');
        refreshTenant();
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update workspace settings.');
    }
  };

  // Initiate TOTP setup
  const handleInitiateMFA = async () => {
    setLoading(true);
    try {
      const res = await api.post('/auth/mfa/setup');
      if (res.data.success) {
        const { qrCodeUrl: qr, secret } = res.data.data;
        setQrCodeUrl(qr);
        setSecretKey(secret);
        setStep(2);
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to initiate MFA setup.');
    } finally {
      setLoading(false);
    }
  };

  // Confirm and save TOTP secret
  const handleVerifyMFA = async (e) => {
    e.preventDefault();
    if (!tokenInput) return;

    setLoading(true);
    try {
      const res = await api.post('/auth/mfa/enable', { token: tokenInput });
      if (res.data.success) {
        alert('Google Authenticator MFA activated successfully for your account!');
        setUserMfaEnabled(true);
        setStep(1);
        setTokenInput('');
        
        // Sync local storage user state
        const saved = JSON.parse(localStorage.getItem('user'));
        if (saved) {
          saved.mfaEnabled = true;
          localStorage.setItem('user', JSON.stringify(saved));
        }
        window.location.reload(); // Hard reload to update auth context variables
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Validation failed. Check code.');
    } finally {
      setLoading(false);
    }
  };

  // Disable user TOTP
  const handleDisableMFA = async () => {
    if (!window.confirm('Are you sure you want to disable MFA? This reduces your account security.')) return;
    setLoading(true);
    try {
      const res = await api.post('/auth/mfa/disable');
      if (res.data.success) {
        alert('MFA disabled successfully.');
        setUserMfaEnabled(false);
        const saved = JSON.parse(localStorage.getItem('user'));
        if (saved) {
          saved.mfaEnabled = false;
          localStorage.setItem('user', JSON.stringify(saved));
        }
        window.location.reload();
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to disable MFA.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout title="System Settings">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* User Multi-factor Security Configuration */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between min-h-[360px]">
          <div>
            <div className="flex items-center gap-2 mb-6">
              <Key className="h-5 w-5 text-primary" />
              <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Multi-Factor Authentication (MFA)</h4>
            </div>

            {userMfaEnabled ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-950/20 border border-emerald-900/30 rounded-xl flex items-start gap-3.5">
                  <ShieldCheck className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold text-xs text-white">Security Active</h5>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      Your login credentials are protected with Google Authenticator (TOTP) codes.
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleDisableMFA}
                  disabled={loading}
                  className="py-2.5 px-4 bg-rose-950/20 border border-rose-900/40 text-rose-400 hover:bg-rose-900/40 hover:text-white rounded-xl text-xs font-semibold transition"
                >
                  Disable Authenticator Protection
                </button>
              </div>
            ) : step === 1 ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Add an extra layer of protection to your vendor risk control center. Set up a TOTP application (Google Authenticator, Authy, etc.).
                </p>
                <button
                  onClick={handleInitiateMFA}
                  disabled={loading}
                  className="py-3 px-5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold shadow-lg shadow-primary/20 transition flex items-center gap-2"
                >
                  <QrCode className="h-4 w-4" />
                  <span>Configure Google Authenticator</span>
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  {qrCodeUrl && (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 shrink-0">
                      <img src={qrCodeUrl} alt="MFA QR Code" className="h-32 w-32" />
                    </div>
                  )}
                  <div className="space-y-2 text-xs text-slate-400">
                    <p className="font-semibold text-white">Scan this QR Code:</p>
                    <p className="leading-relaxed">
                      1. Open Authenticator app on your phone.
                      <br />
                      2. Choose "Scan QR Code".
                      <br />
                      3. If scan is unavailable, enter this manual code:
                    </p>
                    <code className="px-2.5 py-1.5 bg-slate-950 rounded font-mono text-[10px] text-primary select-all block max-w-fit mt-1">
                      {secretKey}
                    </code>
                  </div>
                </div>

                <form onSubmit={handleVerifyMFA} className="space-y-3 pt-4 border-t border-slate-800/40">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Verify OTP token</label>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="e.g. 123456"
                      className="w-48 px-4 py-2 bg-slate-900 border border-slate-800 text-xs font-bold tracking-widest text-center text-white focus:outline-none focus:border-primary rounded-lg"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="py-2 px-3 border border-slate-850 bg-slate-900 hover:bg-slate-850 text-slate-400 text-xs rounded-lg transition"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="py-2 px-4 bg-success hover:bg-success-hover text-white text-xs font-semibold rounded-lg shadow-lg shadow-success/20 transition"
                    >
                      Verify & Enable
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Tenant Organization Workspace Configurations (Admin only) */}
        {user && user.role === 'Admin' && (
          <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between min-h-[360px]">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <Lock className="h-5 w-5 text-primary" />
                <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Workspace Organization Policies</h4>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-slate-900/30 rounded-xl border border-slate-850">
                  <div className="max-w-[80%]">
                    <h5 className="font-bold text-xs text-white">Enforce Workspace MFA</h5>
                    <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      Force all team members to set up multi-factor verification before accessing files and assessment results.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMfaEnforced(!mfaEnforced)}
                    className="text-slate-400 focus:outline-none shrink-0"
                  >
                    {mfaEnforced ? (
                      <ToggleRight className="h-8 w-8 text-primary" />
                    ) : (
                      <ToggleLeft className="h-8 w-8 text-slate-600" />
                    )}
                  </button>
                </div>

                <div className="p-4 bg-amber-950/20 border border-amber-900/20 rounded-xl flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-amber-350 leading-relaxed">
                    Changing settings may block users who have not configured TOTP from accessing directories. Ensure they are notified.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-800/40 flex justify-end">
              <button
                onClick={handleSaveTenantSettings}
                className="py-2.5 px-5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-primary/20"
              >
                Save Policies
              </button>
            </div>
          </div>
        )}

      </div>
    </Layout>
  );
};
export default Settings;
