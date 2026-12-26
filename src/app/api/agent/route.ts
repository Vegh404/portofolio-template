import { isAgentToken, parseReport, saveReport } from "@/server/samples";

const MAX_BODY = 256 * 1024;

/** Receives measurements from the server agent. It only listens: nothing is ever sent back to run. */
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer (\S{1,200})$/)?.[1];
  if (!token || !isAgentToken(token)) return new Response(null, { status: 401 });
  if (!(Number(request.headers.get("content-length")) <= MAX_BODY)) return new Response(null, { status: 413 });

  const text = await request.text();
  if (text.length > MAX_BODY) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const report = parseReport(body);
  if (!report) return new Response(null, { status: 400 });
  return new Response(null, { status: saveReport(report) ? 204 : 429 });
}
