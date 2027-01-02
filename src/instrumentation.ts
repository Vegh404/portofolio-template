/** Runs once when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const [{ startChecks }, { monitors }] = await Promise.all([import("./server/checks.ts"), import("./content/monitors")]);
  startChecks(monitors.map(({ id, url, healthUrl }) => ({ id, url: healthUrl ?? url })));
}
