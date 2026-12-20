import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = mkdtempSync(join(tmpdir(), "pop-verify-"));
const require = createRequire(import.meta.url);

try {
  execFileSync(process.execPath, [
    join(root, "node_modules", "typescript", "bin", "tsc"),
    join(root, "src", "lib", "engine.ts"),
    join(root, "src", "lib", "crypto.ts"),
    join(root, "src", "lib", "seed.ts"),
    join(root, "src", "lib", "types.ts"),
    "--module", "commonjs",
    "--moduleResolution", "node",
    "--target", "ES2022",
    "--esModuleInterop",
    "--skipLibCheck",
    "--outDir", out,
  ], { cwd: root, stdio: "pipe" });

  const engine = require(join(out, "engine.js"));
  const scored = engine.scoreAll();
  const baseline = engine.baselineAll();
  const byId = Object.fromEntries(scored.map(c => [c.anonId, c]));
  const expectedBaseline = { "C-101": 44.6, "C-102": 92.7, "C-103": 65.5, "C-104": 41.5 };

  for (const [id, score] of Object.entries(expectedBaseline)) {
    assert.equal(baseline.find(r => r.anonId === id)?.score, score, `baseline ${id}`);
  }

  const blindTop = engine.buildShortlist(scored, baseline, 2).filter(r => r.shortlisted).map(r => r.anonId);
  assert.deepEqual(blindTop, ["C-101", "C-103"], "blind top-2");

  const baseTop = [...baseline].sort((a, b) => b.score - a.score).slice(0, 2).map(r => r.anonId);
  assert.deepEqual(baseTop, ["C-102", "C-103"], "baseline top-2");
  assert.equal(engine.buildShortlist(scored, baseline, 2).find(r => r.anonId === "C-101")?.baselineRank, 3, "C-101 baseline rank");

  assert.deepEqual(byId["C-104"].flags.map(f => f.signal).sort(), ["EXPLANATION_MISMATCH", "TEST_DIVERGENCE"], "C-104 flags");
  assert.ok(!byId["C-103"].flags.some(f => f.signal === "TEST_DIVERGENCE"), "C-103 has no test divergence flag");

  const changeRate = engine.shortlistChangeRate(engine.buildShortlist(scored, baseline, 2));
  assert.deepEqual(changeRate, { changed: 2, total: 4 }, "shortlist change rate");

  const dtos = engine.evaluatorDtos();
  for (const dto of dtos) {
    for (const field of ["name", "email", "college", "marksPercentile", "githubUrl", "resumeExcerpt"]) {
      assert.ok(!(field in dto), `${dto.anonId} DTO excludes ${field}`);
    }
  }

  const audit = await engine.defaultAudit();
  assert.equal(await engine.verifyChain(audit), true, "audit chain valid");
  assert.equal(await engine.verifyChain([{ ...audit[0], hash: "sha256:bad" }]), false, "tampered audit chain rejected");

  console.log("verify: ok");
} finally {
  rmSync(out, { recursive: true, force: true });
}
