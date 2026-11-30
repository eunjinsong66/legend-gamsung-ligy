import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MAX_CONTENT_LENGTH = 1000;

interface ComfortRequestBody {
  emotion?: unknown;
  emotionLabel?: unknown;
  content?: unknown;
  date?: unknown;
}

interface ParsedComfortResult {
  comfortLetter: {
    greeting: string;
    body: string;
    closing: string;
  };
  musicRecommendations: Array<{
    title: string;
    artist: string;
    moodTag: string;
    reason: string;
  }>;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(new Error('GEMINI_API_KEY가 설정되어 있지 않습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.'), {
      statusCode: 400,
    });
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractStatusCode(err: unknown): number {
  if (typeof err !== 'object' || err === null) return 0;
  const e = err as {statusCode?: unknown; status?: unknown; code?: unknown; message?: unknown};
  if (typeof e.statusCode === 'number') return e.statusCode;
  if (typeof e.status === 'number') return e.status;
  if (typeof e.code === 'number') return e.code;
  if (typeof e.message === 'string') {
    if (e.message.includes('503') || e.message.includes('UNAVAILABLE')) return 503;
    if (e.message.includes('429') || e.message.includes('RESOURCE_EXHAUSTED')) return 429;
    if (e.message.includes('403') || e.message.includes('PERMISSION_DENIED')) return 403;
    if (e.message.includes('400') || e.message.includes('API_KEY_INVALID')) return 400;
  }
  return 0;
}

async function callModelOnce(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  systemInstruction: string
): Promise<ParsedComfortResult> {
  const thinkingLevel =
    model === 'gemini-3.1-flash-lite' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: {thinkingLevel},
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          comfortLetter: {
            type: Type.OBJECT,
            properties: {
              greeting: {
                type: Type.STRING,
                description: '사용자의 오늘을 다정하게 부르는 첫인사 (1문장)',
              },
              body: {
                type: Type.STRING,
                description: '사용자가 겪은 감동적인 순간의 의미를 짚어주고 깊은 공감을 전하는 따뜻한 위로 본문 (2~3단락, 줄바꿈 \\n\\n 포함)',
              },
              closing: {
                type: Type.STRING,
                description: '오늘 밤과 내일을 위한 조용하고 따뜻한 응원 한 문장',
              },
            },
            required: ['greeting', 'body', 'closing'],
          },
          musicRecommendations: {
            type: Type.ARRAY,
            description: '사용자가 선택한 감정과 일기 분위기에 어울리는 실제 음악 3곡',
            items: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: '실제 존재하는 음악의 정확한 곡명',
                },
                artist: {
                  type: Type.STRING,
                  description: '아티스트 또는 연주자 이름',
                },
                moodTag: {
                  type: Type.STRING,
                  description: '장르와 분위기를 압축한 짧은 2~4단어 설명 (예: 어쿠스틱 포크 · 따뜻한 밤)',
                },
                reason: {
                  type: Type.STRING,
                  description: '오늘의 일기 내용과 선택한 감정에 이 곡이 왜 어울리는지 설명하는 다정한 1~2문장',
                },
              },
              required: ['title', 'artist', 'moodTag', 'reason'],
            },
          },
        },
        required: ['comfortLetter', 'musicRecommendations'],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('AI 응답이 비어 있습니다.');
  }
  const parsed = JSON.parse(rawText) as ParsedComfortResult;
  if (
    !parsed.comfortLetter?.greeting ||
    !parsed.comfortLetter?.body ||
    !parsed.comfortLetter?.closing ||
    !Array.isArray(parsed.musicRecommendations) ||
    parsed.musicRecommendations.length === 0
  ) {
    throw new Error('AI 응답 형식이 올바르지 않습니다.');
  }
  return parsed;
}

