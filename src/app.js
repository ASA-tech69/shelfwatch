// ShelfWatch: a small library book loan API
const express = require('express');
const client = require('prom-client');
const { log } = require('./logger');

function createApp() {
  const app = express();
  app.use(express.json());

  const books = [
    { id: 1, title: 'Clean Code', copies: 3 },
    { id: 2, title: 'The Pragmatic Programmer', copies: 2 },
    { id: 3, title: 'Refactoring', copies: 1 },
  ];
  const loans = new Map();
  let nextId = 1;

  // metrics: one registry for each app, so tests do not clash
  const registry = new client.Registry();
  const requests = new client.Counter({ name: 'shelf_requests_total', help: 'HTTP requests',
    labelNames: ['method', 'route', 'status'], registers: [registry] });
  const duration = new client.Histogram({ name: 'shelf_request_seconds', help: 'Response time',
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 4], registers: [registry] });
  const active = new client.Gauge({ name: 'shelf_active_loans', help: 'Books on loan now', registers: [registry] });
  const refused = new client.Counter({ name: 'shelf_refused_loans_total', help: 'Loans refused, no copy left', registers: [registry] });

  app.use((req, res, next) => {
    const stop = duration.startTimer();
    res.on('finish', () => {
      if (req.path === '/metrics' || req.path === '/health') return;
      stop();
      const route = req.route ? req.route.path : 'unknown';
      requests.inc({ method: req.method, route, status: res.statusCode });
      log('INFO', 'request finished', { method: req.method, path: req.path, status: res.statusCode });
    });
    next();
  });

  app.get('/health', (req, res) => res.json({ status: 'ok', owner: log.owner }));
  app.get('/metrics', async (req, res) => res.type(registry.contentType).send(await registry.metrics()));
  app.get('/books', (req, res) => res.json(books));

  app.post('/loans', (req, res) => {
    const { bookId, reader } = req.body || {};
    const book = books.find((b) => b.id === bookId);
    if (!book || !reader) {
      log('WARNING', 'invalid loan request', { bookId });
      return res.status(400).json({ error: 'a valid bookId and a reader are required' });
    }
    if (book.copies === 0) {
      refused.inc();
      log('WARNING', 'no copy left', { bookId });
      return res.status(409).json({ error: 'no copy left' });
    }
    book.copies -= 1;
    const loan = { id: nextId++, bookId, reader };
    loans.set(loan.id, loan);
    active.set(loans.size);
    log('INFO', 'book loaned', { loanId: loan.id, bookId });
    res.status(201).json(loan);
  });

  app.delete('/loans/:id', (req, res) => {
    const loan = loans.get(Number(req.params.id));
    if (!loan) {
      log('WARNING', 'loan not found', { loanId: req.params.id });
      return res.status(404).json({ error: 'loan not found' });
    }
    loans.delete(loan.id);
    books.find((b) => b.id === loan.bookId).copies += 1;
    active.set(loans.size);
    log('INFO', 'book returned', { loanId: loan.id });
    res.status(204).end();
  });

  // demo routes: make errors and slow answers on purpose
  app.get('/demo/error', () => { throw new Error('catalogue not available (test error)'); });
  app.get('/demo/slow', (req, res) => setTimeout(() => res.json({ slow: true }), 2000));

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    log(status >= 500 ? 'ERROR' : 'WARNING', err.message, { path: req.path });
    res.status(status).json({ error: status >= 500 ? 'server error' : 'bad request' });
  });

  return app;
}
module.exports = { createApp };
