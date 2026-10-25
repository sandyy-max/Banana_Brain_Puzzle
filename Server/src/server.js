'use strict';

const app = require('./app');
const config = require('./config');

app.listen(config.port, () => {
  console.log(`PocketFlow listening on http://localhost:${config.port}`);
});
