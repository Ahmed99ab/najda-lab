#!/usr/bin/env bash
# Decide whether the freshly built site may replace the published journeys/ directory.
# Usage (repo root): publish-guard.sh   (expects journeys-new/ from the build, journeys/ currently published)
# Exit 0 = journeys/ now holds the new site (or was left untouched when the build was refused); the caller commits whatever changed.
set -eu
if [ -f journeys-new/data/summary.json ] && [ -f journeys-new/index.html ]; then rm -rf journeys && mv journeys-new journeys; echo "PUBLISHED new build"; else rm -rf journeys-new; echo "KEPT last known good dashboard (build refused or failed)"; fi
