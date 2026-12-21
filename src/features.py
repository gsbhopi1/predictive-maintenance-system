import numpy as np
import pandas as pd

from src.schemas import MachineInput


def create_features(data: MachineInput) -> pd.DataFrame:

    features = {
        "Type": data.product_type,
        "Air temperature": data.air_temperature,
        "Process temperature": data.process_temperature,
        "Rotational speed": data.rotational_speed,
        "Torque": data.torque,
        "Tool wear": data.tool_wear
    }

    features["Temperature difference"] = data.process_temperature - data.air_temperature

    features["Mechanical power"] = (2 * np.pi * data.torque * data.rotational_speed) / 60

    features["Wear load"] = data.tool_wear * data.torque

    return pd.DataFrame([features])