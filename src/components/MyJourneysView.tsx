import { useState } from 'react';
import { Pencil, Save, Trash2, X } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { CATEGORY_LABELS, QueryCategory } from '../types/railway';

export function MyJourneysView() {
  const {
    authReady,
    user,
    savedTrips,
    queries,
    loadingData,
    signInWithGoogle,
    updateSavedTripNotes,
    deleteSavedTrip,
    deleteRailwayQuery,
  } = useFirebase();

  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [confirmTripId, setConfirmTripId] = useState<string | null>(null);
  const [confirmQueryId, setConfirmQueryId] = useState<string | null>(null);
  const [deptFilter, setDeptFilter] = useState<QueryCategory | 'all'>('all');

  if (!authReady) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="h-5 w-40 bg-slate-100 rounded animate-pulse" />
        <div className="h-12 bg-slate-100 rounded animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto space-y-4">
        <h1 className="text-lg font-bold text-slate-900">Citizen Journey & Query Ledger</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Sign in with Google to save train routes from the timetable and keep a personal archive of your AI Help Desk responses.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={signInWithGoogle}
            className="px-5 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-sm font-medium transition-colors"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  const filteredQueries =
    deptFilter === 'all' ? queries : queries.filter((q) => q.category === deptFilter);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-base font-semibold text-slate-900">Saved Train Journeys</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Passenger account: {user.displayName || user.email}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {savedTrips.length} saved
          </span>
        </div>

        {loadingData ? (
          <div className="p-6 space-y-3">
            <div className="h-12 bg-slate-100 rounded animate-pulse" />
            <div className="h-12 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : savedTrips.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No saved journeys yet. Open the Timetable tab and click Save Trip on any service.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {savedTrips.map((trip) => {
              const isEditing = editingTripId === trip.id;
              return (
                <div key={trip.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-900 tabular-nums">
                          {trip.trainNumber}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {trip.trainName}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                        {trip.origin} to {trip.destination} · Dep {trip.departureTime} · Date {trip.travelDate}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTripId(trip.id);
                            setEditDate(trip.travelDate);
                            setEditNotes(trip.notes);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit note
                        </button>
                      )}
                      {confirmTripId === trip.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSavedTrip(trip.id);
                            setConfirmTripId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-medium text-white"
                        >
                          Confirm delete
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmTripId(trip.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900"
                      />
                      <input
                        type="text"
                        maxLength={400}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Passenger note (coach, boarding gate, reminder)..."
                        className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900"
                      />
                      <div className="sm:col-span-3 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingTripId(null)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateSavedTripNotes(trip.id, editDate, editNotes);
                            setEditingTripId(null);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-900 text-xs font-medium text-white"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    trip.notes && <p className="text-xs text-slate-600">{trip.notes}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">AI Help Desk Query History</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Archived passenger questions and official responses
            </p>
          </div>
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value as QueryCategory | 'all')}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800"
          >
            <option value="all">All Departments</option>
            {(Object.keys(CATEGORY_LABELS) as QueryCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        {filteredQueries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-600">
            No archived AI queries in this category.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredQueries.map((item) => (
              <article key={item.id} className="p-6 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-blue-900">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                    {item.referenceCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">Ref: {item.referenceCode}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.latencyMs} ms</span>
                  </div>

                  {confirmQueryId === item.id ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteRailwayQuery(item.id);
                        setConfirmQueryId(null);
                      }}
                      className="px-2.5 py-1 rounded bg-red-600 text-xs font-medium text-white"
                    >
                      Confirm delete
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmQueryId(item.id)}
                      className="text-xs text-slate-500 hover:text-red-600"
                    >
                      Delete
                    </button>
                  )}
                </div>

                <h3 className="text-sm font-semibold text-slate-900">{item.queryText}</h3>
                <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {item.answer}
                </p>
                <div className="text-xs text-slate-600 pt-1">
                  <span className="font-semibold text-slate-800">Next step: </span>
                  {item.recommendedStep}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
