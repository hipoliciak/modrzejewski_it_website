import type { APIRoute } from 'astro';
import { generateLlmsFullTxt } from '../utils/llms';

export const GET: APIRoute = async ({ site }) => {
  const body = await generateLlmsFullTxt(site);

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
