import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const EXTRACTION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    streamType: {
      type: Type.STRING,
      enum: ['RECYCLABLES', 'HAZARDOUS'],
      description:
        'RECYCLABLES for standard packaging/dry recyclables/organics; HAZARDOUS for controlled/hazardous waste, used oils, solvents, batteries, medical, sludges, contaminated rags.',
    },
    documentType: {
      type: Type.STRING,
      enum: [
        'WEIGHBRIDGE_TICKET',
        'HAZARDOUS_MANIFEST',
        'SAFE_DISPOSAL_CERTIFICATE',
        'COLLECTION_NOTE',
      ],
    },
    documentNumber: {
      type: Type.STRING,
      description:
        'Exact ticket, waybill, manifest, or Safe Disposal Certificate (SDC) number printed on the document.',
    },
    date: {
      type: Type.STRING,
      description: 'Document date normalized as YYYY-MM-DD.',
    },
    generatorOrSite: {
      type: Type.STRING,
      description: 'Client, waste generator, or site name.',
    },
    transporterOrFacility: {
      type: Type.STRING,
      description:
        'Recycler, transporter, or licensed hazardous treatment/disposal facility name.',
    },
    vehicleReg: {
      type: Type.STRING,
      nullable: true,
      description: 'Vehicle registration plate if shown, otherwise null.',
    },
    hasSafeDisposalProof: {
      type: Type.BOOLEAN,
      description:
        'True only if an explicit Safe Disposal Certificate (SDC) number, licensed facility stamp, or final disposal/treatment sign-off signature is visible.',
    },
    lineItems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          rawDescription: {
            type: Type.STRING,
            description: 'Exact material or waste line text printed or written on the slip.',
          },
          mappedCategory: {
            type: Type.STRING,
            description:
              'Mapped category: use exact Recyclables categories (K4 Cardboard, Paper, PET, HDPE, Mixed Plastics, Glass, Cans, Ferrous Metals, E-Waste, Textiles, Organics) OR Hazardous categories (Used Oil, E-Waste, Batteries, Fluorescent Tubes, Chemical/Industrial Sludge, Contaminated Rags, Contaminated Packaging, Solvents, Healthcare Risk Waste, Other Controlled Waste).',
          },
          hazardClassOrTreatment: {
            type: Type.STRING,
            nullable: true,
            description:
              'SANS 10234 class, SAWIC code (e.g. HW 01, GW 50), or treatment method (e.g. Recovery, Neutralization, Thermal Treatment, Re-Refining, Co-Processing, Landfill).',
          },
          grossValue: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Gross weight/volume value if shown, otherwise null.',
          },
          tareValue: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Tare weight/volume value if shown, otherwise null.',
          },
          netValue: {
            type: Type.NUMBER,
            description: 'Net weight or volume value on the slip.',
          },
          originalUnit: {
            type: Type.STRING,
            enum: ['kg', 'tonnes', 'litres'],
          },
          normalizedTonnes: {
            type: Type.NUMBER,
            description:
              'Normalized metric tonnes: kg/1000, tonnes as-is, or litres multiplied by standard density/1000 (e.g. 0.88 for oils, 1.0 for aqueous liquids).',
          },
          confidenceFlag: {
            type: Type.STRING,
            enum: ['HIGH', 'LOW_CLARITY', 'MATH_MISMATCH'],
            description:
              'Set to MATH_MISMATCH if grossValue - tareValue does not equal netValue, LOW_CLARITY if thermal print is faded/smudged/handwritten/ambiguous, otherwise HIGH.',
          },
        },
        required: [
          'rawDescription',
          'mappedCategory',
          'netValue',
          'originalUnit',
          'normalizedTonnes',
          'confidenceFlag',
        ],
      },
    },
  },
  required: [
    'streamType',
    'documentType',
    'documentNumber',
    'date',
    'generatorOrSite',
    'transporterOrFacility',
    'hasSafeDisposalProof',
    'lineItems',
  ],
};

