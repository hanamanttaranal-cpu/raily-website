import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  sanitizeCategory,
  sanitizeTrainNumber,
} from '../lib/firebase';
import { QueryCategory, RailwayQueryRecord, SavedTripRecord, TrainService } from '../types/railway';

interface FirebaseContextValue {
  authReady: boolean;
  user: User | null;
  authError: string | null;
  queries: RailwayQueryRecord[];
  savedTrips: SavedTripRecord[];
  loadingData: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  saveRailwayQuery: (input: {
    category: QueryCategory;
    queryText: string;
    answer: string;
    recommendedStep: string;
    referenceCode: string;
    latencyMs: number;
  }) => Promise<void>;
  deleteRailwayQuery: (id: string) => Promise<void>;
  saveTrainTrip: (train: TrainService, travelDate: string, notes?: string) => Promise<string | null>;
  updateSavedTripNotes: (id: string, travelDate: string, notes: string) => Promise<void>;
  deleteSavedTrip: (id: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [queries, setQueries] = useState<RailwayQueryRecord[]>([]);
  const [savedTrips, setSavedTrips] = useState<SavedTripRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        const userRef = doc(db, 'users', nextUser.uid);
        try {
          const existing = await getDoc(userRef);
          const displayName =
            (nextUser.displayName || 'Passenger').trim().slice(0, 80) || 'Passenger';
          const photoURL = nextUser.photoURL ? nextUser.photoURL.slice(0, 512) : undefined;

          if (!existing.exists()) {
            const payload: Record<string, unknown> = {
              uid: nextUser.uid,
              displayName,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (photoURL) payload.photoURL = photoURL;
            await setDoc(userRef, payload);
          } else {
            const updatePayload: Record<string, unknown> = {
              displayName,
              updatedAt: serverTimestamp(),
            };
            if (photoURL) updatePayload.photoURL = photoURL;
            await updateDoc(userRef, updatePayload);
          }
        } catch (err) {
          console.error('Failed to sync user profile:', err);
        }
      } else {
        setQueries([]);
        setSavedTrips([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    const toMillis = (ts: unknown) =>
      ts && typeof ts === 'object' && 'toMillis' in ts
        ? (ts as { toMillis: () => number }).toMillis()
        : 0;

    const queriesPath = 'railwayQueries';
    const qQuery = query(
      collection(db, queriesPath),
      where('ownerId', '==', uid),
      limit(50),
    );

    const unsubQueries = onSnapshot(
      qQuery,
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({
            ...(d.data() as Omit<RailwayQueryRecord, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setQueries(items);
        setLoadingData(false);
      },
      (error) => {
        setLoadingData(false);
        handleFirestoreError(error, OperationType.LIST, queriesPath);
      },
    );

    const tripsPath = 'savedTrips';
    const tripsQuery = query(
      collection(db, tripsPath),
      where('ownerId', '==', uid),
      limit(50),
    );

    const unsubTrips = onSnapshot(
      tripsQuery,
      (snapshot) => {
        const items = snapshot.docs
          .map((d) => ({
            ...(d.data() as Omit<SavedTripRecord, 'id'>),
            id: d.id,
          }))
          .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
        setSavedTrips(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, tripsPath);
      },
    );

    return () => {
      unsubQueries();
      unsubTrips();
    };
  }, [authReady, uid]);

  async function signInWithGoogle() {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
    }
  }

  async function signOutUser() {
    setAuthError(null);
    await signOut(auth);
  }

  async function saveRailwayQuery(input: {
    category: QueryCategory;
    queryText: string;
    answer: string;
    recommendedStep: string;
    referenceCode: string;
    latencyMs: number;
  }) {
    if (!user) return;
    const path = 'railwayQueries';
    try {
      await addDoc(collection(db, path), {
        ownerId: user.uid,
        category: sanitizeCategory(input.category),
        queryText: input.queryText.trim().slice(0, 1500) || 'Passenger query',
        answer: input.answer.trim().slice(0, 6000) || 'Response received.',
        recommendedStep:
          input.recommendedStep.trim().slice(0, 400) || 'Verify details at station inquiry desk.',
        referenceCode: input.referenceCode.trim().slice(0, 40),
        latencyMs: Math.max(0, Math.min(300000, Math.trunc(input.latencyMs))),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function deleteRailwayQuery(id: string) {
    if (!user) return;
    const path = `railwayQueries/${id}`;
    try {
      await deleteDoc(doc(db, 'railwayQueries', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function saveTrainTrip(
    train: TrainService,
    travelDate: string,
    notes = '',
  ): Promise<string | null> {
    if (!user) return null;
    const path = 'savedTrips';
    try {
      const ref = await addDoc(collection(db, path), {
        ownerId: user.uid,
        trainNumber: sanitizeTrainNumber(train.trainNumber),
        trainName: train.trainName.trim().slice(0, 80) || 'Express Service',
        origin: train.origin.trim().slice(0, 60) || 'Origin',
        destination: train.destination.trim().slice(0, 60) || 'Destination',
        departureTime: train.departureTime.trim().slice(0, 16) || '00:00',
        travelDate: travelDate.trim().slice(0, 20) || '2026-12-20',
        notes: notes.trim().slice(0, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function updateSavedTripNotes(id: string, travelDate: string, notes: string) {
    if (!user) return;
    const path = `savedTrips/${id}`;
    try {
      await updateDoc(doc(db, 'savedTrips', id), {
        travelDate: travelDate.trim().slice(0, 20) || '2026-12-20',
        notes: notes.trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function deleteSavedTrip(id: string) {
    if (!user) return;
    const path = `savedTrips/${id}`;
    try {
      await deleteDoc(doc(db, 'savedTrips', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  return (
    <FirebaseContext.Provider
      value={{
        authReady,
        user,
        authError,
        queries,
        savedTrips,
        loadingData,
        signInWithGoogle,
        signOutUser,
        saveRailwayQuery,
        deleteRailwayQuery,
        saveTrainTrip,
        updateSavedTripNotes,
        deleteSavedTrip,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
