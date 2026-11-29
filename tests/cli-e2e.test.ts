import { describe, it, expect, afterAll } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseCliArgs } from "../src/cli.js";

describe("stagepin CLI & built dist/cli.js", () => {
  it("parses flags and Docker environment variables cleanly", () => {
    const fromEnv = parseCliArgs([], {
      STAGEPIN_UPSTREAM: "http://host.docker.internal:3000",
      STAGEPIN_HOST: "0.0.0.0",
      STAGEPIN_PORT: "9090",
    });
    expect(fromEnv.upstream).toBe("http://host.docker.internal:3000");
    expect(fromEnv.host).toBe("0.0.0.0");
    expect(fromEnv.port).toBe(9090);

    expect(() => parseCliArgs([], {})).toThrow(/--upstream/);
    expect(parseCliArgs(["--demo"]).mode).toBe("demo");
  });

  it("runs built dist/cli.js --help cleanly with node:sqlite preserved", () => {
    const cliPath = resolve(process.cwd(), "dist", "cli.js");
    const out = execFileSync(process.execPath, [cliPath, "--help"], { encoding: "utf8" });
    expect(out).toContain("stagepin v0.1.0");
    expect(out).toContain("--upstream");
    expect(out).toContain("--demo");
    expect(out).toContain("--provenance");
  });
});

describe("stagepin --provenance on the built CLI", () => {
  const root = process.cwd();
  const cliPath = resolve(root, "dist", "cli.js");
  const sha = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
  const run = (cli: string, args: string[] = ["--provenance"]) =>
    spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", env: { PATH: process.env.PATH ?? "" } });
  const temps: string[] = [];
  const candidate = (mutate: (pkg: Record<string, unknown>) => void, extraBytes = "") => {
    const dir = mkdtempSync(join(tmpdir(), "stagepin-prov-"));
    temps.push(dir);
    mkdirSync(join(dir, "dist"));
    writeFileSync(join(dir, "dist", "cli.js"), readFileSync(cliPath, "utf8") + extraBytes);
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as Record<string, unknown>;
    mutate(pkg);
    writeFileSync(join(dir, "package.json"), JSON.stringify(pkg));
    return join(dir, "dist", "cli.js");
  };
  afterAll(() => {
    for (const d of temps) rmSync(d, { recursive: true, force: true });
  });

  it("reports the real artifact, manifest version and exact byte hash", () => {
    const r = run(cliPath);
    expect(r.status).toBe(0);
    const p = JSON.parse(r.stdout);
    const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
    expect(p.resolvedLocationId).toBe(realpathSync.native(cliPath));
    expect(p.packageVersion).toBe(pkg.version);
    expect(p.packageName).toBe("stagepin");
    expect(p.sha256).toBe(sha(cliPath));
    expect(p.scope).toBe("invoked-cli-artifact");
    expect(p.exists).toBe(true);
    expect(Number.isNaN(Date.parse(p.observedAt))).toBe(false);
  });

  it("distinguishes a same-version candidate artifact by path and hash", () => {
    const other = candidate(() => {}, "\n// candidate\n");
    const a = JSON.parse(run(cliPath).stdout);
    const b = JSON.parse(run(other).stdout);
    expect(b.packageVersion).toBe(a.packageVersion);
    expect(b.resolvedLocationId).toBe(realpathSync.native(other));
    expect(b.resolvedLocationId).not.toBe(a.resolvedLocationId);
    expect(b.sha256).toBe(sha(other));
    expect(b.sha256).not.toBe(a.sha256);
  });

  it("fails honestly when the manifest is foreign or its bin points elsewhere", () => {
    for (const mutate of [
      (pkg: Record<string, unknown>) => {
        pkg.name = "not-stagepin";
      },
      (pkg: Record<string, unknown>) => {
        pkg.bin = { stagepin: "./dist/other.js" };
      },
      (pkg: Record<string, unknown>) => {
        delete pkg.version;
      },
    ]) {
      const r = run(candidate(mutate));
      expect(r.status).not.toBe(0);
      expect(r.stdout).toBe("");
      expect(r.stderr).toContain("Provenance unknown");
      expect(r.stdout).not.toContain("exists");
    }
  });

  it("fails when no adjacent manifest exists", () => {
    const dir = mkdtempSync(join(tmpdir(), "stagepin-prov-"));
    temps.push(dir);
    mkdirSync(join(dir, "dist"));
    writeFileSync(join(dir, "dist", "cli.js"), readFileSync(cliPath));
    const r = run(join(dir, "dist", "cli.js"));
    expect(r.status).not.toBe(0);
    expect(r.stdout).toBe("");
  });

  it("must be the only argument and ignores bad environment", () => {
    const r = run(cliPath, ["--provenance", "--demo"]);
    expect(r.status).not.toBe(0);
    expect(r.stdout).toBe("");
    expect(() => parseCliArgs(["--provenance"], { STAGEPIN_PORT: "bad" })).not.toThrow();
    expect(parseCliArgs(["--provenance"], {}).mode).toBe("provenance");
  });
});
