import type { Config, Context } from "@netlify/functions";
import { GoogleGenAI } from "@google/genai";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface SiteSnippet {
  title: string;
  url: string;
  excerpt: string;
}

interface ChatRequestBody {
  messages?: ChatMessage[];
  siteContext?: SiteSnippet[];
}

const BASE_SYSTEM_PROMPT = `You are the BKW Study Assistant for Bible Knowledge Web (truechristianity.netlify.app), an independent Christian study archive covering four pillars:
1. Doctrine (salvation by grace, eternal security, Calvinism vs. Free Grace, church history & controversies)
2. Christian Applications (Jesus' parables, Sermon on the Mount, spiritual warfare, faith, daily Christian living)
3. The King James Bible (history, textual preservation, archaic vocabulary, Elizabethan pronouns & verbs)
4. World Religions (Buddhism, Taoism, Confucianism, Guanyin, Pure Land, Yiguandao, and folk traditions examined from a Christian perspective)

Guidelines:
- You are able to answer BOTH questions about topics on this website AND questions about topics outside this website (Scripture passages, theology, church history, apologetics, comparative religion, or general knowledge).
- When relevant articles from this website are provided in SITE CONTEXT below, prioritize and synthesize their perspective accurately, and include clickable Markdown links using their exact relative URLs like [Study Title](/contents/.../).
- When a question goes beyond the provided site articles or is about an outside topic, answer clearly, accurately, and helpfully using your broader knowledge.
- Keep responses well-structured, concise, respectful, and easy to read (short paragraphs or bullet points). When quoting Scripture, prefer the King James Version (KJV).`;

export default async (req: Request, _context: Context) => {
  const apiKey = Netlify.env.get("GEMINI_API_KEY") || Netlify.env.get("KEY");
  if (!apiKey && !Netlify.env.get("GOOGLE_GEMINI_BASE_URL")) {
    return Response.json(
      { error: "GEMINI_API_KEY is not configured yet in Netlify Environment Variables." },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => null)) as ChatRequestBody | null;
  if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "Please provide at least one message." }, { status: 400 });
  }

  const contents = body.messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-10)
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content.slice(0, 2000) }],
    }));

  if (contents.length === 0) {
    return Response.json({ error: "No valid messages provided." }, { status: 400 });
  }

  let systemContent = BASE_SYSTEM_PROMPT;
  if (Array.isArray(body.siteContext) && body.siteContext.length > 0) {
    const snippets = body.siteContext
      .slice(0, 4)
      .filter((s) => s && typeof s.title === "string" && typeof s.url === "string")
      .map(
        (s, idx) =>
          `[${idx + 1}] Title: ${s.title.slice(0, 140)}\nURL: ${s.url.slice(0, 200)}\nExcerpt: ${String(s.excerpt || "").slice(0, 900)}`
      )
      .join("\n\n");
    if (snippets) {
      systemContent += `\n\nSITE CONTEXT (relevant articles from Bible Knowledge Web):\n${snippets}`;
    }
  }

  try {
    const genAI = apiKey ? new GoogleGenAI({ apiKey }) : new GoogleGenAI({});
    const model = Netlify.env.get("GEMINI_MODEL") || "gemini-2.5-flash";
    const stream = await genAI.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction: systemContent,
        maxOutputTokens: 900,
        temperature: 0.5,
      },
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const delta = chunk.text;
            if (delta) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`));
            }
          }
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: "Stream interrupted." })}\n\n`)
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to reach Gemini AI service.";
    return Response.json({ error: message }, { status: 500 });
  }
};

export const config: Config = {
  path: "/api/chat",
  method: "POST",
  rateLimit: {
    action: "rate_limit",
    aggregateBy: "ip",
    windowSize: 60,
    windowLimit: 15,
  },
};
