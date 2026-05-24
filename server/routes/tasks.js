import express from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT id, title, description, priority, dueDate, completed, createdAt FROM tasks WHERE userId = ? ORDER BY createdAt DESC', [req.user.id]);
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { title, description, priority, dueDate, completed } = req.body;
  if (!title) {
    return res.status(400).json({ message: 'Task title is required.' });
  }

  const [result] = await db.query(
    'INSERT INTO tasks (userId, title, description, priority, dueDate, completed) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, title, description || '', priority || 'Medium', dueDate || null, completed ? 1 : 0]
  );
  const [rows] = await db.query('SELECT id, title, description, priority, dueDate, completed, createdAt FROM tasks WHERE id = ?', [result.insertId]);
  const task = rows[0];
  const io = req.app.get('io');
  io?.emit('task:created', task);
  res.status(201).json(task);
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { title, description, priority, dueDate, completed } = req.body;

  const [existing] = await db.query('SELECT id FROM tasks WHERE id = ? AND userId = ?', [id, req.user.id]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  await db.query(
    'UPDATE tasks SET title = ?, description = ?, priority = ?, dueDate = ?, completed = ? WHERE id = ? AND userId = ?',
    [title || '', description || '', priority || 'Medium', dueDate || null, completed ? 1 : 0, id, req.user.id]
  );

  const [rows] = await db.query('SELECT id, title, description, priority, dueDate, completed, createdAt FROM tasks WHERE id = ?', [id]);
  const task = rows[0];
  const io = req.app.get('io');
  io?.emit('task:updated', task);
  res.json(task);
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  const [existing] = await db.query('SELECT id FROM tasks WHERE id = ? AND userId = ?', [id, req.user.id]);
  if (existing.length === 0) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  await db.query('DELETE FROM tasks WHERE id = ? AND userId = ?', [id, req.user.id]);
  const io = req.app.get('io');
  io?.emit('task:deleted', { id });
  res.status(204).send();
});

export default router;
