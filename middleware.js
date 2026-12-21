// Routing Middleware de Vercel: según el dominio se sirve una portada distinta.
// getforth.ai → página de empresas (/empresas/); lucianomusella.com → sitio de siempre.
// (Las reescrituras de vercel.json no sirven aquí: un archivo existente, como /index.html, les gana.)
// Prueba A/B en la portada de getforth.ai: mitad ve la versión A (/empresas/) y mitad la B
// (/empresas/b/). La cookie "fv" deja a cada persona siempre en la misma; ?v=a o ?v=b la fija.
export const config = { matcher: ['/', '/agenda', '/agenda/'] };

const EMPRESAS = { '/': '/empresas/', '/agenda': '/empresas/agenda/', '/agenda/': '/empresas/agenda/' };
const VERSIONES = { A: '/empresas/', B: '/empresas/b/' };

export default function middleware(request) {
  const url = new URL(request.url);
  const host = (request.headers.get('host') || url.hostname).toLowerCase();
  if (host !== 'getforth.ai' || !EMPRESAS[url.pathname]) {
    return new Response(null, { headers: { 'x-middleware-next': '1' } });
  }
  const headers = new Headers();
  let destino = EMPRESAS[url.pathname];
  if (url.pathname === '/') {
    const pedida = (url.searchParams.get('v') || '').toUpperCase();
    const guardada = ((request.headers.get('cookie') || '').match(/(?:^|;\s*)fv=([AB])/) || [])[1];
    const version = VERSIONES[pedida] ? pedida : guardada || (Math.random() < 0.5 ? 'A' : 'B');
    if (version !== guardada) headers.append('set-cookie', `fv=${version}; Path=/; Max-Age=7776000; SameSite=Lax; Secure`);
    destino = VERSIONES[version];
  }
  headers.set('x-middleware-rewrite', new URL(destino + url.search, url).toString());
  return new Response(null, { headers });
}
