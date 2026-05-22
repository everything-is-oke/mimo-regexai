import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { prompt } = await req.json();
  if (!prompt) return new Response("Missing prompt", { status: 400 });

  const systemPrompt = "You are RegexAI, a regex expert. Build regular expressions from natural language descriptions. Explain each part of the pattern. Provide test cases. Support multiple regex flavors (PCRE, JavaScript, Python, Go). Suggest improvements for existing regex patterns.";

  const response = await fetch("https://llm.tbuglabs.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.MIMO_API_KEY || ""}`,
    },
    body: JSON.stringify({
      model: "mimo/mimo-v2.5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      stream: true,
      max_tokens: 2000,
      temperature: 0.7,
    }),
  });

  if (!response.ok) return new Response(`API Error: ${await response.text()}`, { status: response.status });

  const reader = response.body?.getReader();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      let buffer = "";
      try {
        while (reader) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6).trim();
              if (data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch {}
            }
          }
        }
      } catch (err) { controller.error(err); }
      finally { controller.close(); }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" },
  });
}
