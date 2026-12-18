
"use strict";

// ==========================================
// 1. Elements de l'interface
// ==========================================

const formulaire = document.getElementById(
    "formulaire-client"
);

const resultat = document.getElementById(
    "resultat"
);

const bouton = document.getElementById(
    "bouton-predire"
);

const boutonTest = document.getElementById(
    "bouton-predire-test"
);

const selectClient = document.getElementById(
    "client-test"
);

const detailsClient = document.getElementById(
    "details-client"
);

const sectionTest = document.getElementById(
    "section-test"
);

const sectionManuelle = document.getElementById(
    "section-manuelle"
);

const notePrediction = document.getElementById(
    "note-prediction"
);

const radiosMode = document.querySelectorAll(
    'input[name="mode-prediction"]'
);

let clientSelectionne = null;


// ==========================================
// 2. Traduction des options
// ==========================================

function traduireOption(nom, valeur) {

    if (nom === "EmploymentStatus") {

        const traductions = {
            "Employed": "Employe",
            "Unemployed": "Sans emploi",
            "Self-Employed": "Travailleur autonome",
            "Retired": "Retraite",
            "Student": "Etudiant"
        };

        return traductions[valeur] || valeur;
    }

    if (nom === "MaritalStatus") {

        const traductions = {
            "Single": "Celibataire",
            "Married": "Marie(e)",
            "Divorced": "Divorce(e)",
            "Widowed": "Veuf / Veuve"
        };

        return traductions[valeur] || valeur;
    }

    return valeur;
}


// ==========================================
// 3. Afficher un message
// ==========================================

function afficherMessage(message, type = "") {

    resultat.className = type
        ? "resultat " + type
        : "resultat";

    resultat.textContent = message;
}


// ==========================================
// 4. Changer le mode de prediction
// ==========================================

function changerMode(mode) {

    const estTest = mode === "test";

    sectionTest.hidden = !estTest;
    sectionManuelle.hidden = estTest;

    afficherMessage(
        estTest
            ? "Selectionnez un client et lancez la prediction."
            : "Remplissez le formulaire et lancez la prediction."
    );

    notePrediction.textContent = estTest
        ? "Le modele utilise les 44 variables du client "
          + "du jeu de test et compare sa prediction "
          + "avec la valeur reelle."
        : "Simulation simplifiee : les autres variables "
          + "sont completees par un profil statistique "
          + "de reference.";
}

for (const radio of radiosMode) {

    radio.addEventListener("change", function () {

        if (radio.checked) {
            changerMode(radio.value);
        }
    });
}


// ==========================================
// 5. Charger les options du formulaire
// ==========================================

async function chargerOptions() {

    try {

        const reponse = await fetch(
            "/form-simple-config"
        );

        if (!reponse.ok) {
            throw new Error(
                "Erreur de configuration : "
                + reponse.status
            );
        }

        const donnees = await reponse.json();

        const valeursDefaut = {
            EmploymentStatus: "Employed",
            MaritalStatus: "Single"
        };

        for (const nom of [
            "EmploymentStatus",
            "MaritalStatus"
        ]) {

            const select = document.getElementById(nom);

            select.replaceChildren();

            const valeurs = donnees.options[nom];

            for (const valeur of valeurs) {

                const option = document.createElement(
                    "option"
                );

                option.value = valeur;

                option.textContent = traduireOption(
                    nom,
                    valeur
                );

                select.appendChild(option);
            }

            if (valeurs.includes(valeursDefaut[nom])) {
                select.value = valeursDefaut[nom];
            }
        }

        bouton.disabled = false;
        bouton.textContent = "Predire la souscription";

    } catch (erreur) {

        bouton.textContent = "Configuration indisponible";

        afficherMessage(
            "Erreur du formulaire : " + erreur.message,
            "erreur"
        );
    }
}


// ==========================================
// 6. Charger les clients du jeu de test
// ==========================================

