import joblib
import json
import shap

from pathlib import Path
from contextlib import asynccontextmanager
from src.schemas import MachineInput
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from src.features import create_features
from src.explain import generate_explanation
from src.advice import recommend_actions

BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "models" / "gradient_boosting_pipeline.joblib"

CONFIG_PATH = BASE_DIR / "config" / "model_config.json"
DIST_DIR = BASE_DIR / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Loading trained model...")

    app.state.model = joblib.load(MODEL_PATH)

    with open(CONFIG_PATH, "r", encoding="utf-8") as file:
        app.state.config = json.load(file)

    print("Model and configuration loaded successfully.")

    print("Initializing SHAP explainer...")

    trained_model = app.state.model.named_steps["model"]

    app.state.explainer = shap.TreeExplainer(
        trained_model,
        model_output="raw",
        feature_perturbation="tree_path_dependent"
    )

    print("SHAP explainer initialized successfully.")

    yield

    print("Shutting down API...")

    del app.state.explainer
    del app.state.model
    del app.state.config

app = FastAPI(
    title="Predictive Maintenance API",
    description="Machine failure risk prediction and explainability API",
    version="1.0.0",
    lifespan=lifespan
)

def decision_details(features, probability, threshold):
    # Compare the full score before rounding it for display.
    alert = probability > threshold
    return {
        "prediction": int(alert),
        "threshold": threshold,
        "status": "Inspection Recommended" if alert else "Normal",
        "actions": recommend_actions(features, alert)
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

    return {
        "failure_probability": probability,
        **decision_details(features, probability, config["threshold"])
    }

@app.post("/explain")
def explain(data: MachineInput):

    model = app.state.model
    config = app.state.config
    explainer = app.state.explainer

    features = create_features(data)

    features = features[config["features"]]

    try:
        explanation = generate_explanation(
            model,
            explainer,
            features
        )

    except ValueError as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate a valid explanation."
        ) from error

    return {
        **decision_details(features, explanation["model_probability"], config["threshold"]),
        **explanation
    }


# Register the dashboard last so the API routes above take precedence.
if (DIST_DIR / "index.html").is_file():
    app.mount("/", StaticFiles(directory=DIST_DIR, html=True), name="dashboard")
else:
    @app.get("/")
    def home():
        return {"message": "Predictive Maintenance API", "status": "Running"}
