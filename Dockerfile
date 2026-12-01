# Build used by Glama (glama.ai) to inspect the server in its sandbox. Hosts do not
# use this image: they run `uvx oh-my-cassette==X.Y.Z` directly.
FROM python:3.14-slim@sha256:f57c4c23b985d95deea5bc5249e2f9c8a512b4cc9d5d3fd31900cbd2f5f0a604

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY . .
RUN pip install --no-cache-dir . \
    && useradd --create-home --uid 1000 cassette

USER cassette

# The bridge starts without a reachable service and lists cassette_bridge_status,
# which reports why it is not connected. ffmpeg prepares local video before upload.
CMD ["oh-my-cassette"]
