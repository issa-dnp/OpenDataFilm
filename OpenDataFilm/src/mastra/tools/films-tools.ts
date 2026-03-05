import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { MongoClient, ObjectId } from 'mongodb';

const client = new MongoClient('mongodb://localhost:27017');
const db = client.db('opendata_films');
const movies = db.collection('movies');

const TMDB_KEY = process.env.TMDB_API_KEY || '';
const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w300';

// ─── Tool 1 : Chercher et AJOUTER un film via TMDB ───
export const addFilmToCollection = createTool({
  id: 'add-film-to-collection',
  description: `Cherche un film sur TMDB par son titre et l'ajoute a la collection de l'utilisateur.
    Utilise cet outil quand l'utilisateur dit qu'il a vu un film, qu'il veut ajouter un film,
    ou qu'il recommande un film.`,
  inputSchema: z.object({
    title: z.string().describe('Le titre du film a chercher et ajouter'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
    film: z.object({
      title: z.string(),
      year: z.number(),
      genres: z.array(z.string()),
      rating: z.number(),
      synopsis: z.string(),
      poster: z.string(),
    }).optional(),
  }),
  execute: async ({ title }) => {
    try {
      // Chercher sur TMDB
      const searchUrl = `${TMDB_BASE}/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(title)}&language=fr-FR`;
      const searchRes = await fetch(searchUrl);
      const searchData = await searchRes.json() as any;

      if (!searchData.results || searchData.results.length === 0) {
        return { success: false, message: `Aucun film trouve pour "${title}" sur TMDB` };
      }

      const tmdbFilm = searchData.results[0];

      // Recuperer les details avec genres
      const detailUrl = `${TMDB_BASE}/movie/${tmdbFilm.id}?api_key=${TMDB_KEY}&language=fr-FR`;
      const detailRes = await fetch(detailUrl);
      const detail = await detailRes.json() as any;

      // Verifier si deja dans la collection
      const existing = await movies.findOne({ tmdb_id: tmdbFilm.id });
      if (existing) {
        return {
          success: false,
          message: `"${detail.title}" est deja dans ta collection !`,
          film: {
            title: existing.title,
            year: existing.year,
            genres: existing.genres,
            rating: existing.rating,
            synopsis: existing.synopsis || '',
            poster: existing.poster || '',
          }
        };
      }

      // Construire le document
      const filmDoc = {
        tmdb_id: tmdbFilm.id,
        title: detail.title,
        original_title: detail.original_title,
        year: new Date(detail.release_date).getFullYear() || 0,
        genres: detail.genres?.map((g: any) => g.name) || [],
        rating: Math.round((detail.vote_average || 0) * 10) / 10,
        synopsis: detail.overview || '',
        poster: detail.poster_path ? `${TMDB_IMG}${detail.poster_path}` : '',
        backdrop: detail.backdrop_path ? `https://image.tmdb.org/t/p/w780${detail.backdrop_path}` : '',
        runtime: detail.runtime || 0,
        added_at: new Date(),
      };

      await movies.insertOne(filmDoc);

      return {
        success: true,
        message: `"${filmDoc.title}" (${filmDoc.year}) a ete ajoute a ta collection !`,
        film: {
          title: filmDoc.title,
          year: filmDoc.year,
          genres: filmDoc.genres,
          rating: filmDoc.rating,
          synopsis: filmDoc.synopsis,
          poster: filmDoc.poster,
        }
      };
    } catch (error) {
      return { success: false, message: `Erreur lors de la recherche: ${error}` };
    }
  },
});

// ─── Tool 2 : Supprimer un film de la collection ───
export const removeFilmFromCollection = createTool({
  id: 'remove-film-from-collection',
  description: `Supprime un film de la collection de l'utilisateur par son titre.
    Utilise cet outil quand l'utilisateur veut retirer/supprimer un film de sa liste.`,
  inputSchema: z.object({
    title: z.string().describe('Le titre du film a supprimer'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  execute: async ({ title }) => {
    const result = await movies.deleteOne({
      title: { $regex: title, $options: 'i' }
    });

    if (result.deletedCount > 0) {
      return { success: true, message: `"${title}" a ete supprime de ta collection.` };
    }
    return { success: false, message: `"${title}" n'a pas ete trouve dans ta collection.` };
  },
});

// ─── Tool 3 : Lister tous les films de la collection ───
export const listMyFilms = createTool({
  id: 'list-my-films',
  description: `Liste tous les films dans la collection de l'utilisateur.
    Utilise cet outil quand l'utilisateur demande de voir ses films, sa collection, ou sa liste.`,
  inputSchema: z.object({}),
  outputSchema: z.object({
    films: z.array(z.object({
      title: z.string(),
      year: z.number(),
      rating: z.number(),
      genres: z.array(z.string()),
    })),
    count: z.number(),
  }),
  execute: async () => {
    const results = await movies.find({}).sort({ added_at: -1 }).toArray();
    return {
      films: results.map(f => ({
        title: f.title,
        year: f.year || 0,
        rating: f.rating || 0,
        genres: f.genres || [],
      })),
      count: results.length,
    };
  },
});

// ─── Tool 4 : Chercher par genre ───
export const searchByGenre = createTool({
  id: 'search-by-genre',
  description: 'Rechercher des films par genre dans la collection (ex: Science-Fiction, Action, Drame)',
  inputSchema: z.object({
    genre: z.string().describe('Le genre a rechercher'),
  }),
  outputSchema: z.object({
    films: z.array(z.object({
      title: z.string(),
      year: z.number(),
      rating: z.number(),
      genres: z.array(z.string()),
    })),
  }),
  execute: async ({ genre }) => {
    const results = await movies.find({
      genres: { $regex: genre, $options: 'i' }
    }).toArray();
    return {
      films: results.map(f => ({
        title: f.title,
        year: f.year || 0,
        rating: f.rating || 0,
        genres: f.genres || [],
      })),
    };
  },
});

// ─── Tool 5 : Films les mieux notes ───
export const getTopRated = createTool({
  id: 'get-top-rated',
  description: 'Obtenir les films les mieux notes avec une note minimum',
  inputSchema: z.object({
    minNote: z.number().describe('La note minimum (ex: 8, 8.5, 9)'),
  }),
  outputSchema: z.object({
    films: z.array(z.object({
      title: z.string(),
      rating: z.number(),
      year: z.number(),
    })),
  }),
  execute: async ({ minNote }) => {
    const results = await movies.find({ rating: { $gte: minNote } }).sort({ rating: -1 }).toArray();
    return {
      films: results.map(f => ({
        title: f.title,
        rating: f.rating || 0,
        year: f.year || 0,
      })),
    };
  },
});

// ─── Tool 6 : Recherche dans les synopsis ───
export const searchBySynopsis = createTool({
  id: 'search-by-synopsis',
  description: 'Rechercher des films par mot-cle dans le synopsis (ex: robots, espace, crime, reves)',
  inputSchema: z.object({
    keyword: z.string().describe('Le mot-cle a chercher dans les synopsis'),
  }),
  outputSchema: z.object({
    films: z.array(z.object({
      title: z.string(),
      synopsis: z.string(),
      rating: z.number(),
    })),
  }),
  execute: async ({ keyword }) => {
    const results = await movies.find({
      synopsis: { $regex: keyword, $options: 'i' }
    }).toArray();
    return {
      films: results.map(f => ({
        title: f.title,
        synopsis: f.synopsis || '',
        rating: f.rating || 0,
      })),
    };
  },
});

// Export la collection pour les routes custom
export { movies };
