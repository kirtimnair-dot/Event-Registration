import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Loader2, AlertCircle } from 'lucide-react';
import { Layout } from '../components/Layout';
import { siteConfig } from '../config/site';
import { supabase } from '../lib/supabase';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Admin Login · ${siteConfig.titleSuffix}`;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate('/admin', { replace: true });
      }
    });
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    navigate('/admin', { replace: true });
  };

  return (
    <Layout maxWidthClass="max-w-md">
      <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] shadow-md overflow-hidden mt-6">
        <div className="h-2 bg-gradient-to-r from-[#00629B] via-[#00B5E2] to-[#38BDF8]" />
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#00629B]/25 border border-[#38BDF8]/30 text-[#38BDF8]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#F1F5F9]">Organizer Console</h1>
              <p className="text-xs text-[#94A3B8]">Sign in with your Supabase admin account</p>
            </div>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 flex items-start gap-2 text-xs sm:text-sm text-red-200"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-[#F1F5F9] mb-1"
              >
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] placeholder:text-[#94A3B8]/60 px-3.5 py-2.5 min-h-[44px] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#F1F5F9] mb-1"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#1E3A5F] bg-[#0A192F] text-[#F1F5F9] placeholder:text-[#94A3B8]/60 px-3.5 py-2.5 min-h-[44px] text-sm focus:outline-none focus:ring-2 focus:ring-[#00B5E2]/40 focus:border-[#00B5E2]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#00629B] hover:bg-[#0077BD] disabled:bg-[#1E3A5F] text-white font-semibold px-4 py-2.5 min-h-[44px] text-sm transition-colors focus-brand cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  );
}
