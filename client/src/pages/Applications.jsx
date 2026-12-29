import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const STATUSES = ['Wishlist', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected'];
const emptyForm = {
  company: '', role: '', job_link: '', location: '', stipend: '',
  source: '', status: 'Applied', applied_date: '', deadline: '',
};

export default function Applications() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [apps, setApps] = useState([]);
  const [stats, setStats] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');

  // if the token is bad or expired, go back to login
  const handleError = (err, fallback) => {
    if (err.response?.status === 401) {
      localStorage.clear();
      navigate('/login');
    } else {
      setError(err.response?.data?.message || fallback);
    }
  };

  // ask the server for the list and the counts
  const load = async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const [list, counts] = await Promise.all([
        api.get('/applications', { params }),
        api.get('/applications/stats'),
      ]);
      setApps(list.data);
      setStats(counts.data);
    } catch (err) {
      handleError(err, 'Could not load applications');
    }
  };

  // run load() on first open, and again whenever search or filter changes
  useEffect(() => {
    load();
  }, [search, statusFilter]);

  const countOf = (s) => Number(stats.find((x) => x.status === s)?.count || 0);
  const total = stats.reduce((sum, x) => sum + Number(x.count), 0);

  const updateField = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const openAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError('');
    setShowForm(true);
  };

  const openEdit = (a) => {
    setForm({
      company: a.company, role: a.role, job_link: a.job_link || '',
      location: a.location || '', stipend: a.stipend || '', source: a.source || '',
      status: a.status, applied_date: a.applied_date || '', deadline: a.deadline || '',
    });
    setEditingId(a.id);
    setError('');
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const saveForm = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingId) {
        await api.put(`/applications/${editingId}`, form);
      } else {
        await api.post('/applications', form);
      }
      closeForm();
      load();
    } catch (err) {
      handleError(err, 'Could not save');
    }
  };

  const changeStatus = async (id, status) => {
    try {
      await api.patch(`/applications/${id}/status`, { status });
      load();
    } catch (err) {
      handleError(err, 'Could not change status');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this application?')) return;
    try {
      await api.delete(`/applications/${id}`);
      load();
    } catch (err) {
      handleError(err, 'Could not delete');
    }
  };

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="container">
      <div className="topbar">
        <h2>Internship Tracker</h2>
        <div>
          <span style={{ marginRight: 12 }}>Hi, {user.name}</span>
          <button className="secondary" onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><b>{total}</b>Total</div>
        {STATUSES.map((s) => (
          <div className="stat" key={s}><b>{countOf(s)}</b>{s}</div>
        ))}
      </div>

      {error && <div className="error">{error}</div>}

      {showForm && (
        <form className="formcard" onSubmit={saveForm}>
          <h3>{editingId ? 'Edit application' : 'Add application'}</h3>
          <div className="formgrid">
            <div>
              <label>Company *</label>
              <input name="company" value={form.company} onChange={updateField} required />
            </div>
            <div>
              <label>Role *</label>
              <input name="role" value={form.role} onChange={updateField} required />
            </div>
            <div>
              <label>Job link</label>
              <input name="job_link" value={form.job_link} onChange={updateField} />
            </div>
            <div>
              <label>Location</label>
              <input name="location" value={form.location} onChange={updateField} />
            </div>
            <div>
              <label>Stipend</label>
              <input name="stipend" value={form.stipend} onChange={updateField} />
            </div>
            <div>
              <label>Source (LinkedIn, referral...)</label>
              <input name="source" value={form.source} onChange={updateField} />
            </div>
            {!editingId && (
              <div>
                <label>Status</label>
                <select name="status" value={form.status} onChange={updateField}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            )}
            <div>
              <label>Applied date</label>
              <input type="date" name="applied_date" value={form.applied_date} onChange={updateField} />
            </div>
            <div>
              <label>Deadline</label>
              <input type="date" name="deadline" value={form.deadline} onChange={updateField} />
            </div>
          </div>
          <button type="submit">{editingId ? 'Save changes' : 'Add'}</button>{' '}
          <button type="button" className="secondary" onClick={closeForm}>Cancel</button>
        </form>
      )}

      <div className="filters">
        <input
          placeholder="Search company or role"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button onClick={openAdd} style={{ whiteSpace: 'nowrap' }}>+ Add</button>
      </div>

      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Role</th>
              <th>Status</th>
              <th>Deadline</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {apps.length === 0 && (
              <tr><td colSpan="5" className="empty">No applications yet. Click "+ Add".</td></tr>
            )}
            {apps.map((a) => (
              <tr key={a.id}>
                <td>{a.job_link ? <a href={a.job_link} target="_blank" rel="noreferrer">{a.company}</a> : a.company}</td>
                <td>{a.role}</td>
                <td>
                  <select value={a.status} onChange={(e) => changeStatus(a.id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
                <td>{a.deadline || '-'}</td>
                <td className="actions">
                  <button className="secondary" onClick={() => openEdit(a)}>Edit</button>
                  <button className="danger" onClick={() => remove(a.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}