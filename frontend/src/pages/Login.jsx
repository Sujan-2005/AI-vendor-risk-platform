import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ShieldCheck, Mail, Lock, ShieldAlert, ArrowRight } from 'lucide-react';

export const Login = () => {
  const { login, verifyMfa } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaToken, setMfaToken] = useState('');
  const [tempUserId, setTempUserId] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (mfaRequired) {
      const result = await verifyMfa(tempUserId, mfaToken);
      setLoading(false);
      if (result.success) {
        navigate('/');
      } else {
        setError(result.message);
      }
    } else {
      const result = await login(email, password);
      setLoading(false);
      if (result.success) {
        if (result.mfaRequired) {
          setMfaRequired(true);
          setTempUserId(result.tempUserId);
        } else {
          navigate('/');
        }
      } else {
        setError(result.message);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0F19] px-4 relative overflow-hidden">
      {/* Background radial effects */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl -z-10" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-success/5 rounded-full blur-3xl -z-10" />

      <div className="w-full max-w-md">
        {/* Brand logo header */}
        <div className="flex flex-col items-center mb-8">
          <div className="h-12 w-12 bg-primary/20 rounded-2xl flex items-center justify-center border border-primary/40 glow-effect mb-4">
            <ShieldCheck className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-wide uppercase">VentiGuard</h2>
          <p className="text-xs text-slate-400 mt-1 font-medium">Enterprise Vendor Risk & Compliance</p>
        </div>

        {/* Login Form Card */}
        <div className="glass-panel p-8 rounded-3xl border border-slate-800 shadow-2xl relative">
          <h3 className="text-xl font-bold text-white mb-6">
            {mfaRequired ? 'MFA Authentication' : 'Access Dashboard'}
          </h3>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-danger/10 border border-danger/30 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-danger shrink-0 mt-0.5" />
              <p className="text-xs text-rose-300 font-medium">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {!mfaRequired ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Password</label>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">MFA OTP Code</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={mfaToken}
                    onChange={(e) => setMfaToken(e.target.value)}
                    placeholder="Enter 6-digit authenticator code"
                    className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-900/50 border border-slate-800 text-sm text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-center tracking-widest font-bold transition"
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-2 text-center leading-normal">
                  Open your Google Authenticator app and input the generated code to authorize your login.
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 mt-8"
            >
              {loading ? (
                <span>Authenticating Session...</span>
              ) : (
                <>
                  <span>{mfaRequired ? 'Verify & Access' : 'Sign In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {!mfaRequired && (
          <p className="text-center text-xs text-slate-400 mt-6">
            New to VentiGuard?{' '}
            <Link to="/register" className="text-primary hover:underline font-semibold">
              Create a free sandbox tenant account
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};
