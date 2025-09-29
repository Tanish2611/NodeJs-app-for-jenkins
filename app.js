const express = require('express');
const app = express();

// Cloud-friendly: default 3000, can be overridden by env PORT
const port = process.env.PORT || 8080;

app.get('/', (req, res) => res.send('Hello World!'));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(port, () => {
  console.log(`App running on http://localhost:${port}`);
});

module.exports = app; // exported for tests if needed
