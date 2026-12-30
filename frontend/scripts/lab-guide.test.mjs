// LU-01: the lab guide reader. Run: node --test scripts/*.test.mjs  (from frontend/; Node 22 strips the TypeScript types).
import assert from "node:assert/strict";
import { test } from "node:test";

import { cleanupChecklist, classifyTitle, htmlText, labCost, labPlatform, parseLabGuide, stepLabel } from "../src/lib/lab-guide.ts";

// The shape most guides have (wm-content guide.md rendered by markdown-it).
const GUIDE = `<p><strong>Goal:</strong> create a role and assume it.</p>
<p><strong>Where and cost:</strong> your own AWS account, in AWS CloudShell, Region us-east-1. About 20 minutes. IAM is free.</p>
<p><strong>Before you start:</strong></p>
<ul><li>Sign in as your admin identity.</li><li>Open CloudShell.</li></ul>
<h2>1. Create the bucket</h2>
<pre><code class="language-bash">aws s3 mb s3://demo
</code></pre>
<h2>Step 2: Create the role</h2>
<p>Run this &amp; wait.</p>
<h2>Q&amp;A on the role</h2>
<p>More.</p>
<h2>Troubleshooting</h2>
<p>If it fails, wait.</p>
<h2>Check your work</h2>
<p>You see the role.</p>
<h2>Clean up</h2>
<p>Run these:</p>
<ol><li>Delete the role.</li><li>Delete the bucket <code>demo</code>.</li></ol>
<p>Then check the console.</p>`;

const letters = (t) => [...t.replace(/[^a-z0-9]/gi, "").toLowerCase()].sort().join("");

test("splits a typical guide into summary parts, steps, checks and clean-up", () => {
  const g = parseLabGuide(GUIDE);
  assert.equal(htmlText(g.goal.html), "Create a role and assume it.");
  assert.match(g.whereText, /^Your own AWS account/);
  assert.match(g.before.html, /<ul>/);
  assert.deepEqual(g.steps.map((s) => [s.number, s.label]), [[1, "Create the bucket"], [2, "Create the role"], [3, "Q&A on the role"]]);
  assert.deepEqual(g.sections.map((s) => s.kind), ["step", "step", "step", "troubleshoot", "check", "cleanup"]);
  assert.equal(g.structured, true);
  assert.deepEqual(g.cleanupItems.map((i) => i.key), ["c-delete-the-role", "c-delete-the-bucket-demo"]);
  assert.deepEqual(g.cleanupParts.map((p) => p.kind), ["html", "list", "html"]);
  assert.match(g.cleanupParts[0].html, /Run these/);
  assert.equal(g.cleanupParts[1].ordered, true);
  assert.match(g.cleanupParts[2].html, /Then check/);
  assert.equal(g.nothingToCleanUp, false);
});

test("nothing is dropped: every word of the guide is somewhere in the result", () => {
  const g = parseLabGuide(GUIDE);
  const parts = [g.introHtml, ...[g.goal, g.where, g.before, ...g.sections].flatMap((s) => [s.title, htmlText(s.html)])];
  assert.equal(letters(parts.map((p) => (p.startsWith("<") ? htmlText(p) : p)).join(" ")), letters(htmlText(GUIDE)));
});

test("a bold label after the steps starts a closing section; mid-step bold text doesn't", () => {
  const g = parseLabGuide(`<h2>1. One</h2><p><strong>Goal:</strong> not a new section here.</p><h2>2. Two</h2><p>x</p>
<p><strong>Check your work</strong></p><p>Done.</p><p><strong>Clean up</strong></p><p>Nothing to clean up.</p>`);
  assert.equal(g.goal, null);
  assert.match(g.steps[0].html, /not a new section/);
  assert.equal(g.check.source, "label");
  assert.equal(g.nothingToCleanUp, true);
  assert.deepEqual(g.cleanupItems, []);
});

test("a guide with no structure is left as it was", () => {
  const html = "<p>Just some text.</p><ol><li>Do this.</li></ol>";
  const g = parseLabGuide(html);
  assert.equal(g.structured, false);
  assert.equal(g.introHtml.replace(/\n/g, ""), html);
  assert.deepEqual(g.sections, []);
  assert.equal(parseLabGuide(null).structured, false);
});

test("a goal label owns one block; what follows before the first step stays in the flow", () => {
  const g = parseLabGuide("<p><strong>Goal</strong></p><p>Build it.</p><p>Extra intro text.</p><h2>1. A</h2><p>a</p><h2>2. B</h2><p>b</p>");
  assert.equal(htmlText(g.goal.html), "Build it.");
  assert.match(g.introHtml, /Extra intro text/);
});

