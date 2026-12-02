
from fastapi import FastAPI
from pathlib import Path
import joblib

# Creer l'application FastAPI
app = FastAPI(
    title="Prediction Depot a Terme",
    description="API de prediction avec MLP optimise",
    version="1.0"
)

# Definir les chemins
DOSSIER = Path(__file__).resolve().parent

CHEMIN_MODELE = DOSSIER / "modeles" / "mlp_optimise.joblib"
CHEMIN_SEUIL = DOSSIER / "modeles" / "seuil_final.joblib"

# Charger le modele et le seuil
modele = joblib.load(CHEMIN_MODELE)
seuil = joblib.load(CHEMIN_SEUIL)

# Route principale
@app.get("/")
def accueil():
    return {
        "message": "API Prediction Depot a Terme",
        "modele": "MLP optimise",
        "seuil": seuil
    }



from typing import Any
from fastapi import HTTPException

import pandas as pd

# Route de prediction
@app.post("/predict")
def predire(client: dict[str, Any]):

    try:
        # Convertir les donnees en DataFrame
        donnees = pd.DataFrame([client])

        # Calculer la probabilite
        probabilite = float(
            modele.predict_proba(donnees)[0, 1]
        )

        # Appliquer le seuil
        prediction = int(probabilite >= seuil)

        return {
            "prediction": prediction,
            "probabilite": round(probabilite, 4),
            "seuil": float(seuil),
            "resultat": (
                "Souscription probable"
                if prediction == 1
                else "Souscription non probable"
            )
        }

    except (ValueError, KeyError, TypeError) as e:
        raise HTTPException(
            status_code=422,
            detail=str(e)
        )
