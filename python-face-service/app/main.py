from fastapi import FastAPI
from app.routes.face import router as face_router

app = FastAPI(title="Face Recognition Service")

@app.get("/health")
def health():
    return {"status": "ok"}

app.include_router(face_router, prefix="/face", tags=["face"])
