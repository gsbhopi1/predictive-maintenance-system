"""Rule-based maintenance suggestions. These are not model outputs."""

WEAR_LOAD_LIMIT = {"L": 11000, "M": 12000, "H": 13000}


def recommend_actions(features, alert: bool) -> list[str]:
    if not alert:
        return ["Continue routine monitoring. A normal score can still miss a failure."]
    row = features.iloc[0]
    actions = []
    if row["Wear load"] > WEAR_LOAD_LIMIT[row["Type"]]:
        actions.append("Review the combined tool wear and torque reading with a technician.")
    elif row["Tool wear"] >= 200:
        actions.append("Flag the tool wear reading for review.")
    if row["Temperature difference"] < 8.6 and row["Rotational speed"] < 1380:
        actions.append("Review the small temperature difference alongside the low rotational speed.")
    if not 3500 <= row["Mechanical power"] <= 9000:
        actions.append("Review the torque and speed readings used to calculate mechanical power.")
    return actions or ["Review this reading with a technician."]