async function generateWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  systemInstruction: string
): Promise<ParsedComfortResult> {
  const attempts: Array<{model: string; delayBeforeMs: number}> = [
    {model: 'gemini-4-hydrogen', delayBeforeMs: 0},
    {model: 'gemini-4-hydrogen', delayBeforeMs: 700},
    {model: 'gemini-3.1-flash-lite', delayBeforeMs: 300},
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, attempt.delayBeforeMs));
    }
    try {
      return await callModelOnce(ai, attempt.model, prompt, systemInstruction);
    } catch (err) {
      lastError = err;
      const errStatus = extractStatusCode(err);
      if (errStatus === 400 || errStatus === 403 || errStatus === 404) {
        break;
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '100kb'}));

  app.post('/api/diary/comfort', async (req: Request, res: Response) => {
    try {
      const body = req.body as ComfortRequestBody;
      const emotion = typeof body.emotion === 'string' ? body.emotion.trim() : '';
      const emotionLabel = typeof body.emotionLabel === 'string' ? body.emotionLabel.trim() : '';
      const content = typeof body.content === 'string' ? body.content.trim() : '';
      const date = typeof body.date === 'string' ? body.date.trim() : '';

      if (!emotion || !emotionLabel) {
        res.status(400).json({error: '오늘의 감정을 선택해 주세요.'});
        return;
      }
      if (!content) {
        res.status(400).json({error: '오늘 마음이 따뜻해졌던 순간을 적어 주세요.'});
        return;
      }
      if (content.length > MAX_CONTENT_LENGTH) {
        res.status(400).json({error: `일기 내용은 최대 ${MAX_CONTENT_LENGTH}자까지 입력할 수 있습니다.`});
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = [
        '당신은 감성 일기 앱 "온기"의 다정하고 사려 깊은 편지 작가이자 음악 큐레이터입니다.',
        '사용자가 하루 동안 겪은 감동적인 순간 한 가지와 현재 선택한 감정을 읽고, 마음을 어루만지는 편지와 음악 3곡을 선물합니다.',
        '',
        '[편지 작성 원칙]',
        '- 훈계하거나 설교하지 말고, 섣부른 조언이나 과장된 감탄사 대신 차분하고 진심 어린 문학 에세이 톤으로 씁니다.',
        '- 사용자가 적은 구체적인 장면과 단어(예: 비 오는 버스, 따뜻한 커피, 누군가의 말 등)를 자연스럽게 언급하며 그 순간이 왜 소중한지 짚어줍니다.',
        '- 선택한 감정이 "지침/위로 필요"나 "그리움"처럼 묵직한 경우에는 억지로 밝게 끌어올리지 않고 그 감정에 조용히 곁을 내어줍니다.',
        '- 한국어로 자연스럽고 품격 있는 해요체로 작성합니다.',
        '',
        '[음악 추천 원칙]',
        '- 반드시 실제로 존재하는 유명한 국내·해외 인디, 어쿠스틱, 클래식/피아노, 재즈, 발라드 등 다양한 스펙트럼의 곡 3곡을 추천합니다.',
        '- 선택한 감정과 오늘의 사연 분위기가 자연스럽게 어우러지도록 선곡하고, 세 곡이 서로 조금씩 다른 결을 가지되 전체 조화를 이루게 합니다.',
        '- 추천 이유는 추상적인 칭찬 대신 오늘 일기의 장면과 연결해 1~2문장으로 다정하게 씁니다.',
      ].join('\n');

      const userPrompt = [
        `날짜: ${date || '오늘'}`,
        `선택한 감정: ${emotionLabel} (${emotion})`,
        `오늘의 감동적인 이야기:\n"""\n${content}\n"""`,
        '',
        '위 이야기를 읽고 따뜻한 위로의 편지와 감정에 어울리는 실제 음악 3곡을 JSON으로 답해 주세요.',
      ].join('\n');

      const result = await generateWithRetry(ai, userPrompt, systemInstruction);

      const enrichedTracks = result.musicRecommendations.slice(0, 3).map((track) => {
        const query = encodeURIComponent(`${track.artist} ${track.title}`);
        return {
          title: track.title.trim(),
          artist: track.artist.trim(),
          moodTag: track.moodTag.trim(),
          reason: track.reason.trim(),
          youtubeSearchUrl: `https://music.youtube.com/search?q=${query}`,
          spotifySearchUrl: `https://open.spotify.com/search/${query}`,
        };
      });

      res.json({
        comfortLetter: result.comfortLetter,
        musicRecommendations: enrichedTracks,
      });
    } catch (error: unknown) {
      const status = extractStatusCode(error) || 500;
      const rawMessage =
        error instanceof Error ? error.message : '위로의 편지를 생성하는 중 문제가 발생했습니다.';

      if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Gemini API 키 권한을 확인할 수 없습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.',
        });
        return;
      }
      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: '잠시 요청이 많아 응답이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.',
        });
        return;
      }
      if (status === 503 || rawMessage.includes('UNAVAILABLE')) {
        res.status(503).json({
          error: '현재 AI 서버에 일시적으로 요청이 몰려 있습니다. 잠시 후 다시 편지를 요청해 주세요.',
        });
        return;
      }
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: '편지를 작성하는 중 일시적인 오류가 발생했습니다. 다시 시도해 주세요.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ongi diary server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
