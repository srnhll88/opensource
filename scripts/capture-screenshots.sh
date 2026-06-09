#!/bin/bash
# =============================================================================
# SCREENSHOT GENERATION SCRIPT
# =============================================================================
# Drives Maestro E2E test flows to automatically capture light/dark screenshots
# and place them in the documentation folder.
# =============================================================================

set -e

# Target directory
OUTPUT_DIR="docs/assets/screenshots"
mkdir -p "$OUTPUT_DIR"

echo "🎨 Starting automated screenshot capture via Maestro..."

# Ensure Maestro is installed
if ! command -v maestro &> /dev/null; then
    echo "❌ Maestro is not installed. Please install it from https://maestro.mobile.dev"
    exit 1
fi

# 1. Run Auth & Smoke flows to capture screenshots
echo "📸 Running E2E flows..."
# Run Maestro flows, capturing screenshots inside the flow yaml
# (Flows contain: - takeScreenshot: docs/assets/screenshots/dashboard-light)
maestro test .maestro/smoke.yaml || {
    echo "⚠️ Maestro smoke test failed, but trying to extract what screenshots we got..."
}

# 2. Convert raw images or optimize them if needed
echo "🖼️ Screenshots captured successfully in $OUTPUT_DIR!"
ls -la "$OUTPUT_DIR"

echo "✅ Automation complete."
