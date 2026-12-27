"""Build the dashboard report from Notebook 09. No model fitting or API calls."""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    precision_recall_curve,
    roc_auc_score,
    roc_curve,
)

ROOT = Path(__file__).resolve().parents[1]
PREDICTIONS = ROOT / "reports" / "final_test_predictions.csv"
CONFIG = ROOT / "config" / "model_config.json"
OUTPUT = ROOT / "frontend" / "src" / "data" / "modelAnalytics.json"


def summarize(actual, predicted, threshold, fp_cost, fn_cost):
    tn, fp, fn, tp = map(int, confusion_matrix(actual, predicted, labels=[0, 1]).ravel())
    return {
        "threshold": threshold,
        "tn": tn, "fp": fp, "fn": fn, "tp": tp,
        "accuracy": (tp + tn) / len(actual),
        "precision": tp / (tp + fp) if tp + fp else 0.0,
        "recall": tp / (tp + fn),
        "f1": 2 * tp / (2 * tp + fp + fn),
        "fpr": fp / (fp + tn),
        "cost": fp * fp_cost + fn * fn_cost,
    }


def build_report(df, config):
    columns = ["Actual", "Failure Probability", "Default Prediction", "Optimized Prediction"]
    missing = set(columns) - set(df.columns)
    if missing:
        raise ValueError(f"Missing columns in the Notebook 09 CSV: {sorted(missing)}")
    if "Original Index" in df and not df["Original Index"].is_unique:
        raise ValueError("Duplicate test rows. Check the original index in Notebook 09.")
    for col in ("Actual", "Default Prediction", "Optimized Prediction"):
        if not df[col].isin([0, 1]).all():
            raise ValueError(f"{col} must contain only 0 and 1.")
    actual = df["Actual"].to_numpy(dtype=int)
    if np.unique(actual).size != 2:
        raise ValueError("Both classes are needed to compute the ranking curves.")
    scores = df["Failure Probability"].to_numpy(dtype=float)
    if not np.all(np.isfinite(scores) & (scores >= 0) & (scores <= 1)):
        raise ValueError("Failure probabilities must be finite and between 0 and 1.")

    threshold = float(config["threshold"])
    if config.get("threshold_operator") != ">" or not 0 <= threshold <= 1:
        raise ValueError("Expected the strict > decision rule from Notebook 08.")
    fp_cost, fn_cost = float(config["fp_cost"]), float(config["fn_cost"])
    if not all(np.isfinite(c) and c >= 0 for c in (fp_cost, fn_cost)):
        raise ValueError("Both simulated unit costs must be finite and nonnegative.")

    # Reuse the two saved decisions. Never tune the cutoff on this held-out set.
    default = df["Default Prediction"].to_numpy(dtype=int)
    optimized = df["Optimized Prediction"].to_numpy(dtype=int)
    if not np.array_equal(optimized, (scores > threshold).astype(int)):
        raise ValueError("The saved decisions differ from the configured threshold. Check that the CSV and config come from the same run.")
    if np.any((scores != 0.5) & (default != (scores > 0.5))):
        raise ValueError("The default decisions do not match the 50% rule.")

    fpr, tpr, _ = roc_curve(actual, scores)
    precision, recall, _ = precision_recall_curve(actual, scores, drop_intermediate=True)
    return {
        "size": len(actual),
        "failures": int(actual.sum()),
        "fpCost": fp_cost, "fnCost": fn_cost,
        "default": summarize(actual, default, 0.5, fp_cost, fn_cost),
        "optimized": summarize(actual, optimized, threshold, fp_cost, fn_cost),
        "auc": float(roc_auc_score(actual, scores)),
        "ap": float(average_precision_score(actual, scores)),
        "roc": np.column_stack((fpr, tpr)).tolist(),
        # sklearn returns decreasing recall. The chart uses a step for each interval.
        "pr": np.column_stack((recall, precision)).tolist(),
    }


def main():
    if not PREDICTIONS.is_file() or not CONFIG.is_file():
        raise SystemExit("Need reports/final_test_predictions.csv and config/model_config.json from notebooks 08 and 09. Run this script inside the project.")
    df = pd.read_csv(PREDICTIONS, float_precision="round_trip")
    config = json.loads(CONFIG.read_text(encoding="utf-8"))
    report = build_report(df, config)
    text = json.dumps(report, allow_nan=False, separators=(",", ":"))
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(text + "\n", encoding="utf-8")
    print(f"Wrote {OUTPUT.relative_to(ROOT)}")
    print(f"{report['size']:,} test rows, {report['failures']} failures")
    for name in ("default", "optimized"):
        row = report[name]
        print(f"{name:10}  recall {row['recall']:.2%}  precision {row['precision']:.2%}  simulated INR {row['cost']:,.0f}")
    print(f"ROC-AUC {report['auc']:.4f}  Average precision {report['ap']:.4f}")


if __name__ == "__main__":
    main()
