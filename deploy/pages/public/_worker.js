export default {
  fetch(request, env) {
    // Only public hostnames expose the app; deployment aliases stay private.
    const publicHostnames = ['hinhhoc3d.pages.dev', 'hinhkhoithcs3d.com', 'www.hinhkhoithcs3d.com'];
    if (!publicHostnames.includes(new URL(request.url).hostname)) {
      return new Response('Not found', { status: 404 });
    }
    // Service bindings preserve the public URL, body, cookies, and streamed response.
    return env.APP.fetch(request);
  },
};
