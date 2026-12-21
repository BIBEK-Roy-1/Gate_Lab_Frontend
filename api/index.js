import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { Readable } from 'node:stream';
import { isIP } from 'node:net';
import worker from '../dist/server/index.js';

const base = resolve(process.cwd(), 'dist/client');

const types = {
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.pdf': 'application/pdf',
    '.svg': 'image/svg+xml'
};

const ASSETS = {
    async fetch(request) {
        try {
            const pathname = decodeURIComponent(
                new URL(request.url).pathname
            );

            const file = resolve(base, '.' + pathname);

            if (!file.startsWith(base + sep)) {
                return new Response(null, { status: 404 });
            }

            const info = await stat(file);

            if (!info.isFile()) {
                return new Response(null, { status: 404 });
            }

            const stream = Readable.toWeb(
                createReadStream(file)
            );

            return new Response(stream, {
                headers: {
                    'content-type':
                        types[extname(file)] ||
                        'application/octet-stream',
                    'cache-control': 'private, no-store',
                    'x-content-type-options': 'nosniff'
                }
            });
        } catch {
            return new Response(null, { status: 404 });
        }
    }
};

export default {
    async fetch(request) {
        try {
            const url = new URL(request.url);

            const origin = new URL(
                process.env.PUBLIC_ORIGIN
            ).origin;

            if (url.origin !== origin) {
                return new Response('Forbidden host', {
                    status: 403
                });
            }

            const path =
                url.searchParams.get('route') ||
                url.pathname;

            if (!/^\/(?:api|archive-questions|questions-2025|pdfs)\/[a-zA-Z0-9_./%-]+$/.test(path)) {
                return new Response(null, { status: 404 });
            }

            const target = new URL(path, origin);

            if (target.origin !== origin ||
                target.pathname !== path) {
                return new Response(null, { status: 403 });
            }

            const headers = new Headers(request.headers);

            headers.delete('x-gate-client');
            headers.delete('x-gate-proxy');
            headers.delete('cf-connecting-ip');

            const ip = headers.get('x-vercel-forwarded-for');

            headers.set(
                'x-gate-client',
                ip && isIP(ip) ? ip : 'public'
            );

            const method = request.method;

            if (!['GET', 'POST'].includes(method)) {
                return new Response(null, { status: 405 });
            }

            const init = { method, headers };

            if (method === 'POST') {
                const body = await request.arrayBuffer();

                if (body.byteLength > 131072) {
                    return Response.json(
                        { error: 'Request too large' },
                        { status: 413 }
                    );
                }

                init.body = body;
            }

            return await worker.fetch(
                new Request(target, init),
                {
                    ASSETS,
                    GATE_API_URL: process.env.GATE_API_URL,
                    GATE_PROXY_SECRET:
                        process.env.GATE_PROXY_SECRET
                }
            );

        } catch {
            return Response.json(
                { error: 'Relay error' },
                { status: 500 }
            );
        }
    }
};
