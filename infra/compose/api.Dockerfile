FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/workspace/apps/api
WORKDIR /workspace/apps/api

RUN pip install --no-cache-dir uv

COPY apps/api /workspace/apps/api

RUN uv sync

EXPOSE 8000

CMD ["sh", "-lc", "uv run alembic upgrade head && uv run python -m app.seed && uv run uvicorn app.main:app --host 0.0.0.0 --port 8000"]
