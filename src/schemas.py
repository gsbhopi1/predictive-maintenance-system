from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


class MachineInput(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        allow_inf_nan=False
    )

    product_type: Literal["L", "M", "H"]

    air_temperature: float = Field(
        gt=0,
        description="Air temperature in Kelvin"
    )

    process_temperature: float = Field(
        gt=0,
        description="Process temperature in Kelvin"
    )

    rotational_speed: int = Field(
        ge=0,
        description="Rotational speed in Rpm"
    )

    torque: float = Field(
        ge=0,
        description="Torque in Nm"
    )

    tool_wear: int = Field(
        ge=0,
        description="Tool wear in Minutes"
    )