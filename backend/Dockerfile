FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Run DB seeding on container startup and launch API
EXPOSE 8000
CMD python -m backend.scripts.seed_data && uvicorn backend.main:app --host 0.0.0.0 --port 8000