const SYSTEM_INSTRUCTION = `You are a senior South African DFFE / SAWIC / EPR waste auditor inspecting scanned weighbridge tickets, collection notes, hazardous waste manifests (GN R.633 / R.634 / R.635), and Safe Disposal Certificates (SDC).
Extract all data strictly from the uploaded slip image into the requested JSON schema.
Rules:
1. Identify streamType accurately: RECYCLABLES for standard packaging/paper/cardboard/plastics/glass/metals/textiles/non-hazardous e-waste/organics; HAZARDOUS for used oil, hydrocarbons, solvents, lead-acid/lithium batteries, fluorescent tubes/mercury, chemical or industrial sludge, oily/contaminated rags or drums, healthcare risk waste, or any hazardous manifest.
2. Convert dates to YYYY-MM-DD (if South African DD/MM/YYYY format like 14/09/2026 appears, convert to 2026-09-14). If no date is legible, use today's date in YYYY-MM-DD.
3. Extract every waste/material row into lineItems.
4. For mappedCategory:
   - If RECYCLABLES, map to one of: K4 Cardboard, Paper, PET, HDPE, Mixed Plastics, Glass, Cans, Ferrous Metals, E-Waste, Textiles, Organics.
   - If HAZARDOUS, map to one of: Used Oil, E-Waste, Batteries, Fluorescent Tubes, Chemical/Industrial Sludge, Contaminated Rags, Contaminated Packaging, Solvents, Healthcare Risk Waste, Other Controlled Waste.
5. Check arithmetic strictly: if grossValue and tareValue are both visible and | (grossValue - tareValue) - netValue | exceeds rounding tolerance, set confidenceFlag to MATH_MISMATCH. If ink/thermal print is faded, blurred, or handwritten and uncertain, set confidenceFlag to LOW_CLARITY.
6. Set normalizedTonnes carefully: kg -> netValue / 1000; tonnes -> netValue; litres -> (netValue * density) / 1000 using ~0.88 for waste oils/hydrocarbons/solvents and ~1.0 for aqueous liquids.`;

interface RawLineItem {
  rawDescription?: string;
  mappedCategory?: string;
  hazardClassOrTreatment?: string | null;
  grossValue?: number | null;
  tareValue?: number | null;
  netValue?: number;
  originalUnit?: 'kg' | 'tonnes' | 'litres';
  normalizedTonnes?: number;
  confidenceFlag?: 'HIGH' | 'LOW_CLARITY' | 'MATH_MISMATCH';
}

interface RawExtractionPayload {
  streamType?: 'RECYCLABLES' | 'HAZARDOUS';
  documentType?:
    | 'WEIGHBRIDGE_TICKET'
    | 'HAZARDOUS_MANIFEST'
    | 'SAFE_DISPOSAL_CERTIFICATE'
    | 'COLLECTION_NOTE';
  documentNumber?: string;
  date?: string;
  generatorOrSite?: string;
  transporterOrFacility?: string;
  vehicleReg?: string | null;
  hasSafeDisposalProof?: boolean;
  lineItems?: RawLineItem[];
}

