from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Header, Depends
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import base64
import jwt
import pandas as pd
from typing import List, Dict
from crypto_utils import CryptoEngine

app = FastAPI(title="Health Record Security Service")

# ✅ CORS FIX (IMPORTANT)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # change to ["http://localhost:3000"] for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 🔐 JWT CONFIG (Sync with Node.js)
JWT_SECRET = "secret"
JWT_ALGORITHM = "HS256"


# -----------------------------
# 📦 Request Model
# -----------------------------
class VitalsRequest(BaseModel):
    heartRate: int
    systolic: int
    diastolic: int
    sugar: int


# -----------------------------
# 🔑 JWT VERIFY (STRICT MODE)
# -----------------------------
def verify_token(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")

    token = authorization.split(" ")[1]

    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid credentials")


@app.get("/health")
async def health_check():
    return {"status": "online", "service": "VaultHealth AI Engine"}

@app.post("/analyze-vitals")
async def analyze_vitals(data: List[Dict], user: dict = Depends(verify_token)):
    try:
        if not data:
            return {"error": "No data provided"}

        df = pd.DataFrame(data)
        
        # Ensure numeric types
        for col in ['heartRate', 'systolic', 'diastolic', 'sugar']:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors='coerce')

        stats = {}
        for col in ['heartRate', 'systolic', 'diastolic', 'sugar']:
            if col in df.columns:
                stats[col] = {
                    "mean": float(df[col].mean()) if not df[col].empty else 0,
                    "max": float(df[col].max()) if not df[col].empty else 0,
                    "min": float(df[col].min()) if not df[col].empty else 0,
                    "std": float(df[col].std()) if len(df) > 1 else 0.0,
                    "trend": float(df[col].iloc[-1] - df[col].iloc[0]) if len(df) > 1 else 0
                }

        # AI Insights Logic
        insights = []
        if stats.get('systolic', {}).get('mean', 0) > 140:
            insights.append("Mean Systolic BP is high. Monitor salt intake.")
        if stats.get('sugar', {}).get('mean', 0) > 140:
            insights.append("Mean Blood Sugar is elevated. Analyze dietary trends.")
        
        return {
            "stats": stats,
            "insights": insights,
            "summary": "Data analyzed using Pandas Neural Engine."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# ❤️ VITALS LOGGING
# -----------------------------
@app.post("/api/vitals")
async def log_vitals(
    vitals: VitalsRequest,
    user=Depends(verify_token)
):
    try:
        user_id = user.get("id", "anonymous")

        vitals_str = f"""
        User: {user_id}
        Heart Rate: {vitals.heartRate}
        Blood Pressure: {vitals.systolic}/{vitals.diastolic}
        Sugar: {vitals.sugar}
        """

        # 🔐 Encrypt
        dummy_public_key = b"sample-public-key"
        result = CryptoEngine.encrypt_file(vitals_str.encode(), dummy_public_key)

        return {
            "message": "Vitals logged successfully",
            "user": user_id,
            "encrypted_preview": base64.b64encode(result["encrypted_data"]).decode()[:60]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# 🔐 ENCRYPT FILE
# -----------------------------
@app.post("/encrypt")
async def encrypt_record(
    file: UploadFile = File(...),
    public_key: str = Form(...)
):
    try:
        content = await file.read()
        result = CryptoEngine.encrypt_file(content, public_key.encode())

        return {
            "encrypted_data_b64": base64.b64encode(result["encrypted_data"]).decode(),
            "encrypted_aes_key_b64": base64.b64encode(result["encrypted_aes_key"]).decode(),
            "nonce_b64": base64.b64encode(result["nonce"]).decode(),
            "hash": result["hash"]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# 🔓 DECRYPT FILE
# -----------------------------
@app.post("/decrypt")
async def decrypt_record(
    encrypted_data_b64: str = Form(...),
    encrypted_aes_key_b64: str = Form(...),
    nonce_b64: str = Form(...),
    private_key: str = Form(...)
):
    try:
        decrypted = CryptoEngine.decrypt_file(
            base64.b64decode(encrypted_data_b64),
            base64.b64decode(encrypted_aes_key_b64),
            base64.b64decode(nonce_b64),
            private_key.encode()
        )

        return Response(content=decrypted, media_type="application/octet-stream")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# 🔐 ENCRYPT TEXT
# -----------------------------
@app.post("/encrypt-text")
async def encrypt_text(
    text: str = Form(...),
    public_key: str = Form(...)
):
    try:
        result = CryptoEngine.encrypt_file(text.encode(), public_key.encode())

        return {
            "encrypted_data_b64": base64.b64encode(result["encrypted_data"]).decode(),
            "encrypted_aes_key_b64": base64.b64encode(result["encrypted_aes_key"]).decode(),
            "nonce_b64": base64.b64encode(result["nonce"]).decode()
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# 🔓 DECRYPT TEXT
# -----------------------------
@app.post("/decrypt-text")
async def decrypt_text(
    encrypted_data_b64: str = Form(...),
    encrypted_aes_key_b64: str = Form(...),
    nonce_b64: str = Form(...),
    private_key: str = Form(...)
):
    try:
        decrypted = CryptoEngine.decrypt_file(
            base64.b64decode(encrypted_data_b64),
            base64.b64decode(encrypted_aes_key_b64),
            base64.b64decode(nonce_b64),
            private_key.encode()
        )

        return {"text": decrypted.decode()}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# -----------------------------
# 🚀 RUN SERVER
# -----------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)