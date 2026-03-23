export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // API: Get all brand states
    if (path === '/api/state' && request.method === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM brand_state').all();
      const state = {};
      for (const row of results) {
        state[row.id] = { done: !!row.done, stage: row.stage, notes: row.notes };
      }
      return new Response(JSON.stringify(state), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    // API: Update a brand's state
    if (path.startsWith('/api/state/') && request.method === 'PUT') {
      const id = decodeURIComponent(path.replace('/api/state/', ''));
      if (!id) {
        return new Response('Missing id', { status: 400, headers: corsHeaders });
      }
      const body = await request.json();
      const done = body.done ? 1 : 0;
      const stage = body.stage || 'New';
      const notes = body.notes || '';

      await env.DB.prepare(
        `INSERT INTO brand_state (id, done, stage, notes) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET done=excluded.done, stage=excluded.stage, notes=excluded.notes`
      ).bind(id, done, stage, notes).run();

      return new Response(JSON.stringify({ ok: true }), {
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    // Let Cloudflare Assets handle static files (index.html etc.)
    return env.ASSETS.fetch(request);
  },
};
