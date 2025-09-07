const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());
app.use(morgan('dev'));

// Load Swagger
const swaggerPath = path.join(__dirname, 'swagger.json');
const swaggerDoc = fs.existsSync(swaggerPath)
  ? JSON.parse(fs.readFileSync(swaggerPath, 'utf-8'))
  : { openapi: '3.0.0', info: { title: 'Finance Service', version: '1.0.0' } };

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));

app.get('/', (req, res) => {
  res.json({ service: 'finance', status: 'ok' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', uptime: process.uptime() });
});

// Example API namespace
app.get('/api/v1/health', (req, res) => {
  res.json({ ok: true });
});

const PORT = process.env.PORT || 5006;
app.listen(PORT, () => {
  console.log(`Finance service listening on port ${PORT}`);
});
