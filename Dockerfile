# Build used by Glama (glama.ai) to inspect the server in its sandbox. Hosts do not use this
# image: the plugin runs the Cassette desktop app's own `cassette-mcp` command.
FROM python:3.13-slim@sha256:cf50a4f6ac4f026458b08d5222023d700ac806410dff5e9ca8728fa44f2b850f

WORKDIR /app
COPY . .
RUN pip install --no-cache-dir . \
    && useradd --create-home --uid 1000 cassette

USER cassette

# The retired PyPI entry point: it lists cassette_bridge_status, which says that Cassette's
# tools now come from the Cassette desktop app and how to connect to them.
CMD ["oh-my-cassette"]