async function chargerClientsTest() {

    selectClient.disabled = true;

    selectClient.replaceChildren();

    const chargement = document.createElement("option");
    chargement.value = "";
    chargement.textContent = "Chargement des clients...";

    selectClient.appendChild(chargement);

    try {

        const taillePage = 500;
        let debut = 0;
        let total = 0;

        const fragment = document.createDocumentFragment();

        do {

            const reponse = await fetch(
                "/clients-test?debut="
                + debut
                + "&limite="
                + taillePage
            );

            if (!reponse.ok) {
                throw new Error(
                    "Impossible de charger les clients : "
                    + reponse.status
                );
            }

            const donnees = await reponse.json();

            total = donnees.total;

            if (donnees.clients.length === 0) {
                break;
            }

            for (const client of donnees.clients) {

                const option = document.createElement(
                    "option"
                );

                option.value = String(client.id);

                option.textContent =
                    client.nom
                    + " - Age : " + client.age
                    + " - "
                    + traduireOption(
                        "EmploymentStatus",
                        client.emploi
                    );

                fragment.appendChild(option);
            }

            debut += donnees.clients.length;

        } while (debut < total);

        selectClient.replaceChildren();

        const premiereOption = document.createElement(
            "option"
        );

        premiereOption.value = "";
        premiereOption.textContent =
            "Choisir un client parmi " + total;

        selectClient.appendChild(premiereOption);
        selectClient.appendChild(fragment);

        selectClient.disabled = false;

    } catch (erreur) {

        selectClient.replaceChildren();

        const optionErreur = document.createElement(
            "option"
        );

        optionErreur.textContent =
            "Erreur de chargement";

        selectClient.appendChild(optionErreur);

        detailsClient.textContent = erreur.message;

        afficherMessage(
            "Erreur : " + erreur.message,
            "erreur"
        );
    }
}


// ==========================================
// 7. Afficher les informations d'un client
// ==========================================

const libellesChamps = {
    Age: "Age",
    EmploymentStatus: "Situation professionnelle",
    AnnualIncome: "Revenu annuel ($)",
    MaritalStatus: "Situation matrimoniale",
    AccountBalance: "Solde bancaire ($)",
    CreditScore: "Score de credit"
};

function afficherDetails(informations) {

    detailsClient.replaceChildren();

    const grille = document.createElement("div");
    grille.className = "details-grille";

    for (const [nom, libelle] of Object.entries(
        libellesChamps
    )) {

        const element = document.createElement("div");
        element.className = "detail-item";

        const titre = document.createElement("span");
        titre.className = "detail-label";
        titre.textContent = libelle;

        const valeur = document.createElement("span");
        valeur.className = "detail-valeur";

        let contenu = informations[nom];

        if (
            nom === "EmploymentStatus"
            || nom === "MaritalStatus"
        ) {
            contenu = traduireOption(nom, contenu);
        }

        valeur.textContent = contenu == null
            ? "Non disponible"
            : String(contenu);

        element.appendChild(titre);
        element.appendChild(valeur);

        grille.appendChild(element);
    }

    detailsClient.appendChild(grille);
}


// ==========================================
// 8. Selectionner un client du jeu de test
// ==========================================

selectClient.addEventListener(
    "change",
    async function () {

        const id = selectClient.value;

        clientSelectionne = null;
        boutonTest.disabled = true;

        if (id === "") {

            detailsClient.textContent =
                "Selectionnez un client pour afficher "
                + "ses informations.";

            afficherMessage(
                "Selectionnez un client et lancez "
                + "la prediction."
            );

            return;
        }

        detailsClient.textContent =
            "Chargement des informations...";

        afficherMessage(
            "Client selectionne. Chargement en cours..."
        );

        try {

            const reponse = await fetch(
                "/clients-test/" + id
            );

            const donnees = await reponse.json();

            if (!reponse.ok) {
                throw new Error(
                    JSON.stringify(donnees.detail)
                );
            }

            // Eviter d'afficher un ancien client
            // si la selection change rapidement.

            if (selectClient.value !== id) {
                return;
            }

            clientSelectionne = donnees.id;

            afficherDetails(donnees.informations);

            boutonTest.disabled = false;

            afficherMessage(
                "Informations chargees. Cliquez sur "
                + "Predire pour ce client."
            );

        } catch (erreur) {

            if (selectClient.value !== id) {
                return;
            }

            detailsClient.textContent =
                "Erreur : " + erreur.message;

            afficherMessage(
                "Erreur : " + erreur.message,
                "erreur"
            );
        }
    }
);


// ==========================================
// 9. Afficher une prediction
// ==========================================

function afficherPrediction(prediction) {

    resultat.className =
        prediction.prediction === 1
            ? "resultat positif"
            : "resultat negatif";

    resultat.replaceChildren();

    const titre = document.createElement("strong");

    titre.textContent = prediction.resultat;

    const probabilite = document.createElement("div");

    probabilite.textContent =
        "Probabilite : "
        + (prediction.probabilite * 100).toFixed(2)
        + " %";

    const seuil = document.createElement("div");

    seuil.textContent =
        "Seuil de decision : "
        + (prediction.seuil * 100).toFixed(0)
        + " %";

    resultat.appendChild(titre);
    resultat.appendChild(probabilite);
    resultat.appendChild(seuil);

    if (prediction.mode === "jeu_test") {

        const client = document.createElement("div");

        client.textContent = prediction.client_nom;

        const reel = document.createElement("div");

        reel.textContent =
            "Resultat reel : "
            + prediction.resultat_reel;

        const comparaison = document.createElement("div");

        comparaison.style.fontWeight = "bold";

        comparaison.textContent =
            prediction.prediction_correcte
                ? "Prediction correcte"
                : "Prediction incorrecte";

        resultat.appendChild(client);
        resultat.appendChild(reel);
        resultat.appendChild(comparaison);
    }

    if (prediction.mode === "manuel") {

        const remarque = document.createElement("div");

        remarque.textContent =
            "Simulation basee sur 6 variables saisies "
            + "et "
            + prediction.variables_estimees
            + " variables estimees.";

        resultat.appendChild(remarque);
    }
}


// ==========================================
// 10. Predire un client du jeu de test
// ==========================================

boutonTest.addEventListener(
    "click",
    async function () {

        if (clientSelectionne === null) {
            return;
        }

        const id = clientSelectionne;

        boutonTest.disabled = true;
        boutonTest.textContent = "Prediction en cours...";

        afficherMessage(
            "Analyse du client du jeu de test..."
        );

        try {

            const reponse = await fetch(
                "/predict-test/" + id,
                {
                    method: "POST"
                }
            );

            const prediction = await reponse.json();

            if (!reponse.ok) {
                throw new Error(
                    JSON.stringify(prediction.detail)
                );
            }

            if (clientSelectionne !== id) {
                return;
            }

            afficherPrediction(prediction);

        } catch (erreur) {

            afficherMessage(
                "Erreur : " + erreur.message,
                "erreur"
            );

        } finally {

            boutonTest.disabled =
                clientSelectionne === null;

            boutonTest.textContent =
                "Predire pour ce client";
        }
    }
);


// ==========================================
// 11. Lire les 6 valeurs manuelles
// ==========================================

function lireClient() {

    return {

        Age: Number(
            document.getElementById("Age").value
        ),

        EmploymentStatus:
            document.getElementById(
                "EmploymentStatus"
            ).value,

        AnnualIncome: Number(
            document.getElementById(
                "AnnualIncome"
            ).value
        ),

        MaritalStatus:
            document.getElementById(
                "MaritalStatus"
            ).value,

        AccountBalance: Number(
            document.getElementById(
                "AccountBalance"
            ).value
        ),

        CreditScore: Number(
            document.getElementById(
                "CreditScore"
            ).value
        )
    };
}


// ==========================================
// 12. Prediction manuelle
// ==========================================

formulaire.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();

        const client = lireClient();

        bouton.disabled = true;
        bouton.textContent = "Prediction en cours...";

        afficherMessage(
            "Analyse du nouveau client en cours..."
        );

        try {

            const reponse = await fetch(
                "/predict-simple",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(client)
                }
            );

            const prediction = await reponse.json();

            if (!reponse.ok) {
                throw new Error(
                    JSON.stringify(prediction.detail)
                );
            }

            afficherPrediction(prediction);

        } catch (erreur) {

            afficherMessage(
                "Erreur : " + erreur.message,
                "erreur"
            );

        } finally {

            bouton.disabled = false;
            bouton.textContent =
                "Predire la souscription";
        }
    }
);


// ==========================================
// 13. Reinitialiser
// ==========================================

formulaire.addEventListener("reset", function () {

    afficherMessage(
        "Remplissez le formulaire et cliquez "
        + "sur Predire la souscription."
    );
});


// ==========================================
// 14. Demarrage
// ==========================================

changerMode("test");
chargerOptions();
chargerClientsTest();
