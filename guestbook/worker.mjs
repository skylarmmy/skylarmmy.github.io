export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowed = origin === env.SITE_ORIGIN;
    const headers = {
      'Cache-Control': 'no-store',
      Vary: 'Origin',
      ...(allowed ? { 'Access-Control-Allow-Origin': origin } : {}),
    };
    const json = (data, status = 200) => Response.json(data, { status, headers });

    if (new URL(request.url).pathname !== '/messages') return json({}, 404);
    if (request.method === 'OPTIONS' && allowed) {
      return new Response(null, {
        status: 204,
        headers: {
          ...headers,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    try {
      if (request.method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT name, body, approved_at FROM messages WHERE approved_at IS NOT NULL ORDER BY approved_at DESC, id DESC LIMIT 100'
        ).all();
        return json(results);
      }
      if (request.method !== 'POST') return json({}, 405);
      if (!allowed) return json({}, 403);

      const key = request.headers.get('CF-Connecting-IP') ?? 'local';
      if (!(await env.SUBMISSIONS.limit({ key })).success) return json({}, 429);

      const reader = request.body?.getReader();
      if (!reader) return json({}, 400);

      const decoder = new TextDecoder();
      let input = '';
      let bytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 8192) {
          await reader.cancel();
          return json({}, 413);
        }
        input += decoder.decode(value, { stream: true });
      }

      let fields;
      try {
        fields = JSON.parse(input + decoder.decode());
      } catch {
        return json({}, 400);
      }

      if (typeof fields?.name !== 'string' || typeof fields?.body !== 'string') {
        return json({}, 400);
      }
      const name = fields.name.trim();
      const body = fields.body.trim();
      if (name.length > 60 || !body || body.length > 1000) return json({}, 400);

      await env.DB.prepare('INSERT INTO messages (name, body) VALUES (?, ?)')
        .bind(name, body).run();
      return json({}, 201);
    } catch (error) {
      console.error('Guestbook request failed', error);
      return json({}, 500);
    }
  },
};
