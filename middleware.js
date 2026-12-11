// Routing Middleware de Vercel: según el dominio se sirve una portada distinta.
// getforth.ai → página de empresas (/empresas/); lucianomusella.com → sitio de siempre.
// (Las reescrituras de vercel.json no sirven aquí: un archivo existente, como /index.html, les gana.)
export const config = { matcher: ['/', '/agenda', '/agenda/'] };

const EMPRESAS = { '/': '/empresas/', '/agenda': '/empresas/agenda/', '/agenda/': '/empresas/agenda/' };

export default function middleware(request) {
  const url = new URL(request.url);
  const host = (request.headers.get('host') || url.hostname).toLowerCase();
  if (host === 'getforth.ai' && EMPRESAS[url.pathname]) {
    return new Response(null, { headers: { 'x-middleware-rewrite': new URL(EMPRESAS[url.pathname] + url.search, url).toString() } });
  }
  return new Response(null, { headers: { 'x-middleware-next': '1' } });
}
