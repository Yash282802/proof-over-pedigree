export type RunResult = { id: string; name: string; passed: boolean; error?: string };
type EnqueueEvent = { idempotencyKey?: unknown; payload?: unknown; at?: unknown };
type Receipt = { status?: unknown; [key: string]: unknown };
type Enqueue = (event: EnqueueEvent) => Promise<Receipt>;

const errorMessage = (e: unknown) => e instanceof Error ? e.message : String(e);

export async function runPublicTests(code: string): Promise<RunResult[]> {
  const results: RunResult[] = [];
  const load = async () => {
    const source = code.replace(/\bexport\s+(async\s+function|function|const|let|var)\s+enqueue\b/g, "$1 enqueue");
    const factory = new Function(`${source}\nreturn typeof enqueue === "function" ? enqueue : undefined;`) as () => unknown;
    return factory() as Enqueue;
  };

  let enqueue: Enqueue | null = null;
  try {
    enqueue = await load();
    if (typeof enqueue !== "function") throw new Error("enqueue function not exported");
  } catch (e) {
    const message = errorMessage(e);
    return [
      { id: "T-01", name: "Rejects empty payload", passed: false, error: "Load error: " + message },
      { id: "T-02", name: "Deduplicates retry key", passed: false, error: "Load error: " + message },
      { id: "T-03", name: "Malformed ISO date", passed: false, error: "Load error: " + message },
    ];
  }

  const run = async (id: string, name: string, fn: () => Promise<void>) => {
    try { await fn(); results.push({ id, name, passed: true }); }
    catch (e) { results.push({ id, name, passed: false, error: errorMessage(e) }); }
  };

  await run("T-01", "Rejects empty payload", async () => {
    let threw = false;
    try { await enqueue!({ idempotencyKey: "k1", payload: null, at: "2026-01-01T00:00:00Z" }); }
    catch { threw = true; }
    if (!threw) throw new Error("Expected throw for empty payload");
  });

  await run("T-02", "Deduplicates retry key", async () => {
    // fresh load to isolate state
    const enq = await load();
    const a = await enq({ idempotencyKey: "k2", payload: { x: 1 }, at: "2026-01-01T00:00:00Z" });
    const b = await enq({ idempotencyKey: "k2", payload: { x: 1 }, at: "2026-01-01T00:00:00Z" });
    if (!b || b.status !== "duplicate") throw new Error(`Expected duplicate, got ${JSON.stringify(b)}`);
    if (!a || a.status !== "accepted") throw new Error("First should be accepted");
  });

  await run("T-03", "Malformed ISO date", async () => {
    const enq = await load();
    let threw = false;
    try { await enq({ idempotencyKey: "k3", payload: {}, at: "not-a-date" }); }
    catch { threw = true; }
    if (!threw) throw new Error("Expected throw for malformed date");
  });

  return results;
}
