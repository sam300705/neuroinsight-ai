FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000 \
    REPORT_FONT_HI=/app/fonts/NotoSansDevanagari-Regular.ttf

WORKDIR /app

COPY pyproject.toml requirements.lock ./
COPY neuroinsight_api ./neuroinsight_api
COPY fonts ./fonts
RUN pip install --no-cache-dir -r requirements.lock && pip install --no-cache-dir --no-deps .

EXPOSE 8000

RUN useradd --create-home app && chown -R app /app
USER app

CMD ["sh", "-c", "uvicorn neuroinsight_api.app:app --host 0.0.0.0 --port ${PORT}"]
