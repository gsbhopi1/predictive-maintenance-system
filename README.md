# Predictive Maintenance System

**[Open the live dashboard](https://predictive-maintenance-system-1c9o.onrender.com/)** · [Explore the API](https://predictive-maintenance-system-1c9o.onrender.com/docs)

Choose **High load** and click **Analyze machine** to see a 99.22% score and the readings that contributed to it. The first visit after a period of inactivity may take about a minute.

A React dashboard and FastAPI service estimate the risk of a machine failure at the current reading. Enter six operating values, see why the Gradient Boosting model assigned its score, and explore how a different alert threshold would change the decision.

**Try this example.** Open **Model Information** and select **Threshold case**. Test row 3858 scored 4.17%. The 50% cutoff gives **Normal** and the 2.03% cutoff gives **Inspection Recommended**. The record has no failure, so the second decision is a false alarm.

## Test results

We selected the threshold using out-of-fold predictions on the 8,000 training records. We then compared both rules on the same 2,000 held-out readings, including 68 failures.

| Decision threshold | Detected | Missed | False alarms | Precision | Recall | Simulated cost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 50% | 54 | 14 | 0 | 100.00% | 79.41% | ₹7,00,000 |
| 2.03% | 64 | 4 | 116 | 35.56% | 94.12% | ₹3,16,000 |

The lower cutoff caught 10 more failures and raised 116 additional false alarms. With an assumed ₹50,000 cost per missed failure and ₹1,000 per false alarm, the simulated cost fell by ₹3,84,000. Actual costs depend on the equipment and operating site.

The model ranks the same readings under either rule. ROC-AUC was 0.9702 and average precision was 0.9048. The API uses the full-precision score and alerts only when the score exceeds the configured cutoff.

## Run locally

The tested setup used Python 3.14.3 and Node.js 24.24.0. Run the following from the repository root in an activated virtual environment. For example, in Windows Command Prompt, create one with `python -m venv .venv` and activate it with `.venv\Scripts\activate.bat`.

```shell
python -m pip install -r requirements-deploy.txt
npm --prefix frontend ci --include=dev
npm --prefix frontend run build
python -m uvicorn src.main:app --host 127.0.0.1 --port 8000
```

Open the [dashboard](http://127.0.0.1:8000/) or [interactive API docs](http://127.0.0.1:8000/docs). The API loads the saved pipeline and SHAP explainer at startup. When the frontend build is missing at startup, the root URL shows an API status message. Build the frontend and restart the service to see the dashboard there.

In a second terminal at the project root, run the release check.

```shell
python scripts/verify_release.py
```

It checks the built page, the health endpoint, predictions, SHAP reconstruction, suggestions and invalid readings. Notebook 11 also compares the running API with the saved test predictions for the 126 changed decisions and one normal result.

### Development

Use `requirements.txt` for the full notebook environment. For live editing, start `python -m uvicorn src.main:app --reload` and run `npm --prefix frontend run dev` in another terminal. Open the Vite URL. The development server forwards `/explain` to FastAPI on port 8000.

The dashboard requests live predictions. Model Analytics uses a saved report. Run `python scripts/export_analytics.py` after updating the evaluation reports and rebuild the frontend.

## Inputs and explanations

Send one JSON object to `POST /validate`, `POST /predict` or `POST /explain`. Use JSON numbers for readings. Speed and tool wear require integers.

| Input | Accepted values |
| --- | --- |
| `product_type` | L, M or H |
| `air_temperature` | 290 to 310 K |
| `process_temperature` | 300 to 320 K, strictly above air temperature |
| `rotational_speed` | 1,100 to 2,900 rpm |
| `torque` | 3 to 80 N·m |
| `tool_wear` | 0 to 260 minutes |

The service calculates temperature difference, mechanical power and wear load. The fitted scikit-learn pipeline scales eight numeric features and one-hot encodes the product type. Tree SHAP explains the resulting 11 contributions in log-odds. Applying the sigmoid function to their sum plus the baseline recovers the score.

## Limitations and data

- The data come from the [AI4I 2020 Predictive Maintenance Dataset](https://doi.org/10.24432/C5HS5C) in the UCI Machine Learning Repository, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We cleaned the records and derived three additional features.
- The data are synthetic and the failure labels are largely rule-generated. The target describes current conditions. The model cannot say how long a machine has until it fails.
- Input limits reject obvious mistakes. Unusual combinations can still pass, so an accepted reading can be unlike the training data.
- SHAP describes the model’s score. Separate evidence is needed to diagnose physical causes. Preset rules generate the suggestions.
- This demonstration has no validation on real equipment. A normal result can miss a failure.

## Optional single-service deployment

The production build lets FastAPI serve both the React dashboard and the API. Use the repository root for a [Render Python web service](https://render.com/docs/deploy-fastapi). The [native runtime](https://render.com/docs/native-runtimes) includes Node.js and npm.

| Setting | Value |
| --- | --- |
| Python version variable | `PYTHON_VERSION=3.14.3` |
| Node version variable | `NODE_VERSION=24.24.0` |
| Health check path | `/health` |
| Build command | `python -m pip install -r requirements-deploy.txt && npm --prefix frontend ci --include=dev && npm --prefix frontend run build` |
| Start command | `python -m uvicorn src.main:app --host 0.0.0.0 --port $PORT --workers 1` |

Keep the pipeline, model configuration, analytics JSON, and all Python source files including `src/advice.py` under version control. The build creates `frontend/dist` on the server.
