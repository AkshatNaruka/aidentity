module.exports = function homePage({ registry, catalog, tasks, topSkills, licensePct, reportUrl, sourceCount, esc, command }) {
  const taskLinks = tasks
    .map((task) => `<a href="tasks/${task.slug}/index.html">${esc(task.name)}</a>`)
    .join("");

  const rows = topSkills
    .map((skill, index) => {
      const description = String(skill.description || "")
        .replace(/\s*[—–]\s*/g, ", ")
        .replace(/\s+/g, " ")
        .trim();
      const short = description.match(/^(.{20,160}?[.!?])(?:\s|$)/)?.[1] || description.slice(0, 160);
      const grade = skill.quality.grade;
      return `<a class="skill-row" href="skills/${esc(skill.id)}/index.html">
<span class="skill-rank">${String(index + 1).padStart(2, "0")}</span>
<span class="skill-main"><strong>${esc(skill.name)}</strong><small>${esc(short)}</small></span>
<span class="skill-source">${esc(skill.source.repo)}</span>
<span class="skill-grade grade-${esc(grade)}">${esc(grade)}</span>
<span class="skill-tokens">${skill.tokens.toLocaleString("en-US")} tok</span>
<span class="skill-arrow" aria-hidden="true">→</span>
</a>`;
    })
    .join("");

  return `<section class="home-hero" data-enter><div class="wrap">
<p class="product-eyebrow"><span class="availability-dot" aria-hidden="true"></span> The AI agent skill directory</p>
<h1>Find the right skill<br><em>for your task.</em></h1>
<p class="product-lead">${registry.total} skills and ${catalog.total} resources from ${sourceCount} open sources. Search by job, compare grades and token cost, install in one command.</p>
<label class="home-search-label" for="home-query">What do you need to do?</label>
<form class="home-search" action="library/index.html" role="search">
<span aria-hidden="true">⌕</span>
<input id="home-query" name="q" type="search" placeholder="Search skills, tasks, or sources..." autocomplete="off">
<button class="btn btn-primary" type="submit">Search resources</button>
</form>
<div class="home-tasks"><span>Start with a task</span>${taskLinks}<a href="tasks/index.html">All tasks →</a></div>
<div class="home-more"><span>More</span><a href="agents/index.html">By agent</a><a href="formats/index.html">By format</a><a href="topics/index.html">By topic</a><a href="leaderboard/index.html">Leaderboard</a><a href="badges/index.html">Badges</a><a href="powers/fix-a-bug/index.html">Task guides</a></div>
<p class="home-grader">Already wrote a skill? <a href="check/index.html">Grade its SKILL.md free →</a></p>
</div></section>

<section class="home-stats"><div class="wrap">
<div><strong>${registry.total}</strong> skills indexed</div>
<div><strong>${registry.distributable}</strong> hosted & installable</div>
<div><strong>${registry.by_grade.A}</strong> A-grade skills</div>
<div><strong>${sourceCount}</strong> attributed sources</div>
</div></section>

<section class="home-skills"><div class="wrap">
<div class="home-section-head"><div><p class="product-eyebrow">The shortlist</p><h2>A-grade skills, cheapest first.</h2></div><a href="library/index.html">Browse all ${registry.total} skills →</a></div>
<div class="skill-list">${rows}</div>
<p class="home-note">Grades measure structural completeness, not task accuracy. Only ${licensePct}% of scanned skills declare a licence. A passing scan is evidence, not a runtime safety guarantee. Index-only entries are never presented as installable. <a href="${reportUrl}">Read the State of Agent Skills report →</a></p>
</div></section>

<section class="home-how"><div class="wrap">
<h2>Three steps.</h2>
<ol>
<li><span class="home-step">01</span><h3>Search by task</h3><p>Start with the job, not the tool. Every task page lists graded skills you can compare.</p></li>
<li><span class="home-step">02</span><h3>Read the receipt</h3><p>See the grade, token cost, licence, source, and static scan before you install anything.</p></li>
<li><span class="home-step">03</span><h3>Install in one command</h3><p>Preview with <code>--dry-run</code>, then install into Claude Code, Cursor, Codex, Gemini CLI, OpenCode, or Copilot.</p></li>
</ol>
</div></section>

<section class="home-cta"><div class="wrap">
<div><p class="product-eyebrow">One catalog, every agent</p><h2>Use it from your agent.</h2><p>The same directory through the CLI and MCP server. No account, no lock-in.</p><a class="product-text-link" href="for-agents/index.html">Connect your agent →</a></div>
<div><p class="terminal-label">Preview an install</p>${command("npx aidentity add supabase/supabase-postgres-best-practices --agent claude --dry-run")}</div>
</div></section>`;
};
