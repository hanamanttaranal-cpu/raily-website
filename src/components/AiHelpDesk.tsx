import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Send } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { CATEGORY_LABELS, QueryCategory } from '../types/railway';

interface AiHelpDeskProps {
  initialQuery?: string;
  initialReference?: string;
  autoRunKey?: number;
}

interface DeskExchange {
  id: string;
  queryText: string;
  category: QueryCategory;
  answer: string;
  recommendedStep: string;
  referenceCode: string;
  latencyMs: number;
  savedToAccount: boolean;
}

const SAMPLE_CITIZEN_QUERIES = [
  'What is the refund deduction if I cancel a confirmed e-ticket 18 hours before departure?',
  'Check platform, departure time, and baggage limit for 12951 Rajdhani Express.',
  'How can senior citizens or wheelchair passengers request station assistance?',
  'What happens to a waitlisted e-ticket if it does not confirm before chart preparation?',
];

export function AiHelpDesk({
  initialQuery = '',
  initialReference = '',
  autoRunKey = 0,
}: AiHelpDeskProps) {
  const { user, queries, saveRailwayQuery, signInWithGoogle } = useFirebase();
  const [queryText, setQueryText] = useState(initialQuery);
  const [referenceCode, setReferenceCode] = useState(initialReference);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exchanges, setExchanges] = useState<DeskExchange[]>([]);

  useEffect(() => {
    if (initialQuery) {
      setQueryText(initialQuery);
    }
    if (initialReference !== undefined) {
      setReferenceCode(initialReference);
    }
  }, [initialQuery, initialReference, autoRunKey]);

  async function submitPassengerQuery(textToSend: string, refToSend: string) {
    const trimmed = textToSend.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);

    const recentHistory = exchanges.slice(-2).flatMap((ex) => [
      { role: 'Passenger', text: ex.queryText },
      { role: 'Railway Desk', text: ex.answer },
    ]);

    try {
      const res = await fetch('/api/railway/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: trimmed,
          referenceCode: refToSend.trim(),
          history: recentHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to process passenger query.');
      }

      const category = (data.category || 'general') as QueryCategory;
      const finalRef = String(data.referenceCode || refToSend || '').slice(0, 40);

      let savedToAccount = false;
      if (user) {
        await saveRailwayQuery({
          category,
          queryText: trimmed,
          answer: data.answer,
          recommendedStep: data.recommendedStep,
          referenceCode: finalRef,
          latencyMs: data.latencyMs,
        });
        savedToAccount = true;
      }

      setExchanges((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          queryText: trimmed,
          category,
          answer: data.answer,
          recommendedStep: data.recommendedStep,
          referenceCode: finalRef,
          latencyMs: data.latencyMs,
          savedToAccount,
        },
      ]);
      setQueryText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach Railway AI Help Desk.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitPassengerQuery(queryText, referenceCode);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              AI Passenger Inquiry Desk
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Ask any question regarding train schedules, ticketing, PNR guidelines, refunds, baggage, or station accessibility.
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="text-xs font-medium text-blue-800 hover:text-blue-950 underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Sign in with Google to save transcripts
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500">Common Passenger Questions</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SAMPLE_CITIZEN_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                disabled={submitting}
                onClick={() => {
                  setQueryText(sample);
                  submitPassengerQuery(sample, referenceCode);
                }}
                className="text-left rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100/80 px-3.5 py-2.5 text-xs text-slate-700 transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-3 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label htmlFor="ref-code" className="block text-xs font-medium text-slate-700 mb-1.5">
                Train No. / PNR (Optional)
              </label>
              <input
                id="ref-code"
                type="text"
                maxLength={40}
                value={referenceCode}
                onChange={(e) => setReferenceCode(e.target.value)}
                placeholder="e.g. 12951"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="passenger-query" className="block text-xs font-medium text-slate-700 mb-1.5">
                Passenger Query
              </label>
              <textarea
                id="passenger-query"
                rows={3}
                maxLength={1500}
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Type your railway question here..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500">
              Official National Rail Inquiry Helpline: 139
            </span>
            <button
              type="submit"
              disabled={submitting || !queryText.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Consulting AI Desk...' : 'Submit Query'}
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {exchanges.length > 0 && (
          <div className="space-y-5 pt-4 border-t border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Active Session Responses</h2>
            <div className="space-y-4">
              {exchanges.map((ex) => (
                <article
                  key={ex.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-blue-900">
                        {CATEGORY_LABELS[ex.category]}
                      </span>
                      {ex.referenceCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">Ref: {ex.referenceCode}</span>
                        </>
                      )}
                    </div>
                    <span className="font-mono tabular-nums">
                      {ex.latencyMs} ms · {ex.savedToAccount ? 'Saved to My Journeys' : 'Session only'}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-900">{ex.queryText}</div>
                  <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {ex.answer}
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-800 shrink-0 mt-0.5" />
                    <div className="text-xs text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Recommended Action: </span>
                      {ex.recommendedStep}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      <aside className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Covered Passenger Services</h2>
          <ul className="divide-y divide-slate-100 text-xs text-slate-600">
            {(Object.keys(CATEGORY_LABELS) as QueryCategory[]).map((cat) => (
              <li key={cat} className="py-2.5 flex items-center justify-between">
                <span>{CATEGORY_LABELS[cat]}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Recent Saved Queries</h2>
          {!user ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              Sign in with Google to view your saved passenger query history across visits.
            </p>
          ) : queries.length === 0 ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              Submit your first query to archive the official AI guidance here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {queries.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setExchanges((prev) => [
                      ...prev,
                      {
                        id: item.id,
                        queryText: item.queryText,
                        category: item.category,
                        answer: item.answer,
                        recommendedStep: item.recommendedStep,
                        referenceCode: item.referenceCode,
                        latencyMs: item.latencyMs,
                        savedToAccount: true,
                      },
                    ])
                  }
                  className="w-full text-left py-2.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="text-xs font-medium text-slate-900 truncate">
                    {item.queryText}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {CATEGORY_LABELS[item.category]}
                    {item.referenceCode ? ` · ${item.referenceCode}` : ''}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
