import { useMemo, useState } from 'react';
import { Bookmark, Check, Clock, MessageSquareText, Search } from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import { TrainService } from '../types/railway';

interface TimetableViewProps {
  trains: TrainService[];
  loading: boolean;
  onAskAboutTrain: (train: TrainService) => void;
}

type StatusFilter = 'all' | 'On Time' | 'Boarding' | 'Delayed 15m';

export function TimetableView({ trains, loading, onAskAboutTrain }: TimetableViewProps) {
  const { user, savedTrips, saveTrainTrip, signInWithGoogle } = useFirebase();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [savingTrain, setSavingTrain] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const filteredTrains = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trains.filter((t) => {
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesQuery =
        !q ||
        t.trainNumber.toLowerCase().includes(q) ||
        t.trainName.toLowerCase().includes(q) ||
        t.origin.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.corridor.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [trains, search, statusFilter]);

  async function handleSaveTrip(train: TrainService) {
    if (!user) {
      await signInWithGoogle();
      return;
    }
    setSavingTrain(train.trainNumber);
    try {
      const defaultDate = new Date().toISOString().slice(0, 10);
      await saveTrainTrip(train, defaultDate, `Platform ${train.platform} · ${train.corridor}`);
      setSavedNotice(train.trainNumber);
      setTimeout(() => setSavedNotice(null), 2200);
    } finally {
      setSavingTrain(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              National Passenger Timetable
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Search active trunk services, inspect platform assignments, or ask the AI Help Desk about any train.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Train no., station, corridor..."
                className="w-64 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-800"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'On Time', 'Boarding', 'Delayed 15m'] as StatusFilter[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'all' ? 'All Services' : st}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            <div className="h-11 bg-slate-100 rounded animate-pulse" />
            <div className="h-11 bg-slate-100 rounded animate-pulse" />
            <div className="h-11 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : filteredTrains.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800">No matching train services found</p>
            <p className="text-xs text-slate-500">
              Try clearing your search filter or ask the AI Help Desk for route guidance.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Train No.</th>
                  <th className="py-3 px-4">Service & Route</th>
                  <th className="py-3 px-4">Dep / Arr</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Base Fare</th>
                  <th className="py-3 px-4 text-right">Passenger Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTrains.map((train) => {
                  const isAlreadySaved = savedTrips.some(
                    (trip) => trip.trainNumber === train.trainNumber,
                  );
                  const justSaved = savedNotice === train.trainNumber;

                  return (
                    <tr key={train.trainNumber} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-blue-900 tabular-nums whitespace-nowrap">
                        {train.trainNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{train.trainName}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {train.origin} to {train.destination} · {train.classes.join('/')}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        <div>
                          {train.departureTime} — {train.arrivalTime}
                        </div>
                        <div className="text-slate-500 mt-0.5">{train.duration}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                        {train.platform}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            train.status === 'On Time'
                              ? 'text-emerald-700'
                              : train.status === 'Boarding'
                                ? 'text-blue-800'
                                : 'text-amber-700'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {train.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                        INR {train.baseFareInr.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onAskAboutTrain(train)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
                          >
                            <MessageSquareText className="w-3.5 h-3.5 text-blue-800" />
                            Ask AI
                          </button>
                          <button
                            type="button"
                            disabled={savingTrain === train.trainNumber}
                            onClick={() => handleSaveTrip(train)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-xs font-medium text-white transition-colors"
                          >
                            {justSaved || isAlreadySaved ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                {justSaved ? 'Saved' : 'Saved'}
                              </>
                            ) : (
                              <>
                                <Bookmark className="w-3.5 h-3.5" />
                                {savingTrain === train.trainNumber ? 'Saving...' : 'Save Trip'}
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
