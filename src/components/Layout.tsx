import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';
import { supabase } from '../lib/supabase';

interface LayoutProps {
  children: ReactNode;
  maxWidthClass?: string;
}

export function Layout({ children, maxWidthClass = 'max-w-5xl' }: LayoutProps) {
  const [isSignedIn, setIsSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setIsSignedIn(Boolean(data.session));
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setIsSignedIn(Boolean(session));
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const adminHref = isSignedIn ? '/admin' : '/admin/login';

  return (
    <div className="min-h-screen flex flex-col bg-[#07111F] text-[#F1F5F9]">
      <header className="sticky top-0 z-30 border-b border-[#16324F] bg-[#0A192F]/95 backdrop-blur-sm text-[#F1F5F9]">
        <div
          className={`mx-auto flex items-center justify-between px-4 sm:px-6 h-14 ${maxWidthClass}`}
        >
          <Link
            to="/"
            className="flex items-center gap-2.5 focus-brand rounded-md py-1"
          >
            <span className="font-bold tracking-tight text-base sm:text-lg text-[#F1F5F9]">
              {siteConfig.wordmark}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#00629B]/30 border border-[#38BDF8]/40 px-2.5 py-0.5 text-xs font-medium text-[#38BDF8]">
              {siteConfig.badgeText}
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {siteConfig.backLinkUrl ? (
              <a
                href={siteConfig.backLinkUrl}
                className="text-xs sm:text-sm text-[#94A3B8] hover:text-[#38BDF8] transition-colors focus-brand rounded px-1.5 py-1"
              >
                {siteConfig.backLinkLabel}
              </a>
            ) : null}
            <Link
              to={adminHref}
              className="text-xs font-medium text-[#94A3B8] hover:text-[#38BDF8] border border-[#1E3A5F] hover:border-[#38BDF8]/50 bg-[#0F2238]/70 rounded-md px-2.5 py-1 transition-colors focus-brand"
            >
              Admin
            </Link>
          </div>
        </div>
      </header>

      <main className={`flex-1 w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 ${maxWidthClass}`}>
        {children}
      </main>

      <footer className="border-t border-[#16324F] bg-[#0A192F] py-5 text-xs sm:text-sm text-[#94A3B8]">
        <div
          className={`mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 ${maxWidthClass}`}
        >
          <span>{siteConfig.footerText}</span>
          <Link
            to={adminHref}
            className="text-xs text-[#94A3B8]/80 hover:text-[#38BDF8] transition-colors focus-brand rounded px-1.5 py-0.5"
          >
            Organizer Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
