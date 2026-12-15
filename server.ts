import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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

const OFFICIAL_TIMETABLE: TrainService[] = [
  {
    trainNumber: '12951',
    trainName: 'Mumbai–New Delhi Rajdhani Express',
    corridor: 'Western Trunk Corridor',
    origin: 'Mumbai Central (MMCT)',
    destination: 'New Delhi (NDLS)',
    departureTime: '17:00',
    arrivalTime: '08:32',
    duration: '15h 32m',
    platform: 'Platform 1',
    status: 'On Time',
    classes: ['1A', '2A', '3A'],
    baseFareInr: 2840,
  },
  {
    trainNumber: '22436',
    trainName: 'Varanasi–New Delhi Vande Bharat Express',
    corridor: 'Northern High-Speed Corridor',
    origin: 'New Delhi (NDLS)',
    destination: 'Varanasi Jn (BSB)',
    departureTime: '06:00',
    arrivalTime: '14:00',
    duration: '8h 00m',
    platform: 'Platform 16',
    status: 'Boarding',
    classes: ['EC', 'CC'],
    baseFareInr: 1750,
  },
  {
    trainNumber: '12002',
    trainName: 'Bhopal Shatabdi Express',
    corridor: 'Central Express Corridor',
    origin: 'New Delhi (NDLS)',
    destination: 'Rani Kamalapati (RKMP)',
    departureTime: '06:00',
    arrivalTime: '14:25',
    duration: '8h 25m',
    platform: 'Platform 4',
    status: 'On Time',
    classes: ['EC', 'CC'],
    baseFareInr: 1580,
  },
  {
    trainNumber: '12627',
    trainName: 'Karnataka Superfast Express',
    corridor: 'Southern Trunk Corridor',
    origin: 'KSR Bengaluru (SBC)',
    destination: 'New Delhi (NDLS)',
    departureTime: '19:20',
    arrivalTime: '09:00',
    duration: '37h 40m',
    platform: 'Platform 2',
    status: 'On Time',
    classes: ['2A', '3A', 'SL'],
    baseFareInr: 1120,
  },
  {
    trainNumber: '11013',
    trainName: 'LTT–Coimbatore Express',
    corridor: 'Peninsular Rail Link',
    origin: 'Mumbai LTT (LTT)',
    destination: 'Coimbatore Jn (CBE)',
    departureTime: '22:35',
    arrivalTime: '06:50',
    duration: '32h 15m',
    platform: 'Platform 5',
    status: 'Delayed 15m',
    classes: ['2A', '3A', 'SL'],
    baseFareInr: 940,
  },
  {
    trainNumber: '12259',
    trainName: 'Sealdah–Bikaner Duronto Express',
    corridor: 'Eastern–Western Link',
    origin: 'Sealdah (SDAH)',
    destination: 'Bikaner Jn (BKN)',
    departureTime: '17:00',
    arrivalTime: '18:20',
    duration: '25h 20m',
    platform: 'Platform 9',
    status: 'On Time',
    classes: ['1A', '2A', '3A'],
    baseFareInr: 2390,
  },
];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'national-rail-portal' });
  });

  app.get('/api/railway/schedules', (_req, res) => {
    res.json({ trains: OFFICIAL_TIMETABLE });
  });

  app.post('/api/railway/query', async (req, res) => {
    const startedAt = Date.now();
    try {
      const queryText =
        typeof req.body?.queryText === 'string' ? req.body.queryText.trim() : '';
      const referenceCode =
        typeof req.body?.referenceCode === 'string'
          ? req.body.referenceCode.trim().slice(0, 40)
          : '';
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-4) : [];

      if (!queryText || queryText.length > 1500) {
        return res.status(400).json({
          error: 'Customer query must be between 1 and 1500 characters.',
        });
      }

      const scheduleContext = OFFICIAL_TIMETABLE.map(
        (t) =>
          `${t.trainNumber} ${t.trainName}: ${t.origin} -> ${t.destination}, Dep ${t.departureTime}, Arr ${t.arrivalTime}, ${t.platform}, Status: ${t.status}, Classes: ${t.classes.join('/')}, Base Fare INR ${t.baseFareInr}`,
      ).join('\n');

      const conversationNotes = history
        .filter(
          (item: unknown): item is { role: unknown; text: unknown } =>
            Boolean(item && typeof item === 'object' && 'text' in item && 'role' in item),
        )
        .map((item: { role: unknown; text: unknown }) => `${String(item.role)}: ${String(item.text).slice(0, 300)}`)
        .join('\n');

      const systemInstruction = `You are the Official Passenger Information Desk AI for the National Railway Civic Portal.
Provide polite, accurate, clear public-service answers to passenger queries about train schedules, ticketing, PNR status rules, refunds/cancellations, luggage allowances, station platforms, and accessibility assistance.

Official Active Timetable Reference:
${scheduleContext}

Standard Public Railway Policy Guidelines:
- Confirmed E-Ticket Cancellation: >48h before departure incurs flat clerical fee; 48h–12h incurs 25% deduction; 12h–4h incurs 50% deduction; no refund after chart preparation (4h prior) unless train is cancelled or delayed >3 hours (TDR filing).
- Waitlisted E-Tickets: Auto-cancelled and refunded within 3–5 business days if unconfirmed at chart preparation.
- Baggage Allowance: AC First Class 70kg, AC 2-Tier 50kg, AC 3-Tier/Chair Car 40kg, Sleeper 40kg. Oversized cargo must be booked at the station parcel office.
- Accessibility & Senior Citizen Assistance: Battery-operated carts and wheelchairs can be requested at Station Master / Passenger Assistance counters at least 2 hours prior to departure.
- PNR / Live Running Verification: If a passenger supplies a 10-digit PNR or specific live-delay inquiry, explain clearly that this civic desk provides policy and scheduled timetable guidance and direct them to verify real-time chart allocation at the Reservation Counter or National Rail Inquiry Helpline 139. Never invent fake live PNR seat numbers.`;

      const fullPrompt = [
        referenceCode ? `Passenger Reference (Train/PNR): ${referenceCode}` : '',
        conversationNotes ? `Recent Conversation:\n${conversationNotes}` : '',
        `Passenger Query: ${queryText}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const ai = getGeminiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        input: fullPrompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                enum: [
                  'schedules',
                  'ticketing',
                  'pnr_status',
                  'refunds',
                  'luggage',
                  'accessibility',
                  'general',
                ],
                description: 'Best matching railway customer service department',
              },
              answer: {
                type: 'string',
                description: 'Clear, authoritative, helpful answer for the passenger',
              },
              recommendedStep: {
                type: 'string',
                description: 'Single concise next action or helpline/counter instruction',
              },
              extractedReference: {
                type: 'string',
                description: 'Detected train number or PNR string if mentioned, else empty string',
              },
            },
            required: ['category', 'answer', 'recommendedStep', 'extractedReference'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        return res.status(502).json({ error: 'No response returned by Railway AI Desk.' });
      }

      const parsed = JSON.parse(raw) as {
        category: string;
        answer: string;
        recommendedStep: string;
        extractedReference: string;
      };

      return res.json({
        category: parsed.category || 'general',
        answer: parsed.answer,
        recommendedStep: parsed.recommendedStep,
        referenceCode: (referenceCode || parsed.extractedReference || '').slice(0, 40),
        latencyMs: Math.max(1, Date.now() - startedAt),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to process passenger query.';
      return res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`National Rail Portal listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, closing HTTP server...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
