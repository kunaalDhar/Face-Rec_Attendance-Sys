# Python Face Service

## Setup

```bash
cd python-face-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Endpoints

- GET `/health`
- POST `/face/enroll`
- POST `/face/verify`



to use 
uvicorn app.main:app --reload --port 8000
and npm install



PS E:\faceRecog_project\frontend> uvicorn app.main:app --reload --port 8000
very impo to use this 
