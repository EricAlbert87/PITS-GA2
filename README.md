# PITS — Équipe GA2 | SEG 3501, livrable 3

Prototype local pédagogique, français. Angular 20.1 / TypeScript, Spring Boot 3.5.3 / Java 21 / Gradle 8.14.3, MySQL 8.4, Nginx, Docker Compose et Kubernetes. Aucune donnée réelle : le prototype ne comprend ni authentification ni chiffrement de bout en bout et ne constitue pas un logiciel fiscal validé.

## Démarrer (Mac, Windows ou Linux avec Docker Desktop)

Dans le dossier `PITS-GA2` (après extraction) :

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f pits-api
```

Ouvrir http://localhost:4100 (API: http://localhost:8080/api/state ; santé: http://localhost:8080/actuator/health). Attendre que l’API soit prête avant d'actualiser. Première compilation: Internet nécessaire pour les images et dépendances. Une fois installé, l'application ne contacte ni courtier ni service fiscal externe. `docker compose down` arrête les conteneurs et conserve les données. `docker compose down -v` supprime **toutes** les données de démonstration; à faire uniquement pour repartir à zéro. Si le port est occupé, arrêter l'ancien projet SEG 3502 ou changer uniquement le port hôte dans compose.yaml.

## Démonstration

1. Tableau de bord : encaisse 32 400 CAD, actifs 15 000 CAD, exposition brute 22 150 CAD, couverture nette 25 250 CAD. XYZ put OTM, ABC put ITM.
2. Importation : sélectionner `exemples/import-demo.csv`, analyser. Sur une base neuve : 3 valides, 1 doublon, 1 erreur; confirmer les 3 lignes. Réimporter : 0 valide, 4 doublons, 1 erreur. Le XLSX contient les mêmes lignes, donc ne pas l'importer en premier si l'on souhaite reproduire le scénario CSV.
3. Rapport annuel : sur base neuve, gain 1180, dividendes 420, intérêts 80, revenus étrangers 135, primes expirées 440. Après import, dividendes 547. Cliquer sur D03 « Voir le calcul » (5790 − 4610 = 1180). Comparer les gains à 1200 (écart −20). Télécharger CSV, Markdown et dossier JSON.
4. Positions : sur base neuve XYZ = 100 unités, PBR total 4610, PBR par unité 46,10, coût économique 41,70. Simuler 10 unités à 60 CAD, frais 5 CAD : 134 CAD. Après import, 110 unités, PBR 5115 CAD, coût unitaire affiché 46,50; simulation 130 CAD. La simulation n'enregistre aucune vente.
5. Transactions : filtrer, corriger avec justification, consulter le journal. Paramètres : créer un compte, saisir des liquidités, créer une option avec un identifiant propre.

## Tests

```sh
# Test du noyau Java, sans dépendances externes (JDK 21)
mkdir -p /tmp/pits-core
javac -d /tmp/pits-core backend/src/main/java/ca/pits/Domain.java scripts/CoreCheck.java
java -cp /tmp/pits-core CoreCheck
# Test API après démarrage (base de démonstration)
python3 scripts/smoke.py
# Test Gradle dans un conteneur de compilation (Docker)
docker run --rm -v "$PWD/backend:/app" -w /app gradle:8.14.3-jdk21 gradle --no-daemon test
```

Le contrôle Java autonome a été exécuté avec succès pendant la génération (11 assertions). Tests Gradle, API, Angular et Kubernetes à exécuter sur la machine de l'équipe : Docker et accès aux dépôts indisponibles dans l'environnement de génération. Pas de Gradle Wrapper inclus : Docker fournit Gradle. Le projet ne prétend pas avoir passé ces tests non exécutés.

## Kubernetes (Minikube)

Arrêter Compose pour éviter les conflits de ports, démarrer Docker Desktop. Depuis la racine :

```sh
docker compose down
minikube start --driver=docker
docker build -t pits-api:1.0 backend
docker build -t pits-web:1.0 frontend
minikube image load pits-api:1.0
minikube image load pits-web:1.0
kubectl apply -f k8s/pits.yaml
kubectl get pods,svc,pvc
kubectl rollout status deployment/mysql --timeout=300s
kubectl rollout status deployment/pits-api --timeout=300s
kubectl rollout status deployment/pits-web --timeout=300s
kubectl port-forward svc/pits-web 4100:4100
```

Dans un autre terminal, si nécessaire: `kubectl port-forward svc/pits-api 8080:8080`. Puis ouvrir localhost:4100. Base Kubernetes distincte de Compose. Pour montrer l'auto-rétablissement, `kubectl delete pod -l app=pits-web` puis `kubectl get pods -w`; le Deployment recrée un pod, relancer le port-forward s'il s'interrompt. Ne pas effacer le PVC si vous souhaitez conserver les données. Une seule réplique API afin de limiter les écritures concurrentes dans ce prototype.

## Helix ALM

Les CSV de `helix/` sont des fichiers d'échange, pas un export natif Helix. Importer les buts, récits, exigences (dans cet ordre), mapper les champs puis créer des liens natifs selon `04-liens.csv`. Les 40 exigences, 13 buts et 14 récits (12 conservés, 2 proposés) forment 121 liens proposés. La vérification locale de la couverture ne prouve pas leur création dans Helix. Les états d'implémentation reflètent le code fourni, pas une recette terminée. Les valeurs « À réviser » ne doivent pas être remplacées par « Validée » avant revue.

## Limites

Format d'import normalisé (aucun adaptateur Questrade/Wealthsimple réel); identifiants globaux stables fournis; classification par type explicite et exclusion, pas de règles apprises; PBR moyen de titres identiques non enregistrés agrégé avec hypothèses simplifiées; pas de suivi complet des événements d'options, de pertes apparentes définitives, d'impôt payable, d'identité fiscale ou de reprise des versions historiques; taux/prix fournis manuellement; date de démonstration figée au 30 novembre 2026. Pas de TLS, de chiffrement au repos ni d'authentification. Aucune mesure de performance effectuée. Utiliser des données fictives seulement. Les mots de passe Compose/Kubernetes sont des valeurs de démonstration, pas des secrets de production.