function sanitizeExtraction(raw: RawExtractionPayload): RawExtractionPayload {
  const todayIso = new Date().toISOString().split('T')[0];
  const safeDate =
    typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date.trim())
      ? raw.date.trim()
      : todayIso;

  const items = Array.isArray(raw.lineItems) ? raw.lineItems : [];
  const normalizedItems: RawLineItem[] = items.map((item) => {
    const unit: 'kg' | 'tonnes' | 'litres' =
      item.originalUnit === 'tonnes' || item.originalUnit === 'litres'
        ? item.originalUnit
        : 'kg';
    const netValue =
      typeof item.netValue === 'number' && Number.isFinite(item.netValue) && item.netValue >= 0
        ? item.netValue
        : 0;
    const grossValue =
      typeof item.grossValue === 'number' && Number.isFinite(item.grossValue)
        ? item.grossValue
        : null;
    const tareValue =
      typeof item.tareValue === 'number' && Number.isFinite(item.tareValue)
        ? item.tareValue
        : null;

    let confidenceFlag: 'HIGH' | 'LOW_CLARITY' | 'MATH_MISMATCH' =
      item.confidenceFlag === 'LOW_CLARITY' || item.confidenceFlag === 'MATH_MISMATCH'
        ? item.confidenceFlag
        : 'HIGH';

    if (grossValue !== null && tareValue !== null) {
      const expectedNet = grossValue - tareValue;
      const tolerance = Math.max(0.05, Math.abs(netValue) * 0.01);
      if (Math.abs(expectedNet - netValue) > tolerance) {
        confidenceFlag = 'MATH_MISMATCH';
      }
    }

    let normalizedTonnes =
      typeof item.normalizedTonnes === 'number' &&
      Number.isFinite(item.normalizedTonnes) &&
      item.normalizedTonnes >= 0
        ? item.normalizedTonnes
        : 0;

    if (unit === 'kg') {
      normalizedTonnes = Number((netValue / 1000).toFixed(4));
    } else if (unit === 'tonnes') {
      normalizedTonnes = Number(netValue.toFixed(4));
    } else if (unit === 'litres' && normalizedTonnes <= 0 && netValue > 0) {
      const desc = `${item.rawDescription ?? ''} ${item.mappedCategory ?? ''}`.toLowerCase();
      const density =
        desc.includes('oil') ||
        desc.includes('hydrocarbon') ||
        desc.includes('solvent') ||
        desc.includes('diesel') ||
        desc.includes('fuel')
          ? 0.88
          : 1.0;
      normalizedTonnes = Number(((netValue * density) / 1000).toFixed(4));
    }

    return {
      rawDescription: (item.rawDescription || 'Unlabeled material line').trim(),
      mappedCategory: (item.mappedCategory || '').trim(),
      hazardClassOrTreatment: item.hazardClassOrTreatment
        ? String(item.hazardClassOrTreatment).trim()
        : null,
      grossValue,
      tareValue,
      netValue,
      originalUnit: unit,
      normalizedTonnes,
      confidenceFlag,
    };
  });

  return {
    streamType: raw.streamType === 'HAZARDOUS' ? 'HAZARDOUS' : 'RECYCLABLES',
    documentType:
      raw.documentType === 'HAZARDOUS_MANIFEST' ||
      raw.documentType === 'SAFE_DISPOSAL_CERTIFICATE' ||
      raw.documentType === 'COLLECTION_NOTE'
        ? raw.documentType
        : 'WEIGHBRIDGE_TICKET',
    documentNumber: (raw.documentNumber || '').trim(),
    date: safeDate,
    generatorOrSite: (raw.generatorOrSite || '').trim(),
    transporterOrFacility: (raw.transporterOrFacility || '').trim(),
    vehicleReg: raw.vehicleReg ? String(raw.vehicleReg).trim() : null,
    hasSafeDisposalProof: Boolean(raw.hasSafeDisposalProof),
    lineItems: normalizedItems,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/scan-document', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets and retry.',
        });
        return;
      }

      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({ error: 'Missing imageBase64 payload.' });
        return;
      }

      const rawMime = typeof mimeType === 'string' ? mimeType.toLowerCase().trim() : '';
      if (!ALLOWED_MIME_TYPES.has(rawMime)) {
        res.status(400).json({
          error: 'Unsupported file type. Upload a JPG, PNG, or WebP slip image.',
        });
        return;
      }
      const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
      const base64Data = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      if (!base64Data || base64Data.length > 20 * 1024 * 1024) {
        res.status(400).json({
          error: 'Image exceeds size limit (max ~15 MB per scanned slip).',
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const SCAN_MODEL_CANDIDATES = [
        'gemini-3.8-flash',
        'gemini-3.8-flash-preview',
        'gemini-4-hydrogen',
      ] as const;

      let responseText = '';
      let lastError: unknown = null;

      for (let i = 0; i < SCAN_MODEL_CANDIDATES.length; i += 1) {
        const modelName = SCAN_MODEL_CANDIDATES[i];
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: base64Data,
                  },
                },
                {
                  text: 'Analyze this South African waste / recycling weighbridge slip, manifest, collection note, or Safe Disposal Certificate and extract all structured audit fields.',
                },
              ],
            },
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: EXTRACTION_SCHEMA,
            },
          });

          const text = (response.text ?? '').trim();
          if (text) {
            responseText = text;
            break;
          }
          lastError = new Error(
            `Model ${modelName} returned an empty response while reading this slip.`
          );
        } catch (modelErr) {
          lastError = modelErr;
          const msg =
            modelErr instanceof Error
              ? modelErr.message.toLowerCase()
              : String(modelErr).toLowerCase();
          const isAuthError =
            msg.includes('api_key_invalid') ||
            msg.includes('permission_denied') ||
            msg.includes('api key not valid');

          if (isAuthError || i === SCAN_MODEL_CANDIDATES.length - 1) {
            throw modelErr;
          }
          // Try next fallback model if unavailable / unsupported / not found
        }
      }

      if (!responseText) {
        if (lastError) {
          throw lastError;
        }
        res.status(502).json({
          error: 'Gemini returned an empty response while reading this slip.',
        });
        return;
      }

      const parsed = JSON.parse(responseText) as RawExtractionPayload;
      const sanitized = sanitizeExtraction(parsed);
      res.json(sanitized);
    } catch (error) {
      console.error('Document scan error:', error instanceof Error ? error.message : error);
      const message =
        error instanceof Error ? error.message : 'Failed to process document scan.';
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