test("titles, step labels and keys", () => {
  assert.equal(classifyTitle("Clean up"), "cleanup");
  assert.equal(classifyTitle("Clean-up"), "cleanup");
  assert.equal(classifyTitle("If something goes wrong"), "troubleshoot");
  assert.equal(classifyTitle("Where / cost"), "where");
  assert.equal(classifyTitle("Model answer (key parts)"), "answer");
  assert.equal(classifyTitle("3. Deploy the service"), "step");
  assert.equal(stepLabel("Part 1: A bucket, a boundary"), "A bucket, a boundary");
  const g = parseLabGuide("<h2>1. Same</h2><p>a</p><h2>2. Same</h2><p>b</p>");
  assert.deepEqual(g.steps.map((s) => s.key), ["s-same", "s-same-2"]);
});

test("clean-up written as prose gets one tick box", () => {
  assert.deepEqual(cleanupChecklist("<p>Delete the resource group <code>rg-azlab-x</code>.</p>").items.map((i) => i.key), ["c-all"]);
});

test("where it runs and what it costs, from the guide's own words", () => {
  assert.equal(labPlatform("your own AWS account, in AWS CloudShell").cloud, "AWS");
  assert.equal(labPlatform("Cloud Shell (Bash) and the Azure portal").label, "Azure");
  assert.equal(labPlatform("your pca-lab project in the Google Cloud console").label, "Google Cloud");
  assert.equal(labPlatform("A GitHub Codespace in your browser").label, "GitHub Codespaces");
  assert.equal(labPlatform("a local kind cluster on your own computer, or a GitHub Codespace").label, "Your computer or Codespaces");
  assert.equal(labPlatform("the GitHub website, in your browser").label, "GitHub");
  assert.equal(labPlatform("any AI assistant in your web browser: ChatGPT or Claude").label, "In your browser");
  assert.equal(labPlatform("anything", { practice: true }).label, "In your browser");
  assert.equal(labPlatform(""), null);
  assert.equal(labCost("About 15 minutes. Nothing to pay."), "free");
  assert.equal(labCost("The VM costs about $0.02 an hour; delete it at the end."), "small");
  assert.equal(labCost("About 15 minutes."), null);
});

test("clean-up keeps its order: text, list, code, list stay where they were", () => {
  const g = parseLabGuide(`<h2>1. A</h2><p>a</p><h2>2. B</h2><p>b</p><h2>Clean up</h2>
<ul><li>Stop the VM.</li></ul><pre><code>az group delete -n rg</code></pre><ol start="3"><li>Delete the key.</li><li>Delete the key.</li></ol>`);
  assert.deepEqual(g.cleanupParts.map((p) => p.kind), ["list", "html", "list"]);
  assert.match(g.cleanupParts[1].html, /az group delete/);
  assert.equal(g.cleanupParts[2].start, 3);
  assert.deepEqual(g.cleanupItems.map((i) => i.key), ["c-stop-the-vm", "c-delete-the-key", "c-delete-the-key-2"]);
});

test("only the first clean-up section is the checklist; a second one stays as written", () => {
  const g = parseLabGuide(`<h2>1. A</h2><p>a</p><h2>2. B</h2><p>b</p><h2>Clean up</h2><ul><li>Delete it.</li></ul>
<h2>Clean up (optional)</h2><p>Also remove the extra disk.</p>`);
  const cleanups = g.sections.filter((s) => s.kind === "cleanup");
  assert.equal(cleanups.length, 2);
  assert.equal(g.cleanup, cleanups[0]);
  assert.notEqual(cleanups[0].key, cleanups[1].key);
  assert.match(cleanups[1].html, /extra disk/);
  assert.deepEqual(g.cleanupItems.map((i) => i.key), ["c-delete-it"]);
});

test("an h1 or an Introduction heading is not a step", () => {
  const g = parseLabGuide(`<h1>My lab</h1><p>Hello.</p><h2>Introduction</h2><p>Why.</p><h2>1. A</h2><p>a</p><h2>2. B</h2><p>b</p>`);
  assert.deepEqual(g.steps.map((s) => s.label), ["A", "B"]);
  assert.match(g.introHtml + g.sections.map((s) => s.html).join(""), /My lab/);
  assert.equal(g.sections.find((s) => s.title === "Introduction")?.kind, "other");
});

test("nothing to clean up only when nothing at all is asked", () => {
  assert.equal(cleanupChecklist("<p>Nothing to clean up in the cloud, but stop your Codespace.</p>").nothing, false);
  assert.equal(cleanupChecklist("<p>Nothing to clean up.</p>").nothing, true);
});
