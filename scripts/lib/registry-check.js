/**
 * Compare a freshly built registry with the checked-in file.
 *
 * `generated_at` records the last generation, not a content change. Comparing
 * it directly makes the check fail every day even when nothing else moved.
 */

function serialize(registry) {
  return JSON.stringify(registry, null, 2) + "\n";
}

function matchesIgnoringGeneratedAt(currentText, registry) {
  if (!currentText) return false;
  try {
    const current = JSON.parse(currentText);
    return currentText === serialize({ ...registry, generated_at: current.generated_at });
  } catch {
    return false;
  }
}

module.exports = { serialize, matchesIgnoringGeneratedAt };
