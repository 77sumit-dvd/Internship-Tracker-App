import { useNavigate } from 'react-router-dom';

export default function Applications() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="container">
      <div className="topbar">
        <h2>Welcome, {user.name}</h2>
        <button className="secondary" onClick={logout}>Logout</button>
      </div>
      <p>Applications will appear here.</p>
    </div>
  );
}