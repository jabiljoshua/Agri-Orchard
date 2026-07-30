FROM python:3.11-slim

WORKDIR /app

COPY shared/ /app/shared/
COPY frontend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY frontend/ .

EXPOSE 8501

CMD ["python", "-m", "uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8501"]
