require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`[bus-sawari-api] Server running on http://localhost:${PORT}`);
});
