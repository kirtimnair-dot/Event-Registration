import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Users, ArrowRight, AlertTriangle, Loader2 } from 'lucide-react';
import { Layout } from '../components/Layout';
import { StatusBadge } from '../components/StatusBadge';
import { siteConfig } from '../config/site';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { formatDateTime, getEventStatus } from '../lib/validation';
import type { PublicEvent } from '../types';

export function HomePage() {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `Open Registrations · ${siteConfig.titleSuffix}`;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    async function fetchEvents() {
      setLoading(true);
      setError(null);
      const { data, error: fetchError } = await supabase
        .from('public_events')
        .select('*')
        .order('event_date', { ascending: true });

      if (!active) return;

      if (fetchError) {
        setError(fetchError.message);
      } else {
        setEvents((data as PublicEvent[]) || []);
      }
      setLoading(false);
    }

    fetchEvents();
    return () => {
      active = false;
    };
  }, []);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F1F5F9]">
            Open Registrations
          </h1>
          <p className="text-sm sm:text-base text-[#94A3B8]">{siteConfig.tagline}</p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 flex items-start gap-3 text-amber-200">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <p className="font-semibold">Supabase environment variables not configured</p>
              <p className="text-amber-200/80">
                Copy <code className="bg-[#0A192F] border border-[#1E3A5F] px-1.5 py-0.5 rounded text-[#38BDF8]">.env.example</code> to{' '}
                <code className="bg-[#0A192F] border border-[#1E3A5F] px-1.5 py-0.5 rounded text-[#38BDF8]">.env</code> and set{' '}
                <code className="bg-[#0A192F] border border-[#1E3A5F] px-1.5 py-0.5 rounded text-[#38BDF8]">VITE_SUPABASE_URL</code> and{' '}
                <code className="bg-[#0A192F] border border-[#1E3A5F] px-1.5 py-0.5 rounded text-[#38BDF8]">VITE_SUPABASE_ANON_KEY</code>.
              </p>
            </div>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-[#94A3B8] gap-2">
            <Loader2 className="h-5 w-5 animate-spin text-[#38BDF8]" />
            Loading events...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-5 text-sm text-red-200">
            Failed to load events: {error}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#1E3A5F] bg-[#0F2238] p-10 text-center text-sm text-[#94A3B8]">
            No events are currently listed. Check back soon!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {events.map((event) => {
              const status = getEventStatus(event);
              const isOpen = status === 'Open';

              return (
                <article
                  key={event.id}
                  className="flex flex-col justify-between rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-5 sm:p-6 shadow-sm hover:border-[#38BDF8]/50 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-lg sm:text-xl font-bold text-[#F1F5F9] leading-snug">
                        {event.title}
                      </h2>
                      <StatusBadge status={status} />
                    </div>

                    {event.description ? (
                      <p className="text-sm text-[#94A3B8] line-clamp-3 leading-relaxed">
                        {event.description}
                      </p>
                    ) : null}

                    <div className="space-y-1.5 pt-2 text-xs sm:text-sm text-[#94A3B8]">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#38BDF8] shrink-0" />
                        <span>
                          <strong className="font-medium text-[#F1F5F9]">Event:</strong>{' '}
                          {formatDateTime(event.event_date)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#38BDF8] shrink-0" />
                        <span>
                          <strong className="font-medium text-[#F1F5F9]">Deadline:</strong>{' '}
                          {formatDateTime(event.registration_deadline)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-[#38BDF8] shrink-0" />
                        <span>
                          <strong className="font-medium text-[#F1F5F9]">Seats remaining:</strong>{' '}
                          <span className="text-[#38BDF8] font-semibold">{event.seats_remaining}</span> of {event.max_seats}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 mt-5 border-t border-[#1E3A5F]">
                    <Link
                      to={`/events/${event.slug}`}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 min-h-[44px] text-sm font-semibold transition-colors focus-brand ${
                        isOpen
                          ? 'bg-[#00629B] text-white hover:bg-[#0077BD]'
                          : 'bg-[#0A192F] border border-[#1E3A5F] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {isOpen ? 'Register' : 'View Event'}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
