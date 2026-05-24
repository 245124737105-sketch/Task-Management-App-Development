import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api, setAuthToken } from './api.js';

const socketUrl = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

function App() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(localStorage.getItem('taskPrismToken') || '');
  const [userEmail, setUserEmail] = useState(localStorage.getItem('taskPrismUser') || '');
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ title: '', description: '', priority: 'Medium', dueDate: '', completed: false });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const socket = useMemo(() => io(socketUrl, { autoConnect: false }), []);

  useEffect(() => {
    if (!token) return;
    setAuthToken(token);
    socket.connect();

    socket.on('task:created', (task) => {
      setTasks((prev) => [task, ...prev.filter((item) => item.id !== task.id)]);
    });

    socket.on('task:updated', (task) => {
      setTasks((prev) => prev.map((item) => (item.id === task.id ? task : item)));
    });

    socket.on('task:deleted', ({ id }) => {
      setTasks((prev) => prev.filter((task) => task.id !== id));
    });

    return () => {
      socket.off('task:created');
      socket.off('task:updated');
      socket.off('task:deleted');
      socket.disconnect();
    };
  }, [socket, token]);

  useEffect(() => {
    if (!token) return;
    fetchTasks();
  }, [token]);

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = [task.title, task.description, task.priority]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(search.toLowerCase()));

    const matchesFilter =
      filter === 'all' ||
      (filter === 'open' && !task.completed) ||
      (filter === 'completed' && task.completed);

    return matchesSearch && matchesFilter;
  });

  async function fetchTasks() {
    try {
      const response = await api.get('/tasks');
      setTasks(response.data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }

    try {
      const response = await api.post('/auth/login', { email, password });
      setToken(response.data.token);
      setUserEmail(response.data.user.email);
      localStorage.setItem('taskPrismToken', response.data.token);
      localStorage.setItem('taskPrismUser', response.data.user.email);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed.');
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) {
      setError('Email and password are required.');
      return;
    }

    try {
      await api.post('/auth/register', { email, password });
      setMode('login');
      setError('Registration successful. Please login.');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    }
  }

  function handleLogout() {
    setToken('');
    setUserEmail('');
    localStorage.removeItem('taskPrismToken');
    localStorage.removeItem('taskPrismUser');
    setTasks([]);
    socket.disconnect();
  }

  function onChangeForm(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function saveTask(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Task title cannot be empty.');
      return;
    }

    try {
      if (editingId) {
        await api.put(`/tasks/${editingId}`, form);
      } else {
        await api.post('/tasks', form);
      }
      setForm({ title: '', description: '', priority: 'Medium', dueDate: '', completed: false });
      setEditingId(null);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save task.');
    }
  }

  function startEdit(task) {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      dueDate: task.dueDate || '',
      completed: !!task.completed,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function removeTask(id) {
    try {
      await api.delete(`/tasks/${id}`);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="app-shell">
      <header className="hero-panel">
        <div>
          <span className="eyebrow">Task Prism</span>
          <h1>Neon task manager with real-time collaboration</h1>
          <p>Full-stack React + Express + MySQL with Socket.io updates and polished neon styling.</p>
        </div>
        {token ? (
          <div className="user-pill">
            <span>{userEmail}</span>
            <button className="ghost-btn" onClick={handleLogout}>Logout</button>
          </div>
        ) : null}
      </header>

      {!token ? (
        <section className="auth-shell">
          <div className="auth-box">
            <h2>{mode === 'login' ? 'Login to your workspace' : 'Create an account'}</h2>
            <form onSubmit={mode === 'login' ? handleLogin : handleRegister}>
              <label>
                Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="hello@example.com" required />
              </label>
              <label>
                Password
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              </label>
              <button className="primary-btn" type="submit">{mode === 'login' ? 'Login' : 'Register'}</button>
            </form>
            <button className="ghost-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
              {mode === 'login' ? 'Create an account' : 'Back to login'}
            </button>
            {error ? <p className="form-error">{error}</p> : null}
          </div>
        </section>
      ) : (
        <section className="board-grid">
          <aside className="task-form-panel">
            <div className="panel-heading">
              <h2>{editingId ? 'Edit task' : 'New task'}</h2>
              <p>Save tasks and watch updates flow to all connected clients.</p>
            </div>
            <form className="task-form" onSubmit={saveTask}>
              <label>
                Title
                <input type="text" value={form.title} onChange={(e) => onChangeForm('title', e.target.value)} placeholder="Write a task title" required />
              </label>
              <label>
                Description
                <textarea value={form.description} onChange={(e) => onChangeForm('description', e.target.value)} placeholder="Write details or notes" rows="4" />
              </label>
              <div className="fields-row">
                <label>
                  Priority
                  <select value={form.priority} onChange={(e) => onChangeForm('priority', e.target.value)}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </label>
                <label>
                  Due date
                  <input type="date" value={form.dueDate} onChange={(e) => onChangeForm('dueDate', e.target.value)} />
                </label>
              </div>
              <label className="checkbox-row">
                <input type="checkbox" checked={form.completed} onChange={(e) => onChangeForm('completed', e.target.checked)} />
                Mark as completed
              </label>
              <div className="form-actions">
                {editingId ? <button type="button" className="ghost-btn" onClick={() => { setEditingId(null); setForm({ title: '', description: '', priority: 'Medium', dueDate: '', completed: false }); setError(''); }}>Cancel</button> : null}
                <button className="primary-btn" type="submit">{editingId ? 'Update task' : 'Create task'}</button>
              </div>
            </form>
            {error ? <p className="form-error">{error}</p> : null}
          </aside>

          <main className="tasks-list-panel">
            <div className="board-header">
              <div>
                <p className="overline">Live task board</p>
                <h2>Tasks</h2>
              </div>
              <div className="filters-row">
                <input className="search-input" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <div className="status-filters">
                  <button className={filter === 'all' ? 'filter-btn active' : 'filter-btn'} onClick={() => setFilter('all')}>All</button>
                  <button className={filter === 'open' ? 'filter-btn active' : 'filter-btn'} onClick={() => setFilter('open')}>Open</button>
                  <button className={filter === 'completed' ? 'filter-btn active' : 'filter-btn'} onClick={() => setFilter('completed')}>Done</button>
                </div>
              </div>
            </div>

            <div className="task-grid">
              {filteredTasks.length === 0 ? (
                <div className="empty-state">
                  <h3>No tasks found</h3>
                  <p>Try adding a new task or adjusting your filter.</p>
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <article key={task.id} className="task-card">
                    <div className="task-card-top">
                      <span className={`task-badge ${task.priority.toLowerCase()}`}>{task.priority}</span>
                      <span className={`status-pill ${task.completed ? 'completed' : 'open'}`}>{task.completed ? 'Completed' : 'Open'}</span>
                    </div>
                    <h3>{task.title}</h3>
                    <p>{task.description || 'No description added.'}</p>
                    <div className="task-meta">
                      <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}</span>
                      <span>{new Date(task.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="task-actions">
                      <button className="secondary-btn" onClick={() => startEdit(task)}>Edit</button>
                      <button className="ghost-btn" onClick={() => removeTask(task.id)}>Delete</button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </main>
        </section>
      )}
    </div>
  );
}

export default App;
