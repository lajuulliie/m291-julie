// ---------- Éléments de la page ----------
const conteneur = document.getElementById("liste-cartes");
const champRecherche = document.getElementById("recherche");
const filtreGenre = document.getElementById("filtre-genre");
const filtrePages = document.getElementById("filtre-pages");
const formulaire = document.getElementById("form-suggestion");
const zoneErreurs = document.getElementById("erreurs");
const confirmation = document.getElementById("confirmation");
const dialogue = document.getElementById("dialogue-suggestion");
const btnOuvrir = document.getElementById("btn-ouvrir-formulaire");
const btnFermer = document.getElementById("btn-fermer-formulaire");

// La "pile en mémoire" : tous les livres, jamais modifiés par le filtre
let tousLesLivres = [];

// ---------- Petites fonctions utiles ----------
// Première lettre en majuscule pour l'affichage du genre
function majuscule(texte) {
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

// "roman policier" devient "genre-roman-policier" (classe CSS de la couverture)
function classeGenre(genre) {
  return "genre-" + genre.replace(/\s+/g, "-");
}

// Empêche qu'un texte tapé dans le formulaire soit lu comme du HTML
function echapper(texte) {
  return String(texte)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Anti-rebond : attend la fin de la frappe avant d'agir
function debounce(action, attenteMs) {
  let minuteur;
  return function () {
    clearTimeout(minuteur);
    minuteur = setTimeout(action, attenteMs);
  };
}

// Micro-interaction 3 : feedback "c'est pris en compte" (classe ajoutée 300 ms)
function retourClic(bouton) {
  bouton.classList.add("pris");
  setTimeout(function () {
    bouton.classList.remove("pris");
  }, 300);
}

// ---------- Affichage ----------
function afficherLivres(liste) {
  // Aucun résultat : message + bouton pour réinitialiser
  if (liste.length === 0) {
    conteneur.innerHTML = `
      <div class="etat-vide">
        <p>Aucun livre ne correspond à votre recherche.</p>
        <button type="button" id="btn-reset" class="btn-reset">Réinitialiser les filtres</button>
      </div>`;
    return;
  }

  conteneur.innerHTML = liste.map(function (livre) {
    return `
      <article class="carte ${classeGenre(livre.genre)}">
        <p class="genre">${majuscule(echapper(livre.genre))}</p>
        <div class="couverture" aria-hidden="true"><span class="couv-titre">${echapper(livre.titre)}</span><span class="couv-auteur">${echapper(livre.auteur)}</span></div>
        <h3><a href="#" class="carte-lien">${echapper(livre.titre)}</a></h3>
        <p class="auteur">${echapper(livre.auteur)}</p>
        <p class="pages">${livre.pages} pages</p>
      </article>`;
  }).join("");
}

// ---------- Filtres ----------
// Vrai si le nombre de pages entre dans la tranche choisie
function dansTranche(pages, tranche) {
  if (tranche === "moins-200") return pages < 200;
  if (tranche === "200-299") return pages >= 200 && pages <= 299;
  if (tranche === "300-399") return pages >= 300 && pages <= 399;
  if (tranche === "400-plus") return pages >= 400;
  return true; // "tous"
}

// Feedback : un filtre différent de "Tous" est mis en évidence
function majFiltresActifs() {
  filtreGenre.classList.toggle("actif", filtreGenre.value !== "tous");
  filtrePages.classList.toggle("actif", filtrePages.value !== "tous");
}

function filtrer() {
  majFiltresActifs();
  if (tousLesLivres.length === 0) return;

  const texte = champRecherche.value.trim().toLowerCase();
  const genre = filtreGenre.value;
  const tranche = filtrePages.value;

  const resultat = tousLesLivres.filter(function (livre) {
    const okTitre = livre.titre.toLowerCase().includes(texte);
    const okGenre = genre === "tous" || livre.genre === genre;
    const okPages = dansTranche(livre.pages, tranche);
    return okTitre && okGenre && okPages;
  });

  afficherLivres(resultat);
}

function reinitialiser() {
  champRecherche.value = "";
  filtreGenre.value = "tous";
  filtrePages.value = "tous";
  majFiltresActifs();
  afficherLivres(tousLesLivres);
}

// ---------- Les "sonnettes" (événements) ----------
champRecherche.addEventListener("input", debounce(filtrer, 300));
filtreGenre.addEventListener("change", filtrer);
filtrePages.addEventListener("change", filtrer);

// Le bouton "Réinitialiser" est créé par le JS : on écoute le conteneur
conteneur.addEventListener("click", function (e) {
  if (e.target.id === "btn-reset") {
    reinitialiser();
  }
});

// ---------- Fenêtre du formulaire (ouvrir / fermer) ----------
btnOuvrir.addEventListener("click", function () {
  zoneErreurs.hidden = true;     // on repart d'un formulaire propre
  confirmation.hidden = true;
  dialogue.showModal();          // ouvre la fenêtre
});

btnFermer.addEventListener("click", function () {
  dialogue.close();              // ferme la fenêtre (la touche Échap marche aussi)
});

// ---------- Formulaire "Suggérer un livre" ----------
formulaire.addEventListener("submit", function (e) {
  e.preventDefault(); // ne recharge pas la page

  const data = new FormData(formulaire);
  const titre = data.get("titre").trim();
  const auteur = data.get("auteur").trim();
  const genre = data.get("genre");
  const pages = Number(data.get("pages"));

  const erreurs = [];
  if (titre.length < 2) {
    erreurs.push("Le titre doit faire au moins 2 caractères.");
  }
  if (auteur.length < 2) {
    erreurs.push("L'auteur doit faire au moins 2 caractères.");
  }
  if (genre === "") {
    erreurs.push("Choisissez un genre.");
  }
  if (!Number.isInteger(pages) || pages < 10 || pages > 2000) {
    erreurs.push("Le nombre de pages doit être un nombre entier entre 10 et 2000.");
  }

  if (erreurs.length > 0) {
    zoneErreurs.innerHTML =
      "<p><strong>Erreur</strong></p><ul>" +
      erreurs.map(function (message) { return "<li>" + message + "</li>"; }).join("") +
      "</ul>";
    zoneErreurs.hidden = false;
    confirmation.hidden = true;
    return;
  }

  // Ajout en mémoire (disparaît au rechargement de la page)
  tousLesLivres.unshift({ titre: titre, auteur: auteur, genre: genre, pages: pages });
  reinitialiser();

  formulaire.reset();
  zoneErreurs.hidden = true;
  confirmation.hidden = false;
  retourClic(formulaire.querySelector('button[type="submit"]')); // feedback clic
});

// ---------- Chargement des données (atelier e3-3) ----------
// État 1 — Chargement
conteneur.innerHTML = "<p class='etat-chargement'>Chargement des livres en cours...</p>";

// Essaie d'abord ./data.json, puis ../data.json si le premier est introuvable
fetch("./data.json")
  .then(function (reponse) {
    if (reponse.ok) {
      return reponse;
    }
    return fetch("../data.json");
  })
  .then(function (reponse) {
    if (!reponse.ok) {
      throw new Error("Erreur de chargement : " + reponse.status);
    }
    return reponse.json();
  })
  .then(function (donnees) {
    // État 3 — Vide
    if (donnees.length === 0) {
      conteneur.innerHTML = "<p class='etat-vide'>Aucun livre enregistré pour le moment.</p>";
      return;
    }

    // État 2 — Succès
    tousLesLivres = donnees;
    afficherLivres(tousLesLivres);
  })
  .catch(function (erreur) {
    // État 4 — Erreur
    console.error("Détail technique :", erreur);
    conteneur.innerHTML = "<p class='etat-erreur'>⚠️ Impossible de charger les livres. Vérifiez votre connexion et la présence du fichier data.json, puis réessayez.</p>";
  });