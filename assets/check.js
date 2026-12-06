/**
 * Browser skill grader for /check/.
 *
 * Grades a pasted SKILL.md with the shared rubric in quality-core.js and renders
 * a badge with the shared badge.js. No network, no upload, no execution: the
 * file never leaves the page.
 */
(function () {
  "use strict";

  var Q = window.AidentityQuality;
  var B = window.AidentityBadge;
  var form = document.getElementById("grader-form");
  if (!Q || !B || !form) return;

  var input = document.getElementById("grader-input");
  var folder = document.getElementById("grader-folder");
  var result = document.getElementById("grader-result");
  var exampleButton = document.getElementById("grader-example");
  var clearButton = document.getElementById("grader-clear");

  var EXAMPLE = [
    "---",
    "name: postgres-migrations",
    'description: Use this skill when you need to plan, write or review PostgreSQL schema migrations, including adding indexes, backfilling data and rolling back safely.',
    "license: MIT",
    "---",
    "",
    "## When to use this skill",
    "",
    "Use this before changing a table that already holds production rows.",
    "",
    "## Steps",
    "",
    "1. Inspect the current schema and row counts.",
    "2. Write the migration as a forward and a rollback step.",
    "3. Run it against a copy of production data.",
    "",
    "```sql",
    "ALTER TABLE orders ADD COLUMN status text NOT NULL DEFAULT 'open';",
    "```",
    "",
    "## Verification",
    "",
    "Check that the expected output matches after the migration and run the test suite.",
    "Confirm the rollback restores the previous schema.",
    "",
    "## Edge cases",
    "",
    "Large tables can lock: consider `CREATE INDEX CONCURRENTLY`. A failed backfill should be resumable. Common pitfalls include a missing default value.",
  ].join("\n");

  function gradeClass(grade) {
    if (grade === "A" || grade === "B") return "ok";
    if (grade === "F") return "bad";
    return "warn";
  }

  function formatTokens(n) {
    if (!Number.isFinite(n) || n <= 0) return "0";
    return n.toLocaleString("en-US");
  }

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function render(raw) {
    var dirName = folder && folder.value.trim() ? folder.value.trim() : null;
    var report = Q.gradeText(raw, { dirName: dirName });
    var badgeSvg = B.renderBadge({ grade: report.grade, tokens: report.context.total_tokens });

    result.innerHTML = "";

    var head = element("div", "grader-grade");
    head.appendChild(element("span", "g grade-" + gradeClass(report.grade), report.grade));
    head.appendChild(element("span", "grader-score", report.score + " / " + Q.SIGNAL_KEYS.length + " signals"));
    result.appendChild(head);

    var meta = element("div", "grader-meta");
    meta.appendChild(element("span", null, "always " + formatTokens(report.context.always_tokens) + " tok"));
    meta.appendChild(element("span", null, "on use " + formatTokens(report.context.body_tokens) + " tok"));
    meta.appendChild(element("span", null, "total " + formatTokens(report.context.total_tokens) + " tok"));
    result.appendChild(meta);

    var list = element("ul", "grader-signals");
    Q.SIGNAL_KEYS.forEach(function (key) {
      var passed = report.signals.indexOf(key) !== -1;
      var li = element("li", passed ? "pass" : "fail");
      li.appendChild(element("span", "mark", passed ? "✓" : "✗"));
      li.appendChild(element("span", null, Q.SIGNAL_LABELS[key]));
      list.appendChild(li);
    });
    result.appendChild(list);

    var badgeBox = element("div", "grader-badge");
    badgeBox.innerHTML = badgeSvg;
    result.appendChild(badgeBox);

    var controls = element("div", "grader-controls");
    var download = element("button", "btn btn-secondary", "Download badge SVG");
    download.type = "button";
    download.addEventListener("click", function () {
      downloadText(badgeSvg, "aidentity-badge.svg", "image/svg+xml");
    });
    var copy = element("button", "btn btn-secondary", "Copy badge SVG");
    copy.type = "button";
    copy.addEventListener("click", function () {
      copyText(badgeSvg, copy);
    });
    controls.appendChild(download);
    controls.appendChild(copy);
    result.appendChild(controls);

    result.appendChild(
      element(
        "p",
        "grader-note",
        "Structural grade only. No security scan, no execution. Folder match is checked only when you provide a folder name."
      )
    );
  }

  function downloadText(text, filename, type) {
    var blob = new Blob([text], { type: type });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(link.href);
    }, 1000);
  }

  function copyText(text, button) {
    var done = function () {
      var original = button.textContent;
      button.textContent = "Copied";
      setTimeout(function () {
        button.textContent = original;
      }, 1400);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {});
    }
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!input.value.trim()) {
      result.innerHTML = "";
      result.appendChild(element("p", "grader-empty", "Paste a SKILL.md first."));
      return;
    }
    render(input.value);
  });

  if (exampleButton) {
    exampleButton.addEventListener("click", function () {
      input.value = EXAMPLE;
      render(EXAMPLE);
      input.focus();
    });
  }

  if (clearButton) {
    clearButton.addEventListener("click", function () {
      input.value = "";
      if (folder) folder.value = "";
      result.innerHTML = "";
      result.appendChild(element("p", "grader-empty", "Paste a SKILL.md and choose Grade. Results appear here."));
      input.focus();
    });
  }
})();
