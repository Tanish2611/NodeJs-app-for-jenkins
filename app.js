const express = require('express');
const app = express();
const port = process.env.PORT || 3000;

app.get('/', (req, res) => res.send('Hello World! from Jenkins CI/CD pipeline'));
app.get('/health', (req, res) => res.json({ status: "ok" }));

if (require.main === module) {
  app.listen(port, () => console.log(`App running on http://localhost:${port}`));
}

module.exports = app;
