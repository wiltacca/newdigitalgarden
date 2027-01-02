import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

interface TtsRequestBody {
  text?: string;
}

const VOICE_ID = "en-GB-RyanNeural"; // Ryan — British English, Male
const SPEAKING_RATE = "-12%";        // 12% slower
const VOICE_PITCH = "-3Hz";          // -3 Hz
const MAX_CHARS = 1200;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function synthesizeEdgeMp3(text: string): Promise<Uint8Array> {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(VOICE_ID, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text), {
      rate: SPEAKING_RATE,
      pitch: VOICE_PITCH,
    });

    const chunks: Uint8Array[] = [];
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const done = (err?: unknown) => {
        if (settled) return;
        settled = true;
        if (err) reject(err);
        else resolve();
      };
      audioStream.on("data", (chunk: Buffer | Uint8Array) => {
        chunks.push(chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk));
      });
      audioStream.on("end", () => done());
      audioStream.on("close", () => done());
      audioStream.on("error", (err: unknown) => done(err));
    });

    const totalLen = chunks.reduce((sum, c) => sum + c.byteLength, 0);
    const merged = new Uint8Array(totalLen);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    return merged;
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

export default async (req: Request, _context: Context) => {
  const body = (await req.json().catch(() => null)) as TtsRequestBody | null;
  const rawText = typeof body?.text === "string" ? body.text.trim() : "";
  if (!rawText) {
    return Response.json({ error: "Missing text to speak." }, { status: 400 });
  }

  const text = rawText.slice(0, MAX_CHARS);
  const voice = Netlify.env.get("EDGE_TTS_VOICE") || VOICE_ID;
  const cacheKey = `edge-v1-${voice.toLowerCase()}-r12-p3-${await sha256Hex(text)}`;

  // 1. Check Netlify Blobs persistent cache first (instant MP3 playback!)
  let blobStore: ReturnType<typeof getStore> | null = null;
  try {
    blobStore = getStore("bkw-tts-mp3");
    const cached = await blobStore.get(cacheKey, { type: "arrayBuffer" });
    if (cached && cached.byteLength > 256) {
      return new Response(cached, {
        status: 200,
        headers: {
          "content-type": "audio/mpeg",
          "cache-control": "public, max-age=604800",
          "x-bkw-tts-cache": "HIT",
          "x-bkw-tts-voice": voice,
        },
      });
    }
  } catch {
    blobStore = null;
  }

  // 2. Cache miss: generate narration via Microsoft Edge Neural TTS (Ryan)
  let mp3Bytes: Uint8Array;
  try {
    mp3Bytes = await synthesizeEdgeMp3(text);
    if (!mp3Bytes || mp3Bytes.byteLength < 128) {
      return Response.json({ error: "Empty audio stream from Edge TTS." }, { status: 502 });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Microsoft Edge TTS synthesis failed.";
    return Response.json({ error: msg }, { status: 502 });
  }

  // 3. Persist MP3 recording in Netlify Blobs for future instant playback
  if (blobStore) {
    try {
      await blobStore.set(
        cacheKey,
        mp3Bytes.buffer.slice(mp3Bytes.byteOffset, mp3Bytes.byteOffset + mp3Bytes.byteLength),
        {
          metadata: {
            voice,
            rate: SPEAKING_RATE,
            pitch: VOICE_PITCH,
            format: "audio/mpeg",
          },
        }
      );
    } catch {
      // Non-fatal: still return generated MP3 audio
    }
  }

  return new Response(mp3Bytes, {
    status: 200,
    headers: {
      "content-type": "audio/mpeg",
      "cache-control": "public, max-age=604800",
      "x-bkw-tts-cache": "MISS",
      "x-bkw-tts-voice": voice,
    },
  });
};

export const config: Config = {
  path: "/api/tts",
  method: "POST",
  rateLimit: {
    action: "rate_limit",
    aggregateBy: "ip",
    windowSize: 60,
    windowLimit: 60,
  },
};
