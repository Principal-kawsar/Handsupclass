import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface GeneratedQuestionRaw {
  prompt?: unknown;
  options?: { A?: unknown; B?: unknown; C?: unknown; D?: unknown };
  correctAnswer?: unknown;
}

interface GeneratedQuizRaw {
  title?: unknown;
  description?: unknown;
  questions?: unknown;
}

const VALID_OPTIONS = new Set(['A', 'B', 'C', 'D']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/generate-quiz', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        topic?: unknown;
        gradeLevel?: unknown;
        count?: unknown;
        language?: unknown;
      };

      const topic = typeof body.topic === 'string' ? body.topic.trim() : '';
      if (!topic) {
        res.status(400).json({ error: 'Please enter a topic or paste lesson text.' });
        return;
      }
      if (topic.length > 6000) {
        res.status(400).json({ error: 'Source text is too long. Keep it under 6,000 characters.' });
        return;
      }

      const rawCount = Number(body.count);
      const count = Number.isFinite(rawCount) ? Math.max(1, Math.min(10, Math.round(rawCount))) : 5;
      const gradeLevel =
        typeof body.gradeLevel === 'string' && body.gradeLevel.trim().length > 0
          ? body.gradeLevel.trim().slice(0, 80)
          : 'General classroom';
      const language = body.language === 'bn' ? 'Bengali (বাংলা)' : 'English';

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to generate quizzes.',
        });
        return;
      }

      const systemInstruction = [
        'You are an expert classroom teacher creating formative multiple-choice quiz questions.',
        `Write the quiz title, description, question prompts, and all four options strictly in ${language}.`,
        'Each question must have exactly 4 concise, unambiguous options labeled A, B, C, and D suitable for displaying on a classroom projector.',
        'Vary the correct answer across A, B, C, and D instead of always using the same letter.',
        'Return only valid JSON matching the requested schema.',
      ].join(' ');

      const prompt = [
        `Create ${count} multiple-choice quiz questions.`,
        `Audience / Grade Level: ${gradeLevel}.`,
        'Topic or Source Material:',
        topic,
      ].join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Short quiz title.' },
              description: { type: 'string', description: 'One-sentence quiz description.' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    prompt: { type: 'string', description: 'Clear multiple-choice question text.' },
                    options: {
                      type: 'object',
                      properties: {
                        A: { type: 'string' },
                        B: { type: 'string' },
                        C: { type: 'string' },
                        D: { type: 'string' },
                      },
                      required: ['A', 'B', 'C', 'D'],
                    },
                    correctAnswer: {
                      type: 'string',
                      enum: ['A', 'B', 'C', 'D'],
                    },
                  },
                  required: ['prompt', 'options', 'correctAnswer'],
                },
              },
            },
            required: ['title', 'description', 'questions'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The model returned an empty response. Please try again.' });
        return;
      }

      let parsed: GeneratedQuizRaw;
      try {
        parsed = JSON.parse(rawText) as GeneratedQuizRaw;
      } catch {
        res.status(502).json({ error: 'Could not parse generated quiz JSON. Please try again.' });
        return;
      }

      if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        res.status(502).json({ error: 'No questions were returned. Please try a different prompt.' });
        return;
      }

      const questions = (parsed.questions as GeneratedQuestionRaw[])
        .slice(0, 10)
        .map((q) => {
          const correct =
            typeof q.correctAnswer === 'string' && VALID_OPTIONS.has(q.correctAnswer.toUpperCase())
              ? (q.correctAnswer.toUpperCase() as 'A' | 'B' | 'C' | 'D')
              : 'A';
          return {
            prompt: typeof q.prompt === 'string' ? q.prompt.trim() : '',
            options: {
              A: typeof q.options?.A === 'string' ? q.options.A.trim() : '',
              B: typeof q.options?.B === 'string' ? q.options.B.trim() : '',
              C: typeof q.options?.C === 'string' ? q.options.C.trim() : '',
              D: typeof q.options?.D === 'string' ? q.options.D.trim() : '',
            },
            correctAnswer: correct,
          };
        })
        .filter((q) => q.prompt.length > 0);

      if (questions.length === 0) {
        res.status(502).json({ error: 'Generated questions were empty. Please try again.' });
        return;
      }

      res.json({
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Generated Quiz',
        description: typeof parsed.description === 'string' ? parsed.description.trim() : '',
        questions,
      });
    } catch (err) {
      console.error('Error generating quiz:', err);
      const message =
        err instanceof Error ? err.message : 'Failed to generate quiz questions.';
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error: 'API key error. Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Rate limit or quota reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({ error: 'Failed to generate quiz questions. Please try again.' });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // Vite 8 still injects /@vite/client and unconditionally tries to open a
    // WebSocket to port 24678 in middlewareMode even when hmr/ws are false.
    // Serve the real client module (keeping updateStyle/removeStyle/HMR stubs)
    // with the WS connect call disabled so the browser never logs a dead WS error.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled in middlewareMode */',
          )
          .replace(
            'else throw new SendBeforeConnectError("send was called before connect");',
            'else return;',
          )
          .replace(
            'else throw new SendBeforeConnectError("invoke was called before connect");',
            'else return;',
          );
        res.setHeader('Content-Type', 'text/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Handsupclass server running at http://localhost:${PORT}`);
  });
}

void startServer();
