/**
 * Static page at /check/ — the free, local SKILL.md grader.
 *
 * The page itself is plain HTML; grading runs in the browser from the shared
 * quality-core.js and badge.js modules, so nothing is uploaded and the grade
 * matches `npx aidentity check`.
 */

const { SIGNAL_LABELS } = require("../../scripts/lib/quality-core");

module.exports = function buildCheck(ctx) {
  const { SITE, layout, write, esc, schema } = ctx;
  const site = String(SITE).replace(/\/$/, "");
  const url = `${site}/check/`;

  const signalRows = Object.entries(SIGNAL_LABELS)
    .map(
      ([key, label]) =>
        `<tr><td class="mono">${esc(key)}</td><td>${esc(label)}</td></tr>`
    )
    .join("\n");

  const faqs = [
    {
      q: "Does the grader upload my SKILL.md?",
      a: "No. The twelve-signal rubric runs in your browser and the text is never sent to a server. The CLI runs locally for the same reason.",
    },
    {
      q: "What do the twelve signals measure?",
      a: "They measure structure: a name, a specific description, a trigger, steps, examples, verification, failure modes, a context budget, progressive disclosure, and a license. They do not measure whether the skill produces a correct result.",
    },
    {
      q: "Why did my skill get a low grade?",
      a: "The most common gaps are a missing trigger sentence, no numbered steps, no example, no verification step, no failure modes, and no license. The result lists each missing signal so you can fix the cheapest one first.",
    },
    {
      q: "Can I grade a whole project?",
      a: "Use the CLI check against a directory or a skills.lock file, or run the composite GitHub Action. The action can fail a job when a grade or token budget is below the threshold you set.",
    },
    {
      q: "Is a high grade a safety guarantee?",
      a: "No. The grader does not execute the skill or scan for malicious content. Read the instructions and any scripts, check the license, and run untrusted skills in a branch or container.",
    },
  ];

  const body = `<section class="utility-hero"><div class="wrap">
<p class="product-eyebrow">Skill grader / Free and local</p>
<h1>Grade any SKILL.md<br>in five seconds.</h1>
<p class="product-lead"><strong>Is your agent skill well-formed?</strong> Paste a <code>SKILL.md</code> and get the same twelve-signal grade, context cost and badge that <code>npx aidentity check</code> produces. Grading runs in your browser. Nothing is uploaded, executed or scanned, and no account is needed.</p>
</div></section>

<section class="utility-section"><div class="wrap">
<form id="grader-form" class="check-layout" novalidate>
  <div class="ui-panel">
    <label class="ui-label" for="grader-input">SKILL.md</label>
    <textarea id="grader-input" class="ui-input check-textarea" spellcheck="false" autocomplete="off" placeholder="---&#10;name: my-skill&#10;description: Use this skill when ...&#10;license: MIT&#10;---&#10;&#10;## Steps&#10;1. ..."></textarea>
    <div class="ui-actions">
      <button type="submit" class="btn btn-primary">Grade this skill</button>
      <button type="button" id="grader-example" class="btn btn-secondary">Load example</button>
      <button type="button" id="grader-clear" class="btn btn-secondary">Clear</button>
      <label class="ui-field" for="grader-folder">Folder name (optional)
        <input id="grader-folder" class="ui-input" type="text" inputmode="text" autocomplete="off" placeholder="my-skill">
      </label>
    </div>
    <p class="ui-note">The folder name is checked against the skill name only when you provide it. A pasted file has no directory, so companion folders such as <code>references/</code> are inferred from links in the body.</p>
  </div>

  <aside class="ui-panel grader-result" id="grader-result" aria-live="polite">
    <p class="grader-empty">Paste a SKILL.md and choose Grade. Results appear here.</p>
  </aside>
</form>
<p class="section-note">A structural grade measures completeness, not correctness or safety. It cannot tell you whether the skill produces a good result, and it does not replace reading the file.</p>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>What the twelve signals mean</h2>
<p>Each hosted skill in the directory is scored against the same twelve deterministic checks. Two runs on the same bytes always produce the same grade: 11–12 is A, 10 is B, 8–9 is C, 6–7 is D, and 0–5 is F.</p>
<div class="table-scroll"><table class="table">
<thead><tr><th>Signal</th><th>What it checks</th></tr></thead>
<tbody>
${signalRows}
</tbody></table></div>
<h2>Why a web grader</h2>
<p>The CLI stays the source of truth: <code>npx aidentity check ./path/to/SKILL.md</code> grades a local file or directory and prints the same signals. This page exists so a publisher can check a skill before opening a pull request, and so a reader can see the rubric without installing anything.</p>
<p class="section-note">Limits: no security scan is run here, hidden Unicode and command patterns are not detected, and the result is not a task-quality benchmark. For the scanned, hosted version see the <a href="../library/index.html">library</a> and the <a href="../leaderboard/index.html">quality leaderboard</a>.</p>
</div></section>

<section class="utility-section"><div class="wrap trust-content">
<h2>Frequently asked questions</h2>
${faqs.map((item) => `<h3>${esc(item.q)}</h3><p>${esc(item.a)}</p>`).join("\n")}
</div></section>

<script src="../assets/quality-core.js" defer></script>
<script src="../assets/badge.js" defer></script>
<script src="../assets/check.js" defer></script>`;

  write(
    "check/index.html",
    layout({
      title: "Grade a SKILL.md — free agent skill checker",
      description:
        "Paste a SKILL.md and get an A–F structural grade, missing signals, token cost and a badge. Runs locally in your browser. The same twelve-signal rubric as npx aidentity check.",
      depth: 1,
      body,
      page: "check",
      canonical: url,
      jsonld: schema.articleFaq
        ? schema.articleFaq({
            headline: "Grade a SKILL.md — free agent skill checker",
            description:
              "A free, local twelve-signal grader for AI agent skills, with the same rubric as the Aidentity CLI.",
            url,
            breadcrumbs: [
              { name: "Home", url: `${site}/` },
              { name: "Skill grader", url },
            ],
            items: faqs,
            keywords: ["SKILL.md validator", "agent skill grader", "Claude skill checker"],
            about: "Structural quality scoring for AI agent skills",
          })
        : undefined,
    })
  );
};
