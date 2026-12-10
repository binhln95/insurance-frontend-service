#!/usr/bin/env bash
# Deploys a built site (dist/) to an Amplify Hosting branch without a Git connection ("manual deploy"),
# and sets the app's rewrite rules. Used by .github/workflows/ci-cd.yml; also works from a laptop:
#
#   npm run build && AWS_REGION=ap-northeast-1 AMPLIFY_APP_ID=d2a2g9l8y6i7dt deploy/amplify-deploy.sh
#
# Environment:
#   AMPLIFY_APP_ID        required
#   AWS_REGION            required (region of the Amplify app)
#   AMPLIFY_BRANCH        default: main
#   BACKEND_GRAPHQL_URL   optional. An https:// URL of the GraphQL gateway: /graphql on the site is proxied
#                         to it. Amplify refuses http:// targets, so an http:// value is ignored with a warning.
#   BACKEND_URL_SSM_PARAMETER  optional, used when BACKEND_GRAPHQL_URL is empty: SSM parameter holding the
#                         gateway's public base URL (written by insurance-platform-infrastructure, e.g.
#                         /insurance/dev/platform/public-url). "/graphql" is appended to it.
#   BACKEND_SSM_REGION    region of that parameter (default: AWS_REGION)
#   DIST_DIR              default: dist
set -euo pipefail

: "${AMPLIFY_APP_ID:?AMPLIFY_APP_ID is required}"
: "${AWS_REGION:?AWS_REGION is required}"
BRANCH="${AMPLIFY_BRANCH:-main}"
DIST_DIR="${DIST_DIR:-dist}"
HERE="$(cd "$(dirname "$0")" && pwd)"

[[ -f "$DIST_DIR/index.html" ]] || { echo "No $DIST_DIR/index.html: run npm run build first." >&2; exit 1; }

# --- Rewrite rules: optional /graphql proxy first, then the SPA fallback from amplify-custom-rules.json ---
rules="$(cat "$HERE/amplify-custom-rules.json")"
backend="${BACKEND_GRAPHQL_URL:-}"
if [[ -z "$backend" && -n "${BACKEND_URL_SSM_PARAMETER:-}" ]]; then
  base_url="$(aws ssm get-parameter --region "${BACKEND_SSM_REGION:-$AWS_REGION}" \
    --name "$BACKEND_URL_SSM_PARAMETER" --query 'Parameter.Value' --output text)"
  backend="${base_url%/}/graphql"
  echo "Backend from SSM $BACKEND_URL_SSM_PARAMETER: $backend"
fi
if [[ "$backend" == https://* ]]; then
  echo "Proxying /graphql to $backend"
  rules="$(jq --arg target "$backend" '[{source: "/graphql", target: $target, status: "200"}] + .' <<<"$rules")"
elif [[ -n "$backend" ]]; then
  echo "::warning::BACKEND_GRAPHQL_URL must be https:// (Amplify cannot proxy to http://). /graphql is not proxied."
else
  echo "::warning::BACKEND_GRAPHQL_URL is not set: /graphql is not proxied, so sign-in will not work."
fi
aws amplify update-app --app-id "$AMPLIFY_APP_ID" --custom-rules "$rules" --query 'app.appId' --output text >/dev/null
echo "Rewrite rules updated."

# --- Upload and deploy ---
zip_file="$(mktemp -d)/site.zip"
(cd "$DIST_DIR" && zip -qr "$zip_file" .)

read -r job_id upload_url < <(
  aws amplify create-deployment --app-id "$AMPLIFY_APP_ID" --branch-name "$BRANCH" \
    --query '[jobId, zipUploadUrl]' --output text
)
curl --fail --silent --show-error -X PUT -H 'Content-Type: application/zip' --data-binary "@$zip_file" "$upload_url"
aws amplify start-deployment --app-id "$AMPLIFY_APP_ID" --branch-name "$BRANCH" --job-id "$job_id" >/dev/null
echo "Deployment job $job_id started."

status=PENDING
for _ in $(seq 1 60); do
  status="$(aws amplify get-job --app-id "$AMPLIFY_APP_ID" --branch-name "$BRANCH" --job-id "$job_id" \
    --query 'job.summary.status' --output text)"
  [[ "$status" == PENDING || "$status" == RUNNING ]] || break
  sleep 5
done

domain="$(aws amplify get-app --app-id "$AMPLIFY_APP_ID" --query 'app.defaultDomain' --output text)"
url="https://${BRANCH}.${domain}"
echo "Job $job_id: $status"
[[ "$status" == SUCCEED ]] || { echo "Deployment did not succeed." >&2; exit 1; }

# --- Smoke test: the page and a client-side route are served ---
for path in / /login; do
  code="$(curl -s -o /dev/null -w '%{http_code}' "$url$path")"
  echo "GET $path -> $code"
  [[ "$code" == 200 ]] || { echo "Smoke test failed for $path" >&2; exit 1; }
done

echo "Deployed: $url"

# GitHub Actions: step output (environment URL) and a summary at the top of the run page.
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "url=$url" >>"$GITHUB_OUTPUT"
fi
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    echo "### Deployed to Amplify"
    echo ""
    echo "| | |"
    echo "|---|---|"
    echo "| Site | $url |"
    echo "| Commit | \`${GITHUB_SHA:-unknown}\` |"
    echo "| Amplify job | $job_id ($status) |"
    echo "| /graphql proxied to | ${backend:-not proxied} |"
  } >>"$GITHUB_STEP_SUMMARY"
fi
exit 0
