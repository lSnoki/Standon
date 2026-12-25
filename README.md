# Standon

## 1. Présentation du projet

**Standon** est une application web destinée à faciliter l'organisation et la participation à des événements et conventions.

Elle permet aux visiteurs de découvrir les événements et leurs lieux, aux exposants de réserver des espaces et de concevoir leur kiosque en 3D, ainsi qu'aux administrateurs de gérer le contenu de la plateforme.

L'objectif principal est de proposer une expérience de réservation interactive grâce à la visualisation 3D des lieux et à un éditeur permettant de personnaliser l'aménagement des kiosques.

## 2. Fonctionnalités principales

L'application propose les fonctionnalités suivantes :

- Consultation des événements disponibles et de leurs informations.
- Visualisation interactive des lieux en 3D.
- Consultation des espaces d'exposition disponibles.
- Réservation et gestion des espaces d'exposition.
- Gestion du panier et confirmation des réservations.
- Création et modification de dispositions de kiosques en 3D.
- Sauvegarde et rechargement des dispositions créées.
- Vérification des limites de l'espace réservé lors de la conception d'un kiosque.
- Interface d'administration pour gérer les événements et les éléments associés.

## 3. Cas d'utilisation

Les cas d'utilisation suivants décrivent les principales interactions possibles avec l'application.

1. **En tant que visiteur**, je peux consulter la liste des événements et accéder aux détails de chaque événement.

2. **En tant que visiteur**, je peux visualiser le lieu d'un événement en 3D afin de découvrir son organisation et ses espaces.

3. **En tant qu'exposant**, je peux consulter les espaces d'exposition disponibles et sélectionner ceux que je souhaite réserver.

4. **En tant qu'exposant**, je peux gérer les espaces sélectionnés dans mon panier avant de confirmer ma réservation.

5. **En tant qu'exposant**, je peux consulter et gérer mes réservations afin de modifier ou d'annuler les espaces réservés.

6. **En tant qu'exposant**, je peux créer et personnaliser une disposition 3D de mon kiosque en ajoutant, déplaçant et faisant pivoter des éléments.

7. **En tant qu'exposant**, je peux sauvegarder et recharger mes dispositions de kiosque afin de reprendre mon travail ultérieurement.

8. **En tant qu'administrateur**, je peux gérer les événements, les modèles 3D, les espaces d'exposition et les marqueurs associés aux lieux.

## 4. Technologies utilisées

### Frontend

- **React** : création de l'interface utilisateur à partir de composants.
- **TypeScript** : typage et structuration du code frontend.
- **Vite** : environnement de développement et outil de compilation.
- **Three.js** : rendu et manipulation des éléments 3D.
- **React Three Fiber** : intégration de Three.js dans React.
- **Drei** : composants et outils complémentaires pour les scènes 3D.
- **Lucide React** : icônes de l'interface.

### Backend

- **Node.js** : environnement d'exécution JavaScript.
- **Express** : création de l'API REST.
- **Zod** : validation des données reçues par l'API.
- **bcrypt** : hachage et vérification des mots de passe.

### Base de données

- **MySQL** : stockage des comptes, événements, espaces, réservations et dispositions sauvegardées.

## 5. Architecture du projet

Le projet est organisé en plusieurs parties afin de séparer l'interface utilisateur, le serveur et la gestion des données.

### Frontend — `UI/`

Le dossier `UI/` contient l'application React.

- `src/App.tsx` : composant principal et gestion de la navigation.
- `src/api.ts` : centralisation des appels à l'API.
- `src/types.ts` : définitions des types TypeScript.
- `src/Viewer.tsx` : visualisation 3D du lieu.
- `src/pages/` : pages principales de l'application.
- `src/components/` : composants réutilisables.
- `src/styles.css` : styles de l'application.

Les principales pages sont :

- `EventsPage.tsx` : consultation des événements.
- `VenuePage.tsx` : visualisation du lieu.
- `StandsPage.tsx` : consultation des kiosques sauvegardés.
- `AuthPage.tsx` : connexion et authentification.
- `CartPage.tsx` : gestion du panier.
- `EditorPage.tsx` : éditeur de kiosques en 3D.
- `AdminPage.tsx` : interface d'administration.
- `NotFoundPage.tsx` : page affichée lorsqu'une route n'existe pas.

### Backend — `API/`

Le dossier `API/` contient le serveur et les routes de l'API.

