const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./db');
const auth = require('./middleware/auth');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Server is running');
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/applications', require('./routes/applications'));

// test route: only works with a valid token
app.get('/api/me', auth, async (req, res) => {
  const [rows] = await db.query('SELECT id, name, email FROM users WHERE id = ?', [req.userId]);
  res.json(rows[0]);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});