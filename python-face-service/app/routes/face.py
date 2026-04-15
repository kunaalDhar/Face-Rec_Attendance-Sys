from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.recognizer import decode_image, extract_embedding, cosine_similarity

router = APIRouter()


class EnrollRequest(BaseModel):
    images: list[str]


class VerifyRequest(BaseModel):
    image: str
    stored_embeddings: list[list[float]]


@router.post("/enroll")
def enroll_face(payload: EnrollRequest):
    if len(payload.images) < 3:
        raise HTTPException(status_code=400, detail="At least 3 images are required")

    embeddings = []
    try:
        for encoded in payload.images:
            frame = decode_image(encoded)
            embeddings.append(extract_embedding(frame))
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err

    return {"embeddings": embeddings, "sample_count": len(embeddings)}


@router.post("/verify")
def verify_face(payload: VerifyRequest):
    if not payload.stored_embeddings:
        raise HTTPException(status_code=400, detail="No stored embeddings provided")

    try:
        frame = decode_image(payload.image)
        probe = extract_embedding(frame)
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err)) from err

    scores = [cosine_similarity(probe, emb) for emb in payload.stored_embeddings]
    best = max(scores)

    return {
        "matched": best >= 0.86,
        "confidence": round(best, 4),
    }
