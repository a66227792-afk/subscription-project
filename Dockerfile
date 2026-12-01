FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1

WORKDIR /src/backend

COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY backend /src/backend
COPY frontend /src/frontend

ENTRYPOINT ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]