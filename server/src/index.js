import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';

import { initDatabase } from './config/database.js';
import { initScheduler } from './orchestrator/Scheduler.js';
import { setWsClients } from './orchestrator/StreamBroadcaster.js';
import { errorHandler } from './middleware/errorHandler.js';

import workflowsRouter from './routes/workflows.js';
import runsRouter from './routes/runs.js';
import tasksRouter from './routes/tasks.js';
import schedulesRouter from './routes/schedules.js';

const app = express();
const PORT = process.env.PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Middleware
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10mb' }));

// Request logging
app.use((req, res, next) => {
  if (process.env.NODE_ENV !== 'production') {
    console.log(`${req.method} ${req.path}`);
  }
  next();
});

// Routes
app.use('/api/workflows', workflowsRouter);
app.use('/api/runs', runsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/schedules', schedulesRouter);

// Health check
app.get('/api/health', async (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV || 'development',
  });
});

// Dashboard stats
app.get('/api/stats', async (req, res, next) => {
  try {
    const { query } = await import('./config/database.js');
    const { rows } = await query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'completed') AS completed_today,
        COUNT(*) FILTER (WHERE status = 'running') AS running_now,
        COUNT(*) FILTER (WHERE status = 'failed') AS failed_today,
        COUNT(*) AS total_today
      FROM workflow_runs
      WHERE created_at >= NOW() - INTERVAL '24 hours'
    `);
    const { rows: recent } = await query(`
      SELECT wr.*, w.name AS workflow_name
      FROM workflow_runs wr
      JOIN workflows w ON w.id = wr.workflow_id
      ORDER BY wr.created_at DESC LIMIT 10
    `);
    res.json({ ...rows[0], recent_runs: recent });
  } catch (err) { next(err); }
});

// Error handler
app.use(errorHandler);

// HTTP + WebSocket server
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const wsClients = new Set();
setWsClients(wsClients);

wss.on('connection', (ws) => {
  wsClients.add(ws);
  ws.send(JSON.stringify({ type: 'connected', timestamp: new Date().toISOString() }));
  ws.on('close', () => wsClients.delete(ws));
  ws.on('error', () => wsClients.delete(ws));
});

// Bootstrap
async function start() {
  try {
    if (process.env.DATABASE_URL) {
      await initDatabase();
      await initScheduler();
    } else {
      console.warn('DATABASE_URL not set - running without database');
    }

    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
      console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
      console.log(`CORS allowing: ${CLIENT_URL}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
