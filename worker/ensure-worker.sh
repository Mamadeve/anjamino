#!/usr/bin/env bash
set -u
cd /home/hatch/workspace/anjamino/worker
if pgrep -f "[.]venv/bin/python runner[.]py" >/dev/null; then
  echo "anjamino worker already running"
  exit 0
fi
nohup /home/hatch/workspace/anjamino/worker/.venv/bin/python runner.py >> worker.log 2>&1 &
echo "anjamino worker started pid $!"
