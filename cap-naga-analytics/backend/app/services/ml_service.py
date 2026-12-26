from pathlib import Path
import joblib
import pandas as pd

MODEL_PATH = Path(__file__).resolve().parents[2] / "artifacts" / "model_random_forest_cap_naga.joblib"

_model = None


def get_model():
    global _model
    if _model is None:
        _model = joblib.load(MODEL_PATH)
    return _model


def predict_product(payload: dict) -> dict:
    model = get_model()
    df_input = pd.DataFrame([payload])

    pred_label = str(model.predict(df_input)[0])
    probabilities = {}
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(df_input)[0]
        probabilities = {
            str(cls): round(float(prob), 4)
            for cls, prob in zip(model.classes_, probs)
        }

    return {
        "prediksi_kelas": pred_label,
        "probabilitas": probabilities,
    }   