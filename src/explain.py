import pandas as pd
import numpy as np


def generate_explanation(model, explainer, features: pd.DataFrame):
    if len(features) != 1:
        raise ValueError(
            "Exactly one observation is required."
        )

    preprocessor = model.named_steps["preprocessor"]

    transformed_features = preprocessor.transform(features)

    feature_names = preprocessor.get_feature_names_out()

    transformed_df = pd.DataFrame(
        transformed_features,
        columns=feature_names
    )

    shap_values = explainer(transformed_df)

    contributions = shap_values.values[0]

    base_value = float(shap_values.base_values[0])

    raw_score = base_value + np.sum(contributions)

    reconstructed_probability = 1 / (1 + np.exp(-raw_score))

    model_probability = float(
        model.predict_proba(features)[0, 1]
    )

    is_consistent = np.isclose(
        model_probability,
        reconstructed_probability,
        atol=1e-8,
        rtol=1e-8
    )

    if not is_consistent:
        raise ValueError(
            "SHAP reconstruction does not match model probability."
        )   

    feature_contributions = dict(
        zip(feature_names, contributions)
    )

    sorted_contributions = dict(
        sorted(
            feature_contributions.items(),
            key=lambda item: abs(item[1]),
            reverse=True
        )
    )

    explanations = []

    for feature, contribution in sorted_contributions.items():
        display_name = (
            feature.removeprefix("num__")
            .removeprefix("cat__")
            .replace("Type_", "Product type ")
        )

        explanations.append({
            "feature": display_name,
            "shap_value": float(contribution),
            "direction": (
                "Increases failure risk" if contribution > 0
                else "Decreases failure risk" if contribution < 0
                else "Neutral"
            )
        })

    return {
        "base_value": float(base_value),
        "raw_score": float(raw_score),
        "model_probability": float(model_probability),
        "reconstructed_probability": float(
            reconstructed_probability
        ),
        "is_consistent": bool(is_consistent),
        "feature_contributions": explanations
    }