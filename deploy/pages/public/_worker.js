export default {
  fetch(request, env) {
    // Only the production hostname exposes the app; deployment aliases stay private.
    if (new URL(request.url).hostname !== 'hinhhoc3d.pages.dev') {
      return new Response('Not found', { status: 404 });
    }
    // Service bindings preserve the public URL, body, cookies, and streamed response.
    return env.APP.fetch(request);
  },
};
