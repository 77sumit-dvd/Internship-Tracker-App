const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth); // every route below needs a valid token

const STATUSES = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected'];
// MySQL rejects empty text for dates, so turn '' into NULL
const clean = (v) => (v === undefined || v === '' ? null : v);

// Find one application, only if it belongs to the logged-in user
async function findOwn(id, userId) {
  const [rows] = await db.query(
    'SELECT * FROM applications WHERE id = ? AND user_id = ?',
    [id, userId]
  );
  return rows[0];
}

// COUNTS PER STATUS (for the dashboard later)
router.get('/stats', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT status, COUNT(*) AS count FROM applications WHERE user_id = ? GROUP BY status',
      [req.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// LIST (supports ?status=Applied&search=zoho&sort=deadline)
router.get('/', async (req, res) => {
  try {
    const { status, search, sort } = req.query;
    let sql = 'SELECT * FROM applications WHERE user_id = ?';
    const params = [req.userId];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      sql += ' AND (company LIKE ? OR role LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    sql += sort === 'deadline'
      ? ' ORDER BY deadline IS NULL, deadline ASC'
      : ' ORDER BY created_at DESC';

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// VIEW ONE (with its status history)
router.get('/:id', async (req, res) => {
  try {
    const app = await findOwn(req.params.id, req.userId);
    if (!app) return res.status(404).json({ message: 'Application not found' });

    const [history] = await db.query(
      'SELECT old_status, new_status, changed_at FROM status_history WHERE application_id = ? ORDER BY changed_at, id',
      [app.id]
    );
    res.json({ ...app, history });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// ADD
router.post('/', async (req, res) => {
  try {
    const { company, role, job_link, location, stipend, source,
            status, applied_date, deadline } = req.body;

    if (!company || !role) {
      return res.status(400).json({ message: 'Company and role are required' });
    }
    const finalStatus = status || 'Applied';
    if (!STATUSES.includes(finalStatus)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const [result] = await db.query(
      `INSERT INTO applications
       (user_id, company, role, job_link, location, stipend, source, status, applied_date, deadline)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.userId, company, role, clean(job_link), clean(location), clean(stipend),
       clean(source), finalStatus, clean(applied_date), clean(deadline)]
    );

    // first entry in the status timeline
    await db.query(
      'INSERT INTO status_history (application_id, old_status, new_status) VALUES (?, NULL, ?)',
      [result.insertId, finalStatus]
    );

    res.status(201).json({ id: result.insertId, message: 'Application added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// EDIT DETAILS (not the status)
router.put('/:id', async (req, res) => {
  try {
    const app = await findOwn(req.params.id, req.userId);
    if (!app) return res.status(404).json({ message: 'Application not found' });

    const { company, role, job_link, location, stipend, source,
            applied_date, deadline } = req.body;
    if (!company || !role) {
      return res.status(400).json({ message: 'Company and role are required' });
    }

    await db.query(
      `UPDATE applications SET company = ?, role = ?, job_link = ?, location = ?,
       stipend = ?, source = ?, applied_date = ?, deadline = ?
       WHERE id = ? AND user_id = ?`,
      [company, role, clean(job_link), clean(location), clean(stipend),
       clean(source), clean(applied_date), clean(deadline), app.id, req.userId]
    );
    res.json({ message: 'Application updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// CHANGE STATUS (also records it in the timeline)
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const app = await findOwn(req.params.id, req.userId);
    if (!app) return res.status(404).json({ message: 'Application not found' });
    if (app.status === status) {
      return res.json({ message: 'Status unchanged' });
    }

    await db.query('UPDATE applications SET status = ? WHERE id = ?', [status, app.id]);
    await db.query(
      'INSERT INTO status_history (application_id, old_status, new_status) VALUES (?, ?, ?)',
      [app.id, app.status, status]
    );
    res.json({ message: 'Status updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const app = await findOwn(req.params.id, req.userId);
    if (!app) return res.status(404).json({ message: 'Application not found' });

    await db.query('DELETE FROM applications WHERE id = ?', [app.id]);
    res.json({ message: 'Application deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;