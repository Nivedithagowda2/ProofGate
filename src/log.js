// Record session metadata explicitly. No chat or account scraping.
const fs = require("node:fs");
const [stage, task, model, effort, why, outcome, commit, tokens, duration] =
  process.argv.slice(2);
if (
  ![
    "Understand",
    "Plan",
    "Build",
    "Test",
    "Review",
    "Document",
    "Ship",
    "Automate",
  ].includes(stage) ||
  !outcome
)
  throw Error(
    "Provide stage task model effort rationale outcome [commit] [tokens] [duration]",
  );
fs.appendFileSync(
  "evidence/tasks.jsonl",
  JSON.stringify({
    recorded: new Date().toISOString(),
    stage,
    task,
    model,
    effort,
    why,
    outcome,
    commit: commit || null,
    tokens: tokens || null,
    duration: duration || null,
  }) + "\n",
);
