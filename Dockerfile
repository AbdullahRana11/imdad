FROM maven:3.9.9-eclipse-temurin-21 AS sim-build
WORKDIR /build/semester
COPY semester/pom.xml ./pom.xml
COPY semester/src ./src
RUN mvn -B -DskipTests package

FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    IMDAD_DB_PATH=/data/imdad.sqlite3 \
    IMDAD_SIM_PROXY_URL=http://127.0.0.1:8314

RUN apt-get update \
    && apt-get install -y --no-install-recommends openjdk-21-jre-headless \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt httpx==0.29.0 piper-tts==1.4.1
ADD https://huggingface.co/rhasspy/piper-voices/resolve/613b6e5ad36ddca4e70e171957291483dc244d9f/ur/ur_PK/fasih/medium/ur_PK-fasih-medium.onnx /opt/imdad-tts/ur_PK-fasih-medium.onnx
ADD https://huggingface.co/rhasspy/piper-voices/resolve/613b6e5ad36ddca4e70e171957291483dc244d9f/ur/ur_PK/fasih/medium/ur_PK-fasih-medium.onnx.json /opt/imdad-tts/ur_PK-fasih-medium.onnx.json
ENV IMDAD_URDU_VOICE=/opt/imdad-tts/ur_PK-fasih-medium.onnx

ADD https://huggingface.co/rhasspy/piper-voices/resolve/613b6e5ad36ddca4e70e171957291483dc244d9f/en/en_US/lessac/low/en_US-lessac-low.onnx /opt/imdad-tts/en_US-lessac-low.onnx
ADD https://huggingface.co/rhasspy/piper-voices/resolve/613b6e5ad36ddca4e70e171957291483dc244d9f/en/en_US/lessac/low/en_US-lessac-low.onnx.json /opt/imdad-tts/en_US-lessac-low.onnx.json
ENV IMDAD_ENGLISH_VOICE=/opt/imdad-tts/en_US-lessac-low.onnx

COPY --from=sim-build /build/semester/target/imdad-sim.jar /opt/imdad-sim/imdad-sim.jar
COPY run.py location_support.py ./
COPY backend ./backend
COPY mock ./mock
COPY web ./web
COPY deploy/space/start.sh /app/start.sh
RUN chmod +x /app/start.sh && mkdir -p /data

EXPOSE 8000
VOLUME ["/data"]

CMD ["/app/start.sh"]
