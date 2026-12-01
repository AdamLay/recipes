import { defineMiddleware } from 'astro:middleware';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Forms are same-origin only: reject cross-origin mutating requests (CSRF) and
// set baseline response headers. Origin mismatch on POST is the cheap, structural
// check — a browser always sends Origin on cross-origin POST.
export const onRequest = defineMiddleware(async (context, next) => {
  const { request } = context;

  if (MUTATING.has(request.method)) {
    const origin = request.headers.get('origin');
    if (origin) {
      let originHost: string;
      try {
        originHost = new URL(origin).host;
      } catch {
        return new Response('Forbidden', { status: 403 });
      }
      const host = request.headers.get('host') ?? context.url.host;
      if (originHost !== host) {
        return new Response('Forbidden', { status: 403 });
      }
    }
  }

  const response = await next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return response;
});
