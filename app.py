
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pathlib import Path
from typing import Any
import json

import joblib
import pandas as pd
from sklearn.model_selection import train_test_split


# ==========================================
# 1. Configuration
# ==========================================

app = FastAPI(
    title="Prediction Depot a Terme",
    description="Prediction bancaire avec MLP optimise",
    version="4.0"
)

DOSSIER = Path(__file__).resolve().parent
STATIC = DOSSIER / "static"

modele = joblib.load(
    DOSSIER / "modeles" / "mlp_optimise.joblib"
)

seuil = float(
    joblib.load(
        DOSSIER / "modeles" / "seuil_final.joblib"
    )
)

donnees_csv = pd.read_csv(
    DOSSIER / "Bank_Marketing_Dataset.csv"
)

with open(
    DOSSIER / "client_test.json",
    encoding="utf-8"
) as fichier:
    client_reference = json.load(fichier)

COLONNES_MODELE = list(client_reference.keys())

CHAMPS_VISIBLES = [
    "Age",
    "EmploymentStatus",
    "AnnualIncome",
    "MaritalStatus",
    "AccountBalance",
    "CreditScore"
]


# ==========================================
# 2. Reconstituer X_test et y_test
# ==========================================

TARGET = "TermDepositSubscribed"

COLONNES_EXCLUES = [
    "ClientID",
    "ResponsePropensity",
    "MarketingScore",
    "CallResponseScore",
    "LastContactDuration"
]

colonnes_exclues_presentes = [
    col for col in COLONNES_EXCLUES
    if col in donnees_csv.columns
]

if TARGET not in donnees_csv.columns:
    raise RuntimeError(
        f"Colonne cible absente : {TARGET}"
    )

X = donnees_csv.drop(
    columns=[TARGET] + colonnes_exclues_presentes
)

y = donnees_csv[TARGET]

# Meme methode que dans le notebook :
# 70 % entrainement, 15 % validation, 15 % test.

X_train, X_temp, y_train, y_temp = train_test_split(
    X,
    y,
    test_size=0.30,
    random_state=42,
    stratify=y
)

X_val, X_test, y_val, y_test = train_test_split(
    X_temp,
    y_temp,
    test_size=0.50,
    random_state=42,
    stratify=y_temp
)

# Verifier que les variables du modele
# sont disponibles dans le jeu de test.

colonnes_manquantes = [
    col for col in COLONNES_MODELE
    if col not in X_test.columns
]

if colonnes_manquantes:
    raise RuntimeError(
        "Colonnes absentes du jeu de test : "
        + ", ".join(colonnes_manquantes)
    )

# Conserver les memes colonnes et leur ordre.

X_test = X_test[COLONNES_MODELE]

print("Jeu de test charge :", len(X_test), "clients")


# ==========================================
# 3. Profil de reference pour saisie manuelle
# ==========================================

# Utiliser uniquement X_train pour calculer
# les valeurs de reference.
# Cela evite d'utiliser les donnees de test.

profil_reference = {}

for colonne in COLONNES_MODELE:

    if colonne in X_train.columns:
        serie = X_train[colonne].dropna()

        if serie.empty:
            profil_reference[colonne] = (
                client_reference[colonne]
            )

        elif pd.api.types.is_numeric_dtype(serie):
            profil_reference[colonne] = float(
                serie.median()
            )

        else:
            profil_reference[colonne] = str(
                serie.mode().iloc[0]
            )

    else:
        profil_reference[colonne] = (
            client_reference[colonne]
        )


# ==========================================
# 4. Routes de l'interface
# ==========================================

@app.get("/")
def accueil():
    return {
        "message": "API Prediction Depot a Terme",
        "modele": "MLP optimise",
        "seuil": seuil,
        "nombre_clients_test": len(X_test),
        "interface": "/interface"
    }


@app.get("/interface", include_in_schema=False)
def interface():
    return FileResponse(STATIC / "index.html")


@app.get("/style.css", include_in_schema=False)
def style():
    return FileResponse(
        STATIC / "style.css",
        media_type="text/css"
    )


@app.get("/script.js", include_in_schema=False)
def script():
    return FileResponse(
        STATIC / "script.js",
        media_type="application/javascript"
    )


# ==========================================
# 5. Options du formulaire manuel
# ==========================================

@app.get("/form-simple-config")
def configuration_simple():

    options = {}

    for nom in ["EmploymentStatus", "MaritalStatus"]:

        if nom not in X_train.columns:
            raise HTTPException(
                status_code=500,
                detail=f"Colonne absente : {nom}"
            )

        options[nom] = sorted(
            X_train[nom]
            .dropna()
            .astype(str)
            .unique()
            .tolist()
        )

    return {"options": options}


# ==========================================
# 6. Fonction commune de prediction
# ==========================================

def calculer_prediction(client):

    donnees = pd.DataFrame([
        {
            nom: client[nom]
            for nom in COLONNES_MODELE
        }
    ])

    probabilite = float(
        modele.predict_proba(donnees)[0, 1]
    )

    prediction = int(probabilite >= seuil)

    return {
        "prediction": prediction,
        "probabilite": round(probabilite, 4),
        "seuil": seuil,
        "resultat": (
            "Souscription probable"
            if prediction == 1
            else "Souscription non probable"
        )
    }


