#!/bin/sh
set -eu

SIM_JAR="/opt/imdad-sim/imdad-sim.jar"
SIM_PORT="8314"
SIM_URL="http://127.0.0.1:${SIM_PORT}"
SIM_PID=""

cleanup() {
    if [ -n "$SIM_PID" ] && kill -0 "$SIM_PID" 2>/dev/null; then
        kill "$SIM_PID" 2>/dev/null || true
        wait "$SIM_PID" 2>/dev/null || true
    fi
}
trap cleanup INT TERM EXIT

java -ea -Xmx256m -jar "$SIM_JAR" --port "$SIM_PORT" &
SIM_PID=$!

echo "Waiting for Imdad SE314 Java simulation on ${SIM_URL}..."
i=0
while [ "$i" -lt 60 ]; do
    if ! kill -0 "$SIM_PID" 2>/dev/null; then
        echo "Java simulation exited early." >&2
        exit 1
    fi
    if python -c "import urllib.request; urllib.request.urlopen('${SIM_URL}/sim/v1/health', timeout=1).read()" >/dev/null 2>&1; then
        echo "Java simulation is ready."
        break
    fi
    i=$((i + 1))
    sleep 0.5
done

export IMDAD_SIM_PROXY_URL="$SIM_URL"
exec python run.py --live --host 0.0.0.0 --port 8000
