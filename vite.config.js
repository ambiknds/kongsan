import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleGetQuizzes } from './netlify/functions/get-quizzes.js';
import { handleGetQuiz } from './netlify/functions/get-quiz.js';
import { handleSubmitQuiz } from './netlify/functions/submit-quiz.js';
import { handleSearchVerses } from './netlify/functions/search-verses.js';
import { MAX_REQUEST_BODY_BYTES } from './netlify/functions/_lib/quiz-grading.js';

const LOCAL_FUNCTION_ROUTES = {
  '/.netlify/functions/get-quizzes': handleGetQuizzes,
  '/.netlify/functions/get-quiz': handleGetQuiz,
  '/.netlify/functions/submit-quiz': handleSubmitQuiz,
  '/.netlify/functions/search-verses': handleSearchVerses,
};

function readNodeRequestBody(req, maxBytes = MAX_REQUEST_BODY_BYTES + 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        chunks.push(chunk.subarray(0, Math.max(0, maxBytes - (total - chunk.length))));
        req.destroy();
        resolve(Buffer.concat(chunks));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/**
 * Dev-only middleware that executes the real server-side Netlify Functions
 * during `npm run dev` so quiz answer keys and Bible API tokens never ship
 * to the browser. Does NOT affect `vite build` or `dist/`.
 */
function localQuizFunctionsPlugin() {
  return {
    name: 'kongsan-local-quiz-functions',
    apply: 'serve',
    configureServer(server) {
      const fileEnv = loadEnv(server.config.mode, process.cwd(), '');
      const serverEnv = { ...process.env, ...fileEnv };
      if (!serverEnv.BIBLE_API_KEY && serverEnv.VITE_BIBLE_TOKEN) {
        serverEnv.BIBLE_API_KEY = serverEnv.VITE_BIBLE_TOKEN;
        console.warn(
          '[kongsan] Security warning: Rename VITE_BIBLE_TOKEN to BIBLE_API_KEY in .env (Netlify production only reads BIBLE_API_KEY; never use VITE_ for API keys).'
        );
      }

      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        const parsedUrl = new URL(rawUrl, 'http://localhost');
        const fnHandler = LOCAL_FUNCTION_ROUTES[parsedUrl.pathname];
        if (!fnHandler) {
          next();
          return;
        }

        try {
          const method = (req.method || 'GET').toUpperCase();
          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (Array.isArray(value)) {
              for (const item of value) headers.append(key, item);
            } else if (value !== undefined) {
              headers.set(key, value);
            }
          }

          const hasBody = method !== 'GET' && method !== 'HEAD';
          const body = hasBody ? await readNodeRequestBody(req) : undefined;
          const webRequest = new Request(parsedUrl.toString(), {
            method,
            headers,
            body,
          });

          const webResponse =
            parsedUrl.pathname === '/.netlify/functions/search-verses'
              ? await fnHandler(webRequest, { env: serverEnv })
              : await fnHandler(webRequest);
          res.statusCode = webResponse.status;
          webResponse.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });
          const payload = Buffer.from(await webResponse.arrayBuffer());
          res.end(payload);
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              ok: false,
              error: { code: 'LOCAL_FUNCTION_ERROR', message: 'Unable to handle local function request.' },
            })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localQuizFunctionsPlugin()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
