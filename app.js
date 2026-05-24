const authToggle = document.getElementById('authToggle');
const authPanel = document.getElementById('authPanel');
const authForm = document.getElementById('authForm');
const switchMode = document.getElementById('switchMode');
const dashboardTitle = document.getElementById('dashboardTitle');
const boardPanel = document.getElementById('boardPanel');
const taskGrid = document.getElementById('taskGrid');
const searchInput = document.getElementById('searchInput');
const taskModal = document.getElementById('taskModal');
const taskForm = document.getElementById('taskForm');
const newTaskBtn = document.getElementById('newTaskBtn');
const closeModal = document.getElementById('closeModal');
const cancelTask = document.getElementById('cancelTask');
const refreshTasks = document.getElementById('refreshTasks');
const filterButtons = document.querySelectorAll('.filter-btn');
const modalTitle = document.getElementById('modalTitle');

let authMode = 'login';
let tasks = [];
let currentTaskId = null;
let activeFilter = 'all';
let activeUser = null;

const LOCAL_STORAGE_TASKS_KEY = 'taskPrism.tasks';
const LOCAL_STORAGE_USER_KEY = 'taskPrism.user';

function loadState() {
  const savedTasks = JSON.parse(localStorage.getItem(LOCAL_STORAGE_TASKS_KEY) || '[]');
  const savedUser = JSON.parse(localStorage.getItem(LOCAL_STORAGE_USER_KEY) || 'null');
  tasks = Array.isArray(savedTasks) ? savedTasks : [];
  activeUser = savedUser;
}

function saveState() {
  localStorage.setItem(LOCAL_STORAGE_TASKS_KEY, JSON.stringify(tasks));
  localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(activeUser));
}

function formatDate(dateString) {
  if (!dateString) return 'No due date';
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getTaskCard(task) {
  const completed = task.completed ? 'Completed' : 'Open';
  return `
    <article class="task-card" data-task-id="${task.id}">
      <h3>${task.title}</h3>
      <p>${task.description || 'No description added yet.'}</p>
      <div class="tag-row">
        <span class="tag ${task.priority}">${task.priority}</span>
        <span class="badge">${completed}</span>
      </div>
      <div class="task-meta">
        <span>${formatDate(task.dueDate)}</span>
        <span>${task.category || 'General'}</span>
      </div>
      <div class="task-actions">
        <button class="secondary-btn edit-task">Edit</button>
        <button class="ghost-btn delete-task">Delete</button>
      </div>
    </article>
  `;
}

function renderTasks() {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const visibleTasks = tasks.filter(task => {
    const matchesFilter = activeFilter === 'all' || (activeFilter === 'active' && !task.completed) || (activeFilter === 'completed' && task.completed);
    const matchesSearch = [task.title, task.description, task.category, task.priority].some(value => value?.toLowerCase().includes(searchTerm));
    return matchesFilter && matchesSearch;
  });

  if (!visibleTasks.length) {
    taskGrid.innerHTML = '<div class="panel" style="text-align:center; padding:40px; background: rgba(255,255,255,0.03);"><h3>No tasks found</h3><p>Use the button above to create your first task or adjust the filter.</p></div>';
    return;
  }

  taskGrid.innerHTML = visibleTasks.map(getTaskCard).join('');
}

function updateAuthUI() {
  if (activeUser) {
    authPanel.classList.add('hidden');
    boardPanel.style.display = 'block';
    dashboardTitle.textContent = `Welcome, ${activeUser.email}`;
    authToggle.textContent = 'Logout';
  } else {
    authPanel.classList.remove('hidden');
    boardPanel.style.display = 'none';
    dashboardTitle.textContent = 'Your task collection';
    authToggle.textContent = 'Login / Register';
  }
}

function resetForm() {
  taskForm.reset();
  currentTaskId = null;
  modalTitle.textContent = 'New Task';
}

function openModal() {
  taskModal.classList.remove('hidden');
}

function closeModalWindow() {
  taskModal.classList.add('hidden');
  resetForm();
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const form = new FormData(authForm);
  const email = form.get('email').trim();
  const password = form.get('password').trim();

  if (!email || !password) {
    alert('Enter both email and password.');
    return;
  }

  if (authMode === 'register') {
    activeUser = { email, password };
    tasks = [];
    saveState();
    alert('Account created successfully!');
  } else {
    const savedUser = JSON.parse(localStorage.getItem(LOCAL_STORAGE_USER_KEY) || 'null');
    if (!savedUser || savedUser.email !== email || savedUser.password !== password) {
      alert('Invalid credentials. Try again or register first.');
      return;
    }
    activeUser = savedUser;
  }

  saveState();
  updateAuthUI();
  renderTasks();
}

function handleTaskSubmit(event) {
  event.preventDefault();
  const formData = new FormData(taskForm);
  const newTask = {
    id: currentTaskId || crypto.randomUUID(),
    title: formData.get('title').trim(),
    description: formData.get('description').trim(),
    priority: formData.get('priority'),
    dueDate: formData.get('dueDate'),
    completed: formData.get('completed') === 'on',
    category: 'Work',
    createdAt: new Date().toISOString(),
  };

  if (!newTask.title) {
    alert('Task title is required.');
    return;
  }

  if (currentTaskId) {
    tasks = tasks.map(task => (task.id === currentTaskId ? newTask : task));
  } else {
    tasks.unshift(newTask);
  }

  saveState();
  renderTasks();
  closeModalWindow();
}

function handleTaskGridClick(event) {
  const card = event.target.closest('.task-card');
  if (!card) return;
  const taskId = card.dataset.taskId;
  const task = tasks.find(item => item.id === taskId);
  if (!task) return;

  if (event.target.classList.contains('delete-task')) {
    tasks = tasks.filter(item => item.id !== taskId);
    saveState();
    renderTasks();
    return;
  }

  if (event.target.classList.contains('edit-task')) {
    currentTaskId = task.id;
    modalTitle.textContent = 'Edit Task';
    taskForm.title.value = task.title;
    taskForm.description.value = task.description;
    taskForm.priority.value = task.priority;
    taskForm.dueDate.value = task.dueDate;
    taskForm.completed.checked = task.completed;
    openModal();
  }
}

function setFilter(filter) {
  activeFilter = filter;
  filterButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.filter === filter));
  renderTasks();
}

function initialize() {
  loadState();
  updateAuthUI();
  renderTasks();
}

authToggle.addEventListener('click', () => {
  if (activeUser) {
    activeUser = null;
    saveState();
    updateAuthUI();
  } else {
    authPanel.classList.toggle('hidden');
  }
});

authForm.addEventListener('submit', handleAuthSubmit);
switchMode.addEventListener('click', () => {
  authMode = authMode === 'login' ? 'register' : 'login';
  authForm.querySelector('button[type="submit"]').textContent = authMode === 'login' ? 'Login' : 'Register';
  switchMode.textContent = authMode === 'login' ? 'Create an account' : 'Switch to login';
});

newTaskBtn.addEventListener('click', () => {
  resetForm();
  openModal();
});

closeModal.addEventListener('click', closeModalWindow);
cancelTask.addEventListener('click', closeModalWindow);
refreshTasks.addEventListener('click', renderTasks);
searchInput.addEventListener('input', renderTasks);
filterButtons.forEach(button => button.addEventListener('click', () => setFilter(button.dataset.filter)));

taskForm.addEventListener('submit', handleTaskSubmit);
taskGrid.addEventListener('click', handleTaskGridClick);

initialize();