# ==========================================
# 7. Prediction originale : 44 variables
# ==========================================

@app.post("/predict")
def predire(client: dict[str, Any]):

    try:
        return calculer_prediction(client)

    except (ValueError, KeyError, TypeError) as e:
        raise HTTPException(
            status_code=422,
            detail=str(e)
        )


# ==========================================
# 8. Prediction manuelle : 6 variables
# ==========================================

@app.post("/predict-simple")
def predire_simple(client: dict[str, Any]):

    try:
        manquants = [
            nom for nom in CHAMPS_VISIBLES
            if nom not in client
        ]

        if manquants:
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "Champs manquants",
                    "champs": manquants
                }
            )

        nouveau_client = profil_reference.copy()

        for nom in CHAMPS_VISIBLES:
            nouveau_client[nom] = client[nom]

        revenu = float(
            nouveau_client["AnnualIncome"]
        )

        solde = float(
            nouveau_client["AccountBalance"]
        )

        transactions = float(
            nouveau_client["TotalTransactions"]
        )

        transactions_online = float(
            nouveau_client["NumOnlineTransactions"]
        )

        anciennete = float(
            nouveau_client["TenureWithBank"]
        )

        contacts = float(
            nouveau_client["NumContactsInCampaign"]
        )

        contacts_precedents = float(
            nouveau_client["NumPrevCampaignContacts"]
        )

        nouveau_client["BalanceIncomeRatio"] = (
            solde / revenu if revenu > 0 else 0
        )

        nouveau_client["OnlineTransactionRatio"] = (
            transactions_online / transactions
            if transactions > 0 else 0
        )

        nouveau_client["TransactionsPerYear"] = (
            transactions / anciennete
            if anciennete > 0 else 0
        )

        nouveau_client["ContactsTotal"] = (
            contacts + contacts_precedents
        )

        # DigitalEngagement conserve sa valeur
        # de reference dans le mode manuel.

        resultat = calculer_prediction(nouveau_client)

        resultat["mode"] = "manuel"
        resultat["variables_saisies"] = 6
        resultat["variables_estimees"] = (
            len(COLONNES_MODELE) - 6
        )

        return resultat

    except HTTPException:
        raise

    except (ValueError, KeyError, TypeError) as e:
        raise HTTPException(
            status_code=422,
            detail=str(e)
        )


# ==========================================
# 9. Liste des clients du jeu de test
# ==========================================

@app.get("/clients-test")
def liste_clients_test(
    debut: int = 0,
    limite: int = 100
):

    if debut < 0 or limite < 1 or limite > 500:
        raise HTTPException(
            status_code=422,
            detail="Pagination invalide"
        )

    fin = min(debut + limite, len(X_test))

    clients = []

    for position in range(debut, fin):

        client = X_test.iloc[position]

        clients.append({
            "id": position,
            "nom": f"Client test n° {position + 1}",
            "age": int(client["Age"]),
            "emploi": str(client["EmploymentStatus"])
        })

    return {
        "total": len(X_test),
        "debut": debut,
        "limite": limite,
        "clients": clients
    }


# ==========================================
# 10. Informations d'un client de test
# ==========================================

def obtenir_client_test(client_id):

    if client_id < 0 or client_id >= len(X_test):
        raise HTTPException(
            status_code=404,
            detail="Client de test introuvable"
        )

    return X_test.iloc[client_id]


@app.get("/clients-test/{client_id}")
def details_client_test(client_id: int):

    client = obtenir_client_test(client_id)

    informations = {}

    for nom in CHAMPS_VISIBLES:

        valeur = client[nom]

        if pd.isna(valeur):
            informations[nom] = None

        elif hasattr(valeur, "item"):
            informations[nom] = valeur.item()

        else:
            informations[nom] = valeur

    return {
        "id": client_id,
        "nom": f"Client test n° {client_id + 1}",
        "informations": informations,
        "nombre_variables": len(COLONNES_MODELE)
    }


# ==========================================
# 11. Prediction d'un client du jeu de test
# ==========================================

@app.post("/predict-test/{client_id}")
def predire_client_test(client_id: int):

    client = obtenir_client_test(client_id)

    try:
        # Utiliser toutes les variables originales
        # du client de test, sans estimation.

        resultat = calculer_prediction(
            client.to_dict()
        )

        valeur_reelle = y_test.iloc[client_id]

        # La cible est binaire : 0 ou 1.
        valeur_reelle = int(valeur_reelle)

        resultat["mode"] = "jeu_test"
        resultat["client_id"] = client_id
        resultat["client_nom"] = (
            f"Client test n° {client_id + 1}"
        )

        resultat["valeur_reelle"] = valeur_reelle

        resultat["resultat_reel"] = (
            "Souscription reelle"
            if valeur_reelle == 1
            else "Pas de souscription reelle"
        )

        resultat["prediction_correcte"] = (
            resultat["prediction"] == valeur_reelle
        )

        resultat["variables_utilisees"] = len(
            COLONNES_MODELE
        )

        return resultat

    except (ValueError, KeyError, TypeError) as e:
        raise HTTPException(
            status_code=422,
            detail=str(e)
        )
