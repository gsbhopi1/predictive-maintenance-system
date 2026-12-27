from pydantic import BaseModel, Field, ConfigDict, model_validator
from typing import Literal


class MachineInput(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        allow_inf_nan=False
    )

    product_type: Literal["L", "M", "H"]

    air_temperature: float = Field(
        ge=290, le=310,
        description="Air temperature in Kelvin"
    )

    process_temperature: float = Field(
        ge=300, le=320,
        description="Process temperature in Kelvin"
    )

    rotational_speed: int = Field(
        ge=1100, le=2900,
        description="Rotational speed in rpm"
    )

    torque: float = Field(
        ge=3, le=80,
        description="Torque in Nm"
    )

    tool_wear: int = Field(
        ge=0, le=260,
        description="Tool wear in minutes"
    )

    @model_validator(mode="after")
    def check_temperatures(self):
        if self.process_temperature <= self.air_temperature:
            raise ValueError("Process temperature must be above air temperature")
        return self
