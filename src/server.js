const { createApp } = require('./app');
const { log } = require('./logger');

const port = process.env.PORT || 3000;
const server = createApp().listen(port, () => log('INFO', `ShelfWatch started on port ${port}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
