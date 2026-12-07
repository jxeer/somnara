#!/usr/bin/env bash
# Somnara secret scanner. Used as the pre-commit hook and as the
# `npm run scan-secrets` script.
#
# Exits non-zero if any common API key / token pattern is found in the
# staged diff (or, with --all, in the working tree).
set -e

mode="${1:-staged}"

PATTERNS=(
  'AIza[0-9A-Za-z_\-]{35}'           # Google / Firebase API keys
  'sk-[0-9A-Za-z]{20,}'              # OpenAI
  'ghp_[0-9A-Za-z]{30,}'             # GitHub PAT (classic)
  'gho_[0-9A-Za-z]{30,}'             # GitHub OAuth
  'github_pat_[0-9A-Za-z_]{60,}'     # GitHub fine-grained PAT
  'xox[baprs]-[0-9A-Za-z\-]{10,}'    # Slack tokens
  'AKIA[0-9A-Z]{16}'                 # AWS access key ID
  '-----BEGIN [A-Z ]*PRIVATE KEY-----' # PEM private keys
)

# Files that are allowed to contain placeholder secret-shaped strings
EXCLUDE_REGEX='(\.env\.example|firebase-config\.example\.json|README|\.md$)'

if [ "$mode" = "staged" ]; then
  FILES=$(git diff --cached --name-only --diff-filter=ACM | grep -Ev "$EXCLUDE_REGEX" || true)
elif [ "$mode" = "--all" ]; then
  FILES=$(git ls-files | grep -Ev "$EXCLUDE_REGEX" || true)
else
  echo "Usage: $0 [staged|--all]" >&2
  exit 2
fi

if [ -z "$FILES" ]; then
  exit 0
fi

violations=0
for file in $FILES; do
  if [ ! -f "$file" ]; then continue; fi
  for pat in "${PATTERNS[@]}"; do
    # The PEM pattern starts with "--" which grep parses as a flag prefix.
    # Use `-e` to force it to be treated as a pattern.
    if grep -qE -e "$pat" "$file"; then
      echo "::error file=$file:: potential secret matches pattern: $pat"
      violations=$((violations + 1))
    fi
  done
done

if [ "$violations" -gt 0 ]; then
  echo ""
  echo "scan-secrets: $violations potential secret(s) detected. Commit aborted."
  exit 1
fi

exit 0
