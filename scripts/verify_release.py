"""Check the built dashboard and the live API with only the Python standard library."""

import json
import math
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

BASE_URL = "http://127.0.0.1:8000"

NORMAL = dict(product_type="M", air_temperature=298.1, process_temperature=308.6,
              rotational_speed=1551, torque=42.8, tool_wear=20)
HIGH = dict(product_type="L", air_temperature=302.5, process_temperature=310,
            rotational_speed=1200, torque=70, tool_wear=240)
BORDERLINE = dict(product_type="L", air_temperature=302.5, process_temperature=311.4,
                  rotational_speed=1559, torque=37.6, tool_wear=209)


def check(ok, message):
    if not ok:
        raise ValueError(message)


def request(path, payload=None, expected=200):
    body = json.dumps(payload).encode() if payload is not None else None
    req = Request(BASE_URL + path, data=body)
    if body is not None:
        req.add_header("Content-Type", "application/json")
    try:
        response = urlopen(req, timeout=20)
    except HTTPError as error:
        response = error
    with response:
        check(response.status == expected,
              f"{path} returned HTTP {response.status}, expected {expected}.")
        if response.headers.get_content_type() == "application/json":
            return json.load(response)
        return response.read().decode()


def main():
    check(request("/health")["status"] == "healthy", "Health check failed.")
    html = request("/")
    check(isinstance(html, str) and 'id="root"' in html,
          "Build the frontend and restart the API to serve the dashboard.")
    scripts = re.findall(r'src="(/assets/[^"]+\.js)"', html)
    check(scripts and request(scripts[0]), "Could not load the built frontend.")
    print("PASS  Dashboard, JavaScript and API health")

    for name, payload, expected_score, label in [
        ("Normal load", NORMAL, 0.002957145391293242, 0),
        ("High load", HIGH, 0.9921919483938235, 1),
        ("Test row 3858", BORDERLINE, 0.04172048046882437, 1),
    ]:
        pred = request("/predict", payload)
        explanation = request("/explain", payload)
        for field in ["prediction", "status", "threshold", "actions"]:
            check(pred[field] == explanation[field], f"{name} differs on {field}.")
        score = pred["failure_probability"]
        check(math.isclose(score, expected_score, abs_tol=1e-10), f"{name} score changed.")
        check(math.isclose(pred["threshold"], 0.0203), "Unexpected threshold.")
        check(int(score > pred["threshold"]) == pred["prediction"] == label, "Wrong decision.")
        check(pred["status"] == ("Inspection Recommended" if label else "Normal"), "Wrong status.")
        check(isinstance(pred["actions"], list) and pred["actions"] and
              all(isinstance(a, str) and a.strip() for a in pred["actions"]), "Missing suggestions.")
        parts = explanation["feature_contributions"]
        check(len(parts) == 11, "Expected 11 model inputs.")
        raw = explanation["base_value"] + sum(part["shap_value"] for part in parts)
        check(explanation["is_consistent"] and
              math.isclose(score, explanation["model_probability"], abs_tol=1e-10) and
              math.isclose(score, 1 / (1 + math.exp(-raw)), abs_tol=1e-8), "SHAP mismatch.")
        print(f"PASS  {name}  {score:.2%}  {pred['status']}")

    invalid = [
        {"air_temperature": 25}, {"process_temperature": 321},
        {"air_temperature": 305, "process_temperature": 305},
        {"air_temperature": 306, "process_temperature": 305},
        {"torque": 81}, {"rotational_speed": 1551.5}, {"tool_wear": -1},
        {"tool_wear": True}, {"product_type": "X"},
    ]
    for update in invalid:
        for path in ["/validate", "/predict", "/explain"]:
            request(path, NORMAL | update, expected=422)
    print(f"PASS  All three endpoints rejected {len(invalid)} invalid inputs each.")


if __name__ == "__main__":
    try:
        main()
    except (URLError, OSError, ValueError, KeyError, TypeError) as exc:
        sys.exit(f"FAIL  {exc}")
