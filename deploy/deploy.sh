#!/usr/bin/env bash
# Deploys one image tag with Docker Compose and rolls back if it is not healthy.
#
# Usage:   DOCKERHUB_USERNAME=<user> deploy/deploy.sh <tag>
# State:   deploy/.deployed_tag holds the tag that is currently running.
# Exit:    0 - new version is healthy; 1 - deploy failed (rolled back if possible).
set -euo pipefail

NEW_TAG="${1:?usage: deploy.sh <tag>}"
: "${DOCKERHUB_USERNAME:?DOCKERHUB_USERNAME is not set}"
WAIT_TIMEOUT="${DEPLOY_WAIT_TIMEOUT:-60}"

cd "$(dirname "$0")/.."
STATE_FILE="deploy/.deployed_tag"
PREV_TAG="$(cat "$STATE_FILE" 2>/dev/null || true)"

log() { echo "[deploy $(date '+%H:%M:%S')] $*"; }

# Runs docker compose with a given image tag (compose.yaml reads ${TAG}).
compose_with() {
  local tag="$1"
  shift
  TAG="$tag" docker compose "$@"
}

start() {
  compose_with "$1" up -d --no-build --wait --wait-timeout "$WAIT_TIMEOUT"
}

log "running: ${PREV_TAG:-none}, deploying: $NEW_TAG"

# Tags are commit SHAs and never change, so an image already on disk is reused.
if ! compose_with "$NEW_TAG" pull --policy missing; then
  log "FAILED: cannot pull $NEW_TAG, the running version was not touched"
  exit 1
fi

if start "$NEW_TAG"; then
  echo "$NEW_TAG" > "$STATE_FILE"
  log "OK: $NEW_TAG is healthy"
  exit 0
fi

log "FAILED: $NEW_TAG is not healthy (waited up to ${WAIT_TIMEOUT}s)"
compose_with "$NEW_TAG" logs --tail 20 web || true

if [ -z "$PREV_TAG" ] || [ "$PREV_TAG" = "$NEW_TAG" ]; then
  log "no previous version to roll back to"
  exit 1
fi

log "rolling back to $PREV_TAG"
if start "$PREV_TAG"; then
  log "rollback OK: $PREV_TAG is healthy again"
else
  log "rollback FAILED: $PREV_TAG is not healthy either"
fi
exit 1
