export type QueryCategory =
  | 'schedules'
  | 'ticketing'
  | 'pnr_status'
  | 'refunds'
  | 'luggage'
  | 'accessibility'
  | 'general';

export interface TrainService {
  trainNumber: string;
  trainName: string;
  corridor: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  platform: string;
  status: 'On Time' | 'Boarding' | 'Delayed 15m';
  classes: string[];
  baseFareInr: number;
}

export interface RailwayQueryRecord {
  id: string;
  ownerId: string;
  category: QueryCategory;
  queryText: string;
  answer: string;
  recommendedStep: string;
  referenceCode: string;
  latencyMs: number;
  createdAt?: unknown;
}

export interface SavedTripRecord {
  id: string;
  ownerId: string;
  trainNumber: string;
  trainName: string;
  origin: string;
  destination: string;
  departureTime: string;
  travelDate: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const CATEGORY_LABELS: Record<QueryCategory, string> = {
  schedules: 'Schedules & Platforms',
  ticketing: 'Ticketing & Fares',
  pnr_status: 'PNR & Reservation',
  refunds: 'Refunds & Cancellations',
  luggage: 'Baggage & Parcels',
  accessibility: 'Accessibility & Senior Care',
  general: 'General Passenger Inquiry',
};
