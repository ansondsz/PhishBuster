"""PhishBuster FastAPI service."""
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .registry import ModelNotFoundError, get_registry
from .schemas import HealthResponse, ModelsResponse, ScanRequest, ScanResponse

app = FastAPI(title="PhishBuster API", description="URL phishing classification using lexical features and trained machine-learning models.", version="1.0.0")
origins = [x.strip() for x in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["*"])

@app.get("/", include_in_schema=False)
def root():
    return {"name": "PhishBuster API", "docs": "/docs", "health": "/api/health"}

@app.get("/api/health", response_model=HealthResponse, tags=["meta"])
def health():
    reg = get_registry()
    return HealthResponse(status="ok", models_loaded=len(reg.available), default_model=reg.default_model)

@app.get("/api/models", response_model=ModelsResponse, tags=["meta"])
def list_models():
    reg = get_registry()
    return ModelsResponse(default_model=reg.default_model, trained_at=reg.metadata.get("trained_at"), n_samples=reg.metadata.get("n_samples"), n_train=reg.metadata.get("n_train"), n_test=reg.metadata.get("n_test"), source_counts=reg.metadata.get("source_counts"), models=reg.models_info())

@app.post("/api/scan", response_model=ScanResponse, tags=["scan"])
def scan(request: ScanRequest):
    url = request.url.strip()
    if not url:
        raise HTTPException(status_code=422, detail="Enter a URL to scan.")
    try:
        return ScanResponse(**get_registry().predict(url, request.model))
    except ModelNotFoundError:
        raise HTTPException(status_code=404, detail=f"Unknown model '{request.model}'. Check /api/models.")
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not scan URL: {exc}") from exc
