FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1
WORKDIR /workspace/apps/worker

RUN pip install --no-cache-dir uv

COPY apps/worker /workspace/apps/worker

RUN uv sync

CMD ["sh", "-lc", "uv run python main.py"]
