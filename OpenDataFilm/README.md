# OpenDataFilm - CineBot

Agent IA conversationnel pour gerer une collection de films, construit avec **Mastra**, **MongoDB** et l'API **TMDB**.

## Apercu

CineBot est un assistant cinema qui permet de :
- Ajouter des films a sa collection via une simple conversation ("j'ai vu Inception")
- Supprimer, rechercher et filtrer ses films (par genre, note, mot-cle)
- Enrichir automatiquement chaque film avec les donnees TMDB (synopsis, poster, note, genres)
- Visualiser sa collection dans une interface web style Crunchyroll

## Stack technique

| Techno | Role |
|--------|------|
| **Mastra** | Framework agent IA (TypeScript) |
| **Google Gemini 2.5 Pro** | LLM pour le chatbot |
| **MongoDB** | Base de donnees NoSQL (via Docker) |
| **TMDB API** | Donnees films (affiches, synopsis, notes) |
| **HTML/CSS/JS** | Interface frontend (dark theme) |

## Architecture

```
OpenDataFilm/
├── docker-compose.yml              # MongoDB (Docker)
└── OpenDataFilm/
    ├── .env                         # Cles API
    ├── public/
    │   └── index.html               # Interface web (collection + chat)
    └── src/mastra/
        ├── index.ts                 # Config Mastra + routes API
        ├── agents/
        │   └── films-agent.ts       # CineBot (agent IA)
        └── tools/
            └── films-tools.ts       # 6 outils (TMDB + CRUD MongoDB)
```

## Installation

### 1. Prerequis
- [Docker](https://www.docker.com/) installe
- [Node.js](https://nodejs.org/) v18+
- Cles API : [Google AI](https://aistudio.google.com/apikey) + [TMDB](https://www.themoviedb.org/settings/api)

### 2. Lancer MongoDB
```bash
docker compose up -d
```

### 3. Installer les dependances
```bash
cd OpenDataFilm
npm install
```

### 4. Configurer les cles API
Creer un fichier `.env` dans `OpenDataFilm/` :
```
GOOGLE_GENERATIVE_AI_API_KEY=ta_cle_google
TMDB_API_KEY=ta_cle_tmdb
```

### 5. Lancer le projet
```bash
# Terminal 1 : backend Mastra
npm run dev

# Terminal 2 : frontend
cd public && python3 -m http.server 3000
```

Ouvrir http://localhost:3000 dans le navigateur.

## Les 6 outils de CineBot

| Outil | Declencheur | Action |
|-------|-------------|--------|
| `addFilmToCollection` | "j'ai vu Interstellar" | Cherche sur TMDB + ajoute en base |
| `removeFilmFromCollection` | "supprime Inception" | Retire le film de la collection |
| `listMyFilms` | "mes films" | Liste toute la collection |
| `searchByGenre` | "mes films d'action" | Filtre par genre |
| `getTopRated` | "mes meilleurs films" | Films au-dessus d'une note |
| `searchBySynopsis` | "films sur l'espace" | Recherche par mot-cle dans les synopsis |

## Contexte

Projet realise dans le cadre d'un cours NoSQL — couvrant Docker, MongoDB (CRUD, aggregations, index) et l'integration d'un agent IA avec Mastra.
