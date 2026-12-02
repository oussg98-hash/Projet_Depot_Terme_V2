
# Prediction de Souscription a un Depot a Terme

## 1. Description du projet

Ce projet utilise des techniques de Machine Learning
pour predire si un client bancaire est susceptible
de souscrire a un depot a terme.

Le modele final selectionne est un MLP optimise.

## 2. Technologies utilisees

- Python
- Pandas et NumPy
- Scikit-learn
- MLflow
- FastAPI
- Joblib
- Jupyter Notebook

## 3. Structure du projet

- `projet_depot_terme.ipynb` : entrainement et evaluation des modeles
- `app.py` : application FastAPI
- `modeles/mlp_optimise.joblib` : modele final
- `modeles/seuil_final.joblib` : seuil de classification
- `requirements.txt` : dependances Python
- `Bank_Marketing_Dataset.csv` : jeu de donnees

## 4. Installation

Telecharger le projet depuis GitHub avec Download ZIP
ou utiliser la commande :

```bash
git clone https://github.com/oussg98-hash/Projet_Depot_Terme_V2.git
```

Ouvrir ensuite un terminal dans le dossier du projet.

Installer les dependances :

```bash
python -m pip install -r requirements.txt
```

## 5. Demarrage de l'API

Executer la commande suivante :

```bash
python -m uvicorn app:app --host 127.0.0.1 --port 8001
```

Ouvrir ensuite dans un navigateur :

http://127.0.0.1:8001/docs

## 6. Utilisation de l'API

Dans la documentation Swagger :

1. Selectionner `POST /predict`.
2. Cliquer sur `Try it out`.
3. Saisir les caracteristiques du client au format JSON.
4. Cliquer sur `Execute`.
5. Consulter la prediction et la probabilite.

Les donnees doivent contenir les variables attendues
par le modele.

## 7. Resultats du modele final

- Modele : MLP optimise
- Seuil de classification : 0.25
- Accuracy sur le test : 0.5733
- Precision sur le test : 0.3876
- Recall sur le test : 0.7264
- F1-score sur le test : 0.5054

## 8. Remarque

L'API fonctionne localement.

Il n'est pas necessaire de deployer l'application
sur un serveur public pour la tester.

Le modele et les fichiers necessaires doivent
etre presents dans le dossier du projet.
