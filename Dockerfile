# Build used by Glama (glama.ai) to inspect the server in its sandbox. Hosts do not use this
# image: the plugin runs the Cassette desktop app's own `cassette-mcp` command.
FROM python:3.13-slim@sha256:168d3a5d10f2152f8e8d77b6843ac82c22a846cfefeef7afdf9aa630404e82a7

WORKDIR /app
COPY . .
RUN pip install --no-cache-dir . \
    && useradd --create-home --uid 1000 cassette

USER cassette

# The retired PyPI entry point: it lists cassette_bridge_status, which says that Cassette's
# tools now come from the Cassette desktop app and how to connect to them.
CMD ["oh-my-cassette"]
