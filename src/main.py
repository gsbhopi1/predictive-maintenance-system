import joblib
import json

from pathlib import Path
from contextlib import asynccontextmanager
from src.schemas import MachineInput
from fastapi import FastAPI
from src.features import create_features

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "gradient_boosting_pipeline.joblib"

CONFIG_PATH = BASE_DIR / "config" / "model_config.json"

@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Loading trained model...")

    app.state.model = joblib.load(MODEL_PATH)

    with open(CONFIG_PATH, "r", encoding="utf-8") as file:
        app.state.config = json.load(file)

    print("Model and configuration loaded successfully.")

    yield

    print("Shutting down API...")

    del app.state.model
    del app.state.config

app = FastAPI(
    title="Predictive Maintenance API",
    description="Machine failure risk prediction and explainability API",
    version="1.0.0",
    lifespan=lifespan
)

@app.get("/")
def home():
    return {
        "message": "Predictive Maintenance API",
        "status": "Running"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "predictive-maintenance-api"
    }

@app.post("/validate")
def validate_input(data: MachineInput):
    return {
        "message": "Input validated successfully",
        "data": data.model_dump()
    }

@app.post("/predict")
def predict(data: MachineInput):

    model = app.state.model
    config = app.state.config

    features = create_features(data)

    features = features[config["features"]]

    probability = float(
        model.predict_proba(features)[0, 1]
    )

    threshold = config["threshold"]

    prediction = int(probability > threshold)

    return {
        "failure_probability": probability,
        "threshold": threshold,
        "prediction": prediction,
        "status": "Failure Alert" if prediction == 1 else "Normal"
    }
