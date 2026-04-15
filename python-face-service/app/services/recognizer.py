import base64
import cv2
import numpy as np

CASCADE_PATH = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
face_cascade = cv2.CascadeClassifier(CASCADE_PATH)


def decode_image(base64_image: str) -> np.ndarray:
    raw = base64.b64decode(base64_image)
    arr = np.frombuffer(raw, dtype=np.uint8)
    frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("Invalid image payload")
    return frame


def detect_primary_face(frame: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(60, 60))
    if len(faces) == 0:
        raise ValueError("No face detected")

    x, y, w, h = sorted(faces, key=lambda f: f[2] * f[3], reverse=True)[0]
    return gray[y:y+h, x:x+w]


def extract_embedding(frame: np.ndarray) -> list[float]:
    face = detect_primary_face(frame)
    face = cv2.resize(face, (16, 16))
    vector = face.flatten().astype(np.float32) / 255.0
    vector = vector[:128]

    norm = np.linalg.norm(vector)
    if norm == 0:
        raise ValueError("Could not extract valid embedding")

    vector = vector / norm
    return vector.tolist()


def cosine_similarity(a: list[float], b: list[float]) -> float:
    va = np.array(a, dtype=np.float32)
    vb = np.array(b, dtype=np.float32)

    if va.shape != vb.shape:
        return 0.0

    denom = float(np.linalg.norm(va) * np.linalg.norm(vb))
    if denom == 0:
        return 0.0

    score = float(np.dot(va, vb) / denom)
    return max(0.0, min(1.0, score))
