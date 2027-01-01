import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { GoogleGenAI } from "@google/genai";

interface TtsRequestBody {
  text?: string;
  voice?: string;
}

function pcm16ToWav(pcm: Uint8Array, sampleRate = 24000, channels = 1, bitDepth = 16): Uint8Array {
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const wav = new Uint8Array(44 + pcm.byteLength);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  wav.set(pcm, 44);
  return wav;
}

function base64ToUint8Array(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default async (req: Request, _context: Context) => {
  const body = (await req.json().catch(() => null)) as TtsRequestBody | null;
  const rawText = typeof body?.text === "string" ? body.text.trim() : "";
  if (!rawText) {
    return Response.json({ error: "Missing text to speak." }, { status: 400 });
  }

  // Keep chunks concise (~450 chars) so synthesis finishes well under Netlify's 10s limit
  const text = rawText.slice(0, 700);
  const voiceName = Netlify.env.get("GEMINI_TTS_VOICE") || "Charon";
  const cacheKey = `v1-${voiceName.toLowerCase()}-${await sha256Hex(text)}`;

  // 1. Check Netlify Blobs cache first (instant ~80ms playback, zero Gemini quota used!)
  let blobStore: ReturnType<typeof getStore> | null = null;
  try {
    blobStore = getStore("bkw-tts-audio");
    const cached = await blobStore.get(cacheKey, { type: "arrayBuffer" });
    if (cached && cached.byteLength > 44) {
      return new Response(cached, {
        status: 200,
        headers: {
          "content-type": "audio/wav",
          "cache-control": "public, max-age=86400",
          "x-bkw-tts-cache": "HIT",
        },
      });
    }
  } catch {
    blobStore = null;
  }

  // 2. Cache miss: synthesize via Google Gemini neural TTS (v1beta)
  const apiKey = Netlify.env.get("GEMINI_API_KEY") || Netlify.env.get("KEY");
  if (!apiKey && !Netlify.env.get("GOOGLE_GEMINI_BASE_URL")) {
    return Response.json(
      { error: "GEMINI_API_KEY is not configured in Netlify Environment Variables." },
      { status: 503 }
    );
  }

  const preferredModel = Netlify.env.get("GEMINI_TTS_MODEL");
  const candidateModels = preferredModel
    ? [preferredModel]
    : ["gemini-2.5-flash-preview-tts", "gemini-2.5-flash-tts"];

  const genAI = apiKey
    ? new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1beta" } })
    : new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } });

  let lastError = "TTS generation failed.";
  let isRateLimited = false;

  for (const model of candidateModels) {
    try {
      const response = await genAI.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              {
                text:
                  "Read the following biblical study passage aloud in a calm, warm, natural human male voice with clear pacing and expression. Read only the passage itself without adding commentary:\n\n" +
                  text,
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.find(
        (p) => p.inlineData && typeof p.inlineData.data === "string"
      );
      if (!part?.inlineData?.data) {
        lastError = "No audio data returned by Gemini TTS.";
        continue;
      }

      const mimeType = part.inlineData.mimeType || "audio/L16;rate=24000";
      const rawBytes = base64ToUint8Array(part.inlineData.data);

      let audioBytes: Uint8Array;
      let contentType = "audio/wav";
      if (/audio\/(wav|mpeg|mp3|ogg|webm)/i.test(mimeType)) {
        audioBytes = rawBytes;
        contentType = mimeType;
      } else {
        const rateMatch = mimeType.match(/rate=(\d+)/i);
        const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
        audioBytes = pcm16ToWav(rawBytes, sampleRate, 1, 16);
      }

      // 3. Persist in Netlify Blobs so all future replays & visitors are instant and quota-free
      if (blobStore && contentType === "audio/wav") {
        try {
          await blobStore.set(cacheKey, audioBytes.buffer.slice(audioBytes.byteOffset, audioBytes.byteOffset + audioBytes.byteLength));
        } catch {
          // Non-fatal: still return synthesized audio
        }
      }

      return new Response(audioBytes, {
        status: 200,
        headers: {
          "content-type": contentType,
          "cache-control": "public, max-age=86400",
          "x-bkw-tts-cache": "MISS",
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to synthesize speech.";
      lastError = msg;
      if (/429|RESOURCE_EXHAUSTED|quota|rate/i.test(msg)) {
        isRateLimited = true;
        break;
      }
    }
  }

  return Response.json(
    { error: lastError },
    { status: isRateLimited ? 429 : 502 }
  );
};

export const config: Config = {
  path: "/api/tts",
  method: "POST",
  rateLimit: {
    action: "rate_limit",
    aggregateBy: "ip",
    windowSize: 60,
    windowLimit: 40,
  },
};
