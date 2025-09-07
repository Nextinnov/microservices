import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import swaggerJSDoc from 'swagger-jsdoc';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
const PORT = process.env.PORT || 5010;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use(helmet());

// Rate limit (skip /health and /docs)
const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10);
const max = parseInt(process.env.RATE_LIMIT_MAX || '100', 10);
const limiter = rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false });
const isPublicPath = (p) => p.startsWith('/health') || p.startsWith('/docs');
app.use((req, res, next) => { if (isPublicPath(req.path)) return next(); return limiter(req, res, next); });

// API key check for non-public paths
app.use((req, res, next) => {
  if (isPublicPath(req.path) || req.method === 'OPTIONS') return next();
  const configuredKey = process.env.API_KEY;
  if (!configuredKey) return res.status(500).json({ error: 'Gateway misconfigured: API_KEY not set' });
  const providedKey = req.get('x-api-key');
  if (providedKey !== configuredKey) return res.status(401).json({ error: 'Unauthorized: missing or invalid x-api-key' });
  return next();
});

// Swagger
const swaggerDefinition = {
  openapi: '3.0.0',
  info: { title: 'Centralized Services Gateway', version: '1.0.0', description: 'Gateway for Finance, HRMS, Mailer' },
  servers: [ { url: `http://localhost:${PORT}`, description: 'Local cmicros Gateway' } ],
  components: { securitySchemes: { apiKeyAuth: { type: 'apiKey', in: 'header', name: 'x-api-key' } } },
  security: [ { apiKeyAuth: [] } ],
  paths: {
    '/health': { get: { summary: 'Gateway health', responses: { '200': { description: 'OK' } } } },
    '/finance/*': { get: { summary: 'Finance proxy' }, post: { summary: 'Finance proxy' }, put: { summary: 'Finance proxy' }, delete: { summary: 'Finance proxy' } },
    '/hrms/*': { get: { summary: 'HRMS proxy' }, post: { summary: 'HRMS proxy' }, put: { summary: 'HRMS proxy' }, delete: { summary: 'HRMS proxy' } },
    '/mailer/*': { get: { summary: 'Mailer proxy' }, post: { summary: 'Mailer proxy' }, put: { summary: 'Mailer proxy' }, delete: { summary: 'Mailer proxy' } }
  }
};
const swaggerSpec = swaggerJSDoc({ definition: swaggerDefinition, apis: [] });
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'cmicros-gateway' }));

app.use('/finance', createProxyMiddleware({ target: 'http://finance:5006', changeOrigin: true, xfwd: true, pathRewrite: { '^/finance': '' } }));
app.use('/hrms', createProxyMiddleware({ target: 'http://hrms:5007', changeOrigin: true, xfwd: true, pathRewrite: { '^/hrms': '' } }));
app.use('/mailer', createProxyMiddleware({ target: 'http://mailer:5008', changeOrigin: true, xfwd: true, pathRewrite: { '^/mailer': '' } }));

app.listen(PORT, () => {
  console.log(`cmicros Gateway running on port ${PORT}`);
  console.log(`Swagger UI: http://localhost:${PORT}/docs`);
  console.log('Routes: /finance -> finance:5006, /hrms -> hrms:5007, /mailer -> mailer:5008');
});