Il est chargé de recevoir les requêtes du frontend, de vérifier les données, d'appliquer les règles métier et de communiquer avec la base de données.

Les routes sont organisées par domaine fonctionnel, notamment :

- Authentification.
- Accès aux données publiques.
- Gestion des utilisateurs et de leurs ressources.
- Administration.

Les fichiers de validation permettent de vérifier les données reçues avant leur traitement.

### Base de données

- `db.js` : connexion à la base de données MySQL.
- `init.sql` : création, initialisation de la structure de la base de données et insertion des données initiales.

## 6. Base de données

L'application utilise une base de données relationnelle MySQL afin de conserver les informations nécessaires à son fonctionnement.

Les principales tables sont :

| Table           | Description                                                       |
| --------------- | ----------------------------------------------------------------- |
| `account`       | Comptes utilisateurs, mots de passe hachés et rôles.              |
| `models`        | Modèles 3D utilisés dans l'application.                           |
| `event`         | Informations relatives aux événements.                            |
| `event_markers` | Marqueurs associés aux lieux et événements.                       |
| `spaces`        | Espaces d'exposition disponibles.                                 |
| `cart`          | Informations relatives aux paniers des utilisateurs.              |
| `saves`         | Dispositions de kiosques sauvegardées.                            |
| `save_spaces`   | Association entre les dispositions sauvegardées et leurs espaces. |

Les relations entre ces tables permettent notamment d'associer les utilisateurs à leurs réservations et leurs dispositions sauvegardées, ainsi que les événements à leurs lieux et espaces d'exposition.

Le script SQL `init.sql` permet de créer la structure de la base de données.

*Les routes exactes sont à compléter à partir des fichiers du backend.*

## 7. Authentification et autorisations

Standon dispose d'un système d'authentification permettant de distinguer les utilisateurs et les administrateurs.

Les mots de passe sont hachés à l'aide de `bcrypt` avant leur stockage dans la base de données.

Après authentification, un jeton permet d'identifier l'utilisateur lors de ses requêtes protégées.

Les autorisations dépendent du rôle de l'utilisateur et, lorsque nécessaire, de la propriété de la ressource demandée.

L'API distingue notamment :

- **401 Unauthorized** : la requête nécessite une authentification valide.
- **403 Forbidden** : l'utilisateur est authentifié, mais ne possède pas les autorisations nécessaires pour effectuer l'action.

Les fonctionnalités d'administration sont réservées aux comptes disposant du rôle administrateur.

## 8. Installation et lancement

### Prérequis

Avant de lancer le projet, il faut installer :

- Node.js et npm.
- MySQL.
- Un environnement permettant d'exécuter le serveur et le frontend.

### Installation

1. Cloner le dépôt du projet :

```bash
git clone [URL_DU_DEPOT]
cd [DOSSIER_DU_PROJET]
```

2. Installer les dépendances du backend :

```bash
npm install
```

### Démarrage

Démarrer le backend depuis la racine du projet :

```bash
node API/server.js
```

Démarrer ensuite le frontend dans un autre terminal :

```bash
npx vite
```

L'application frontend est normalement accessible à l'adresse :

`http://localhost:5173`

Le backend est normalement accessible à l'adresse :

`http://localhost:3000`/api

## 9. Comptes de démonstration

Les comptes suivants peuvent être utilisés pour tester les différents rôles de l'application.

| Rôle           | Adresse électronique     | Mot de passe           |
| -------------- | ------------------------ | ---------------------- |
| Administrateur | `admin@standon.local`    | `AdminStandon2026!`    |
| Exposant       | `exposant@standon.local` | `ExposantStandon2026!` |

Ces comptes sont destinés à l'environnement de démonstration local.

## 10. Fonctionnalité distinctive

La fonctionnalité distinctive de Standon est son éditeur de kiosques en 3D.

Contrairement à une interface de réservation classique, l'application permet aux exposants de visualiser et de personnaliser leur espace d'exposition directement dans un environnement tridimensionnel.

L'utilisateur peut notamment :

- Ajouter des modèles 3D à son kiosque.
- Déplacer les éléments dans l'espace.
- Modifier leur orientation.
- Supprimer des éléments.
- Vérifier que la disposition respecte les dimensions de l'espace réservé.
- Sauvegarder sa disposition pour la retrouver ultérieurement.

Cette fonctionnalité rend la préparation d'un espace d'exposition plus visuelle et interactive.
