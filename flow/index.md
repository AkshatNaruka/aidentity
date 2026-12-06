# The flow: idea to ship, in seven steps

**Short answer:** A rough idea becomes a reviewed change through seven ordered steps: frame, research, spec, tickets, implement, review, retro. Each step names a hosted, graded skill and, where one exists, the higher-graded alternative for the same job.

## The seven steps

| # | Step | Canonical skill | Grade | Tokens | Higher-graded alternative |
|---|------|-----------------|-------|--------|---------------------------|
| 1 | Frame the work | grilling | C | 497 | none |
| 2 | Research the facts | research | C | 199 | none |
| 3 | Write the spec | to-spec | D | 761 | prd-to-tasks |
| 4 | Split into tickets | to-tickets | D | 1,418 | planning-and-task-breakdown |
| 5 | Implement test-first | tdd | C | 887 | incremental-implementation |
| 6 | Review the diff | code-review | D | 1,647 | code-review-and-quality |
| 7 | Retro and hand off | retro | F | 847 | agent-brain |

## 1. Frame the work

Interview the idea until every assumption is a decision.

Most bad code starts as an unstated assumption. Grilling settles the whole frontier of decisions in rounds, before a spec exists.

- Canonical: grilling (grade C, 497 tokens, MIT)
- Install: `npx aidentity add mattpocock/productivity/grilling`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/productivity/grilling/
- Higher-graded alternative: none in the registry
- It's working if:
  - Every assumption is written down as a decision.
  - You disagreed at least once; a session with no pushback settled nothing.
  - The frontier is empty: no branch is left as an unstated assumption.

## 2. Research the facts

Answer the open question from primary sources, in a cited file.

Delegated reading keeps your context clean and leaves a document you can react to, hand to another agent, or throw away.

- Canonical: research (grade C, 199 tokens, MIT)
- Install: `npx aidentity add mattpocock/engineering/research`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/research/
- Higher-graded alternative: none in the registry
- It's working if:
  - Exactly one new Markdown file appears, with a link on every claim.
  - Two links followed at random land on primary sources, not a blog's account.
  - Exactly one background task started; a duplicate is the nesting bug.

## 3. Write the spec

Turn the agreed conversation into a written spec with acceptance.

A spec is the contract the rest of the flow reviews against. If it is not written down, review has nothing to check.

- Canonical: to-spec (grade D, 761 tokens, MIT)
- Install: `npx aidentity add mattpocock/engineering/to-spec`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/to-spec/
- Higher-graded alternative: prd-to-tasks (grade A, 2,088 tokens) — https://akshatnaruka.github.io/aidentity/skills/lukedj78-dev-flow/prd-to-tasks/
- It's working if:
  - The spec states the problem, non-goals, and acceptance checks.
  - Every requirement is testable.
  - The spec links the research file it relies on.

## 4. Split into tickets

Cut the spec into small tickets an agent can finish alone.

Small tickets keep each agent run reviewable and keep a failure local instead of spreading it across the change.

- Canonical: to-tickets (grade D, 1,418 tokens, MIT)
- Install: `npx aidentity add mattpocock/engineering/to-tickets`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/to-tickets/
- Higher-graded alternative: planning-and-task-breakdown (grade B, 2,641 tokens) — https://akshatnaruka.github.io/aidentity/skills/addyosmani/planning-and-task-breakdown/
- Also: prd-to-tasks (grade A) — https://akshatnaruka.github.io/aidentity/skills/lukedj78-dev-flow/prd-to-tasks/
- It's working if:
  - Each ticket can be built and reviewed on its own.
  - Each ticket names files and an acceptance check.
  - No ticket hides a design decision that belongs in the spec.

## 5. Implement test-first

Build each ticket with a failing test before the change.

Red-green-refactor is the only loop that proves the change does what the ticket says. A passing test you wrote after the code proves little.

- Canonical: tdd (grade C, 887 tokens, MIT)
- Install: `npx aidentity add mattpocock/engineering/tdd`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/tdd/
- Higher-graded alternative: incremental-implementation (grade B, 2,377 tokens) — https://akshatnaruka.github.io/aidentity/skills/addyosmani/incremental-implementation/
- It's working if:
  - A test fails before the change and passes after it.
  - The change is the smallest one that passes.
  - Refactors happen with tests green.

## 6. Review the diff

Check the change against the spec and your standards.

Review is where the spec, the tests and the diff meet. It needs the spec, not just the patch.

- Canonical: code-review (grade D, 1,647 tokens, MIT)
- Install: `npx aidentity add mattpocock/engineering/code-review`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/engineering/code-review/
- Higher-graded alternative: code-review-and-quality (grade B, 5,139 tokens) — https://akshatnaruka.github.io/aidentity/skills/addyosmani/code-review-and-quality/
- Also: receiving-code-review (grade B) — https://akshatnaruka.github.io/aidentity/skills/obra-superpowers/receiving-code-review/
- It's working if:
  - Each finding has a trigger, a location, and a consequence.
  - Confirmed findings are separated from open questions.
  - The review states which spec requirements it verified.

## 7. Retro and hand off

Turn the session into repo improvements and a clear handoff.

A session that ends without a note repeats its mistakes. Retro names the repo changes; handoff lets the next agent continue.

- Canonical: retro (grade F, 847 tokens, MIT)
- Install: `npx aidentity add mattpocock/in-progress/retro`
- Page: https://akshatnaruka.github.io/aidentity/skills/mattpocock/in-progress/retro/
- Higher-graded alternative: agent-brain (grade A, 2,267 tokens) — https://akshatnaruka.github.io/aidentity/skills/aidentity/agent-brain/
- It's working if:
  - The retro names concrete repo improvements, not generalities.
  - A handoff file lets another agent continue without asking.
  - No assumption from the session is left unstated.

## FAQ

### What is Aidentity's flow?

An ordered path from a rough idea to a reviewed change: frame, research, spec, tickets, implement, review, retro. Each step names a hosted, graded skill and, where one exists, a higher-graded alternative from another source.
### Is this the aihero.dev flow?

It covers the same idea to ship spine. Aidentity adds a measured grade, token cost, licence and install command to each step, and does not hide a low grade: the canonical skill and the higher-graded alternative are shown side by side.
### Do the steps run automatically?

No. Each step is a guide plus an install command you run yourself. Aidentity does not launch agents, install files, or certify outcomes.

Source: https://akshatnaruka.github.io/aidentity/flow/
