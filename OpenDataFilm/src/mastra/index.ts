import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { registerApiRoute } from '@mastra/core/server';
import { filmsAgent } from './agents/films-agent';
import { movies } from './tools/films-tools';

// Route API custom : lister les films (pour le panneau gauche)
const filmsListRoute = registerApiRoute('/films', {
  method: 'GET',
  handler: async (c) => {
    const allFilms = await movies.find({}).sort({ added_at: -1 }).toArray();
    const data = allFilms.map(f => ({
      _id: f._id.toString(),
      title: f.title,
      year: f.year || 0,
      genres: f.genres || [],
      rating: f.rating || 0,
      synopsis: f.synopsis || '',
      poster: f.poster || '',
      runtime: f.runtime || 0,
    }));
    return c.json(data);
  },
});

// Route API custom : supprimer un film par ID (pour le bouton supprimer)
const filmsDeleteRoute = registerApiRoute('/films/:id', {
  method: 'DELETE',
  handler: async (c) => {
    const { ObjectId } = await import('mongodb');
    const id = c.req.param('id');
    const result = await movies.deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount > 0) {
      return c.json({ success: true });
    }
    return c.json({ success: false, error: 'Film non trouve' }, 404);
  },
});

export const mastra = new Mastra({
  agents: { filmsAgent },
  server: {
    cors: {
      origin: '*',
      allowMethods: ['GET', 'POST', 'DELETE'],
      allowHeaders: ['Content-Type'],
    },
    apiRoutes: [filmsListRoute, filmsDeleteRoute],
  },
  storage: new LibSQLStore({
    id: 'mastra-storage',
    url: 'file:./mastra.db',
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
