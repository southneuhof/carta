import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { collectFailureBundle } from "./e2e-failure-bundle.mjs";

const networkFailure = {
  responses: [{ method: "GET", url: "http://local/fail", status: 500 }],
  requests: [{ method: "GET", url: "http://local/abort", error: "failed" }],
};

function attempt(path, diagnostics = networkFailure, projectName = "chromium") {
  const result = {
    status: "failed",
    errors: [{ message: "assertion failed" }],
    stdout: [{ text: "test stdout" }],
    stderr: [{ buffer: Buffer.from("test stderr").toString("base64") }],
    steps: [{ title: "outer", steps: [{ title: "failed action", error: {} }] }],
    attachments: [
      { name: "screenshot", path },
      { name: "diagnostics.json", body: Buffer.from(JSON.stringify(diagnostics)).toString("base64"), contentType: "application/json" },
    ],
  };
  return { projectName, expectedStatus: "passed", results: [result] };
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "e2e-bundle-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const reports = "plans/e2e-iteration/reports";
  const reportsRoot = join(root, reports);
  const artifacts = join(root, "apps/web/test-results");
  mkdirSync(reportsRoot, { recursive: true });
  mkdirSync(artifacts, { recursive: true });
  const shot = join(artifacts, "shot.png");
  writeFileSync(shot, "png");
  const reportPath = join(root, "results.json");
  function collect({ tests = [attempt(shot)], file = "nested/failure.spec.ts", destination = reports + "/run", artifactRoots = [artifacts], report } = {}) {
    const spec = { title: "case", file, tests };
    const suites = [{ title: "suite", specs: [spec] }];
    writeFileSync(reportPath, report ?? JSON.stringify({ stats: {}, errors: [], suites }));
    const { output } = collectFailureBundle(destination, { repoRoot: root, reportPath, reportsRoot, artifactRoots, attachmentBase: root });
    return (name) => readFileSync(join(output, name), "utf8");
  }
  return { collect, shot, artifacts, reportsRoot };
}

test("copies failed attempt artifacts and writes linked diagnostics", (t) => {
  const { collect } = fixture(t);
  const read = collect();
  const summary = read("summary.md");
  for (const text of ["suite › case", "assertion failed", "nested/failure.spec.ts", "failed action", "test stdout", "test stderr", "Recovered later: no"]) {
    assert.ok(summary.includes(text), text);
  }
  const link = summary.match(/\[screenshot\]\(([^)]+)\)/);
  assert.ok(link);
  assert.equal(read(decodeURIComponent(link[1])), "png");
  assert.match(read("network.md"), /500/);
  assert.match(read("network.md"), /abort/);
  assert.throws(() => collect(), /exists/);
});

test("supports top-level errors without attachments", (t) => {
  const report = JSON.stringify({ stats: {}, suites: [], errors: [{ message: "server failed" }] });
  assert.match(fixture(t).collect({ report })("summary.md"), /server failed/);
});

test("rejects clean reports, traversal, and malformed JSON", (t) => {
  const { collect, shot } = fixture(t);
  const passed = attempt(shot);
  passed.results[0].status = "passed";
  assert.throws(() => collect({ destination: "../outside" }), /under/);
  assert.throws(() => collect({ tests: [passed] }), /no failure/);
  assert.throws(() => collect({ report: "{" }), /JSON/);
});

test("rejects a symlink parent before it writes the destination", (t) => {
  const { collect, reportsRoot } = fixture(t);
  symlinkSync(tmpdir(), join(reportsRoot, "linked"));
  assert.throws(() => collect({ destination: "plans/e2e-iteration/reports/linked/run" }), /symlink parent/);
});

test("resolves relative attachments from the report context", (t) => {
  const { collect } = fixture(t);
  assert.match(collect({ tests: [attempt("apps/web/test-results/shot.png")] })("summary.md"), /screenshot/);
});

test("rejects symlinks, directories and absent allowed roots", (t) => {
  const { collect, shot, artifacts } = fixture(t);
  symlinkSync(shot, join(artifacts, "linked.png"));
  assert.throws(() => collect({ tests: [attempt("apps/web/test-results/linked.png")] }), /symlink/);
  assert.throws(() => collect({ tests: [attempt("apps/web/test-results")], destination: "plans/e2e-iteration/reports/dir" }), /regular file/);
  assert.throws(() => collect({ artifactRoots: [join(artifacts, "missing")], destination: "plans/e2e-iteration/reports/missing" }), /escapes the allowed/);
});

test("uses unique names and summarizes every diagnostics attachment", (t) => {
  const { collect, shot } = fixture(t);
  const second = { console: ["second console"], responses: [{ method: "GET", url: "https://user:pass@example.test/path?token=secret#part", status: 503 }] };
  const read = collect({ file: "long/".repeat(30) + "failure.spec.ts", tests: [attempt(shot), attempt(shot, second, "firefox")] });
  assert.match(read("summary.md"), /Browser console — failure 1/);
  assert.match(read("summary.md"), /Browser console — failure 2/);
  assert.match(read("summary.md"), /second console/);
  assert.match(read("network.md"), /https:\/\/example.test\/path/);
  assert.doesNotMatch(read("network.md"), /user|pass|token|secret|#part/);
});

test("rejects invalid network metadata at the collector boundary", (t) => {
  const { collect, shot } = fixture(t);
  const invalid = { requests: [{ method: "GET injected", url: "file:///private/value" }] };
  assert.throws(() => collect({ tests: [attempt(shot, invalid)] }), /diagnostics method|URL protocol/);
});
