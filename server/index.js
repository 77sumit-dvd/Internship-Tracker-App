const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./db');
const auth = require('./middleware/auth');

const app = express();
app.use(cors());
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

app.listen(5000, () => {
  console.log('Server running on http://localhost:5000');
});