import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, LogOut, Send } from 'lucide-react';
import { AiHelpDesk } from './components/AiHelpDesk';
import { MyJourneysView } from './components/MyJourneysView';
import { PortalMedia } from './components/PortalMedia';
import { TimetableView } from './components/TimetableView';
import { useFirebase } from './context/FirebaseContext';
import { CATEGORY_LABELS, QueryCategory, TrainService } from './types/railway';

type PortalTab = 'home' | 'timetable' | 'desk' | 'journeys';

const HERO_STATION_IMG = '/src/assets/images/hero_railway_station_1797338016929.jpg';
const CORRIDOR_TRAIN_IMG = '/src/assets/images/corridor_high_speed_1797338015961.jpg';

export default function App() {
  const { authReady, user, authError, signInWithGoogle, signOutUser, saveRailwayQuery } =
    useFirebase();

  const [activeTab, setActiveTab] = useState<PortalTab>('home');
  const [trains, setTrains] = useState<TrainService[]>([]);
  const [loadingTrains, setLoadingTrains] = useState(true);

  // Home Hero quick customer query bar state
  const [heroQuery, setHeroQuery] = useState('');
  const [heroLoading, setHeroLoading] = useState(false);
  const [heroError, setHeroError] = useState<string | null>(null);
  const [heroReply, setHeroReply] = useState<{
    category: QueryCategory;
    queryText: string;
    answer: string;
    recommendedStep: string;
    referenceCode: string;
    latencyMs: number;
  } | null>(null);

  // Pre-fill state when jumping from Timetable -> AI Help Desk
  const [deskSeedQuery, setDeskSeedQuery] = useState('');
  const [deskSeedRef, setDeskSeedRef] = useState('');
  const [deskAutoKey, setDeskAutoKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/railway/schedules')
      .then((res) => res.json())
      .then((data) => {
        if (active && Array.isArray(data.trains)) {
          setTrains(data.trains);
        }
      })
      .catch(() => {
        // Leave empty state if unreachable
      })
      .finally(() => {
        if (active) setLoadingTrains(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleHeroQuerySubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    if (!trimmed || heroLoading) return;

    setHeroLoading(true);
    setHeroError(null);

    try {
      const res = await fetch('/api/railway/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryText: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to process query.');
      }

      const category = (data.category || 'general') as QueryCategory;
      const refCode = String(data.referenceCode || '').slice(0, 40);

      if (user) {
        await saveRailwayQuery({
          category,
          queryText: trimmed,
          answer: data.answer,
          recommendedStep: data.recommendedStep,
          referenceCode: refCode,
          latencyMs: data.latencyMs,
        });
      }

      setHeroReply({
        category,
        queryText: trimmed,
        answer: data.answer,
        recommendedStep: data.recommendedStep,
        referenceCode: refCode,
        latencyMs: data.latencyMs,
      });
      setHeroQuery('');
    } catch (err) {
      setHeroError(err instanceof Error ? err.message : 'Unable to reach AI Passenger Desk.');
    } finally {
      setHeroLoading(false);
    }
  }

  function handleAskAboutTrain(train: TrainService) {
    setDeskSeedRef(train.trainNumber);
    setDeskSeedQuery(
      `Provide departure platform, stops/duration, ticket classes, and baggage guidance for ${train.trainNumber} ${train.trainName} (${train.origin} to ${train.destination}).`,
    );
    setDeskAutoKey((k) => k + 1);
    setActiveTab('desk');
  }

  const navItems: { id: PortalTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'timetable', label: 'Timetable' },
    { id: 'desk', label: 'AI Help Desk' },
    { id: 'journeys', label: 'My Journeys' },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('home');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          National Rail Portal
        </a>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'text-blue-900 border-blue-900'
                    : 'text-slate-600 border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          {!authReady ? (
            <span className="text-xs text-slate-400 whitespace-nowrap">Loading...</span>
          ) : user ? (
            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="max-w-[140px] truncate">{user.displayName || user.email}</span>
              <LogOut className="w-3.5 h-3.5 text-slate-500" />
            </button>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </header>

      {/* Mobile Navigation */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                active ? 'bg-blue-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 lg:px-10 py-8 space-y-10">
        {authError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {authError}
          </div>
        )}

        {activeTab === 'home' && (
          <>
            {/* Hero Split: Balanced 2-Column with Immediate AI Customer Query Box */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-7 lg:p-8 space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-blue-900">
                    Ministry of Public Transit · Citizen Rail Services
                  </div>
                  <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                    Public Railway Services & AI Passenger Desk
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                    Verify official trunk timetables, review ticket refund and baggage policies, and get instant AI answers to any passenger question.
                  </p>
                </div>

                {/* Immediate Customer Query Form */}
                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <form onSubmit={handleHeroQuerySubmit} className="space-y-3">
                    <label htmlFor="hero-query" className="block text-xs font-semibold text-slate-700">
                      Ask the AI Passenger Desk
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="hero-query"
                        type="text"
                        maxLength={1500}
                        value={heroQuery}
                        onChange={(e) => setHeroQuery(e.target.value)}
                        placeholder="Ask about train 12951, ticket refund rules, luggage limit..."
                        className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
                      />
                      <button
                        type="submit"
                        disabled={heroLoading || !heroQuery.trim()}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-950 disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
                      >
                        <Send className="w-4 h-4" />
                        {heroLoading ? 'Answering...' : 'Ask AI'}
                      </button>
                    </div>
                  </form>

                  {heroError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                      {heroError}
                    </div>
                  )}

                  {heroReply && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-medium text-blue-900">
                          {CATEGORY_LABELS[heroReply.category]}
                        </span>
                        <span className="font-mono tabular-nums">{heroReply.latencyMs} ms</span>
                      </div>
                      <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {heroReply.answer}
                      </p>
                      <div className="flex items-start gap-2 pt-2 border-t border-slate-200/80 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                        <span>{heroReply.recommendedStep}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveTab('desk')}
                      className="inline-flex items-center gap-1 font-medium text-blue-900 hover:text-blue-950"
                    >
                      Open full AI Help Desk
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('timetable')}
                      className="font-medium text-slate-600 hover:text-slate-900"
                    >
                      Browse full timetable
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 relative min-h-[300px]">
                <PortalMedia
                  src={HERO_STATION_IMG}
                  alt="Modern national railway station terminal at morning departure"
                  fallbackTitle="Central Railway Terminal"
                  className="w-full h-full lg:h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6">
                  <div className="text-xs font-medium text-slate-200">
                    Central Terminal Concourse
                  </div>
                  <div className="text-sm font-medium text-white mt-0.5">
                    Intercity express departures and passenger assistance counters open 24 hours
                  </div>
                </div>
              </div>
            </section>

            {/* Operational Utility Strip (Full-Width 4-Column Row Below Hero Split) */}
            <section className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
              <div className="p-5">
                <div className="text-xs text-slate-500">Active Trunk Corridors</div>
                <div className="mt-1 text-lg font-semibold font-mono text-slate-900 tabular-nums">
                  {trains.length || 6} Express Lines
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-slate-500">Inquiry Helpline</div>
                <div className="mt-1 text-lg font-semibold font-mono text-slate-900 tabular-nums">
                  139 · 24/7 Desk
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-slate-500">Chart Preparation</div>
                <div className="mt-1 text-lg font-semibold font-mono text-slate-900 tabular-nums">
                  4h Pre-Departure
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-slate-500">Accessibility Support</div>
                <div className="mt-1 text-lg font-semibold font-mono text-slate-900 tabular-nums">
                  2h Advance Request
                </div>
              </div>
            </section>

            {/* Featured Departures + Corridor Notice */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">
                    01. Express Departures Board
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('timetable')}
                    className="text-xs font-medium text-blue-900 hover:underline whitespace-nowrap shrink-0"
                  >
                    View all services
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {(loadingTrains ? [] : trains.slice(0, 4)).map((train) => (
                    <div
                      key={train.trainNumber}
                      className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-blue-900 tabular-nums">
                            {train.trainNumber}
                          </span>
                          <span className="text-sm font-medium text-slate-900 truncate">
                            {train.trainName}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
                          {train.origin} to {train.destination} · Dep {train.departureTime} · {train.platform}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`text-xs font-medium ${
                            train.status === 'On Time'
                              ? 'text-emerald-700'
                              : train.status === 'Boarding'
                                ? 'text-blue-800'
                                : 'text-amber-700'
                          }`}
                        >
                          {train.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAskAboutTrain(train)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
                        >
                          Ask AI
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <PortalMedia
                    src={CORRIDOR_TRAIN_IMG}
                    alt="High-speed passenger train crossing an elevated viaduct"
                    fallbackTitle="National Rail Viaduct Corridor"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 space-y-3">
                  <h2 className="text-base font-semibold text-slate-900">
                    02. Passenger Charter & Refund Rules
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Waitlisted e-tickets are automatically refunded within 3–5 business days if unconfirmed at chart preparation. Confirmed cancellations 12–48 hours prior incur standard tier deductions.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDeskSeedRef('');
                      setDeskSeedQuery(
                        'Explain the exact ticket cancellation refund slabs and TDR filing rule if a train is delayed over 3 hours.',
                      );
                      setDeskAutoKey((k) => k + 1);
                      setActiveTab('desk');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-900 hover:text-blue-950"
                  >
                    Ask AI about refund & TDR rules
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'timetable' && (
          <TimetableView
            trains={trains}
            loading={loadingTrains}
            onAskAboutTrain={handleAskAboutTrain}
          />
        )}

        {activeTab === 'desk' && (
          <AiHelpDesk
            initialQuery={deskSeedQuery}
            initialReference={deskSeedRef}
            autoRunKey={deskAutoKey}
          />
        )}

        {activeTab === 'journeys' && <MyJourneysView />}
      </main>

      <footer className="bg-white border-t border-slate-200 px-6 lg:px-10 py-6 mt-12">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>National Rail Portal · Public Passenger Information & AI Inquiry Service</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('timetable')}
              className="hover:text-slate-900 transition-colors"
            >
              Timetable
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('desk')}
              className="hover:text-slate-900 transition-colors"
            >
              AI Help Desk
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('journeys')}
              className="hover:text-slate-900 transition-colors"
            >
              My Journeys
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
