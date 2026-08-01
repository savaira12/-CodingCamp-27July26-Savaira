/* =========================================================
   LIFE DASHBOARD — app.js
   Features: Greeting + Clock, Focus Timer (custom duration),
             To-Do List (add/edit/delete/done/sort/no-dupe),
             Quick Links, Light/Dark mode, Custom name
   Challenges: Light/Dark mode, Custom name, Change Pomodoro
               time, Prevent duplicate tasks, Sort tasks
   ========================================================= */

/* ─────────────────────────────────────────
   STORAGE HELPERS
───────────────────────────────────────── */
const Storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }
};

/* ─────────────────────────────────────────
   GREETING & CLOCK
───────────────────────────────────────── */
const greetingEl  = document.getElementById('greeting');
const userNameEl  = document.getElementById('user-greeting');
const datetimeEl  = document.getElementById('datetime');
const nameInput   = document.getElementById('name-input');
const saveNameBtn = document.getElementById('save-name-btn');

function getGreeting(hour) {
  if (hour >= 5  && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  if (hour >= 17 && hour < 21) return 'Good evening';
  return 'Good night';
}

function updateClock() {
  const now  = new Date();
  const hour = now.getHours();

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  greetingEl.textContent = getGreeting(hour) + '!';
  datetimeEl.textContent = `${dateStr}  ·  ${timeStr}`;
}

function loadName() {
  const name = Storage.get('userName', '');
  userNameEl.textContent = name ? `Hello, ${name} 👋` : 'Welcome 👋';
  if (name) nameInput.value = name;
}

saveNameBtn.addEventListener('click', () => {
  const name = nameInput.value.trim();
  Storage.set('userName', name);
  userNameEl.textContent = name ? `Hello, ${name} 👋` : 'Welcome 👋';
  nameInput.blur();
});

nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveNameBtn.click();
});

// Kick off clock
loadName();
updateClock();
setInterval(updateClock, 1000);

/* ─────────────────────────────────────────
   DARK / LIGHT MODE
───────────────────────────────────────── */
const themeToggle = document.getElementById('theme-toggle');
const themeIcon   = document.getElementById('theme-icon');

function applyTheme(isDark) {
  document.body.classList.toggle('dark', isDark);
  document.body.classList.toggle('light', !isDark);
  themeIcon.textContent = isDark ? '☀️' : '🌙';
}

let isDark = Storage.get('darkMode', false);
applyTheme(isDark);

themeToggle.addEventListener('click', () => {
  isDark = !isDark;
  Storage.set('darkMode', isDark);
  applyTheme(isDark);
});

/* ─────────────────────────────────────────
   FOCUS TIMER
───────────────────────────────────────── */
const timerDisplay   = document.getElementById('timer-display');
const startBtn       = document.getElementById('start-btn');
const stopBtn        = document.getElementById('stop-btn');
const resetBtn       = document.getElementById('reset-btn');
const timerStatus    = document.getElementById('timer-status');
const timerMinInput  = document.getElementById('timer-minutes');
const setTimerBtn    = document.getElementById('set-timer-btn');

let totalSeconds   = Storage.get('timerDuration', 25) * 60;
let remainingSeconds = totalSeconds;
let timerInterval  = null;
let timerRunning   = false;

// Restore saved duration into the input
timerMinInput.value = Storage.get('timerDuration', 25);

function formatTime(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function updateTimerDisplay() {
  timerDisplay.textContent = formatTime(remainingSeconds);
}

function setTimerDuration() {
  if (timerRunning) return;
  const mins = parseInt(timerMinInput.value, 10);
  if (isNaN(mins) || mins < 1 || mins > 120) {
    timerStatus.textContent = 'Enter a value between 1 and 120 minutes.';
    return;
  }
  totalSeconds     = mins * 60;
  remainingSeconds = totalSeconds;
  Storage.set('timerDuration', mins);
  updateTimerDisplay();
  timerStatus.textContent = `Timer set to ${mins} minute${mins > 1 ? 's' : ''}.`;
}

function startTimer() {
  if (timerRunning || remainingSeconds === 0) return;
  timerRunning = true;
  startBtn.disabled = true;
  stopBtn.disabled  = false;
  timerStatus.textContent = 'Focus! 🎯';

  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateTimerDisplay();
    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      startBtn.disabled = false;
      stopBtn.disabled  = true;
      timerStatus.textContent = '🎉 Time\'s up! Great focus session!';
      remainingSeconds = 0;
      // Browser notification if permission granted
      if (Notification.permission === 'granted') {
        new Notification('Focus Timer', { body: 'Time\'s up! Great work! 🎉' });
      }
    }
  }, 1000);
}

function stopTimer() {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerRunning = false;
  startBtn.disabled = false;
  stopBtn.disabled  = true;
  timerStatus.textContent = 'Paused ⏸';
}

function resetTimer() {
  clearInterval(timerInterval);
  timerRunning = false;
  remainingSeconds = totalSeconds;
  startBtn.disabled = false;
  stopBtn.disabled  = true;
  updateTimerDisplay();
  timerStatus.textContent = '';
}

setTimerBtn.addEventListener('click', setTimerDuration);
timerMinInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') setTimerDuration(); });
startBtn.addEventListener('click', startTimer);
stopBtn.addEventListener('click', stopTimer);
resetBtn.addEventListener('click', resetTimer);

// Request notification permission on first interaction
document.addEventListener('click', () => {
  if (Notification.permission === 'default') Notification.requestPermission();
}, { once: true });

updateTimerDisplay();

/* ─────────────────────────────────────────
   TO-DO LIST
───────────────────────────────────────── */
const todoInput    = document.getElementById('todo-input');
const addTaskBtn   = document.getElementById('add-task-btn');
const todoListEl   = document.getElementById('todo-list');
const todoEmptyEl  = document.getElementById('todo-empty');
const sortButtons  = document.querySelectorAll('[data-sort]');

let tasks       = Storage.get('tasks', []);
let currentSort = Storage.get('taskSort', 'added');

/* -- Task data model --
   { id, text, done, createdAt }
*/

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function saveTasks() {
  Storage.set('tasks', tasks);
}

function getSortedTasks() {
  const copy = [...tasks];
  switch (currentSort) {
    case 'az':    return copy.sort((a, b) => a.text.localeCompare(b.text));
    case 'za':    return copy.sort((a, b) => b.text.localeCompare(a.text));
    case 'done':  return copy.sort((a, b) => Number(a.done) - Number(b.done));
    case 'added':
    default:      return copy.sort((a, b) => a.createdAt - b.createdAt);
  }
}

function renderTasks() {
  todoListEl.innerHTML = '';
  const sorted = getSortedTasks();

  if (sorted.length === 0) {
    todoEmptyEl.classList.add('visible');
    return;
  }
  todoEmptyEl.classList.remove('visible');

  sorted.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.done ? ' done' : '');
    li.dataset.id = task.id;
    li.innerHTML = `
      <input type="checkbox" class="task-checkbox" ${task.done ? 'checked' : ''} title="Mark done" />
      <span class="task-text">${escapeHtml(task.text)}</span>
      <div class="task-actions">
        <button class="task-btn edit-btn" title="Edit task">✏️</button>
        <button class="task-btn delete-btn" title="Delete task">🗑️</button>
      </div>`;
    todoListEl.appendChild(li);
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function addTask() {
  const text = todoInput.value.trim();
  if (!text) return;

  // Challenge: Prevent duplicate tasks (case-insensitive)
  const duplicate = tasks.some(t => t.text.toLowerCase() === text.toLowerCase());
  if (duplicate) {
    todoInput.style.borderColor = 'var(--danger)';
    todoInput.placeholder = 'Task already exists!';
    setTimeout(() => {
      todoInput.style.borderColor = '';
      todoInput.placeholder = 'Add a new task...';
    }, 1800);
    return;
  }

  tasks.push({ id: generateId(), text, done: false, createdAt: Date.now() });
  saveTasks();
  renderTasks();
  todoInput.value = '';
  todoInput.focus();
}

function toggleDone(id) {
  const task = tasks.find(t => t.id === id);
  if (task) { task.done = !task.done; saveTasks(); renderTasks(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

function startEdit(id, li) {
  const task    = tasks.find(t => t.id === id);
  if (!task) return;
  const spanEl  = li.querySelector('.task-text');
  const actionsEl = li.querySelector('.task-actions');

  const input = document.createElement('input');
  input.type  = 'text';
  input.className = 'task-edit-input';
  input.value = task.text;
  input.maxLength = 100;

  spanEl.replaceWith(input);
  actionsEl.innerHTML = `
    <button class="task-btn save-edit-btn" title="Save">💾</button>
    <button class="task-btn cancel-edit-btn" title="Cancel">✖️</button>`;
  input.focus();
  input.select();

  function saveEdit() {
    const newText = input.value.trim();
    if (!newText) return;

    // Prevent duplicate on edit (excluding itself)
    const duplicate = tasks.some(t => t.id !== id && t.text.toLowerCase() === newText.toLowerCase());
    if (duplicate) {
      input.style.borderColor = 'var(--danger)';
      input.title = 'Duplicate task!';
      setTimeout(() => { input.style.borderColor = ''; input.title = ''; }, 1600);
      return;
    }
    task.text = newText;
    saveTasks();
    renderTasks();
  }

  function cancelEdit() { renderTasks(); }

  actionsEl.querySelector('.save-edit-btn').addEventListener('click', saveEdit);
  actionsEl.querySelector('.cancel-edit-btn').addEventListener('click', cancelEdit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  saveEdit();
    if (e.key === 'Escape') cancelEdit();
  });
}

// Delegate task list events
todoListEl.addEventListener('change', (e) => {
  if (e.target.classList.contains('task-checkbox')) {
    const id = e.target.closest('.task-item').dataset.id;
    toggleDone(id);
  }
});

todoListEl.addEventListener('click', (e) => {
  const li = e.target.closest('.task-item');
  if (!li) return;
  const id = li.dataset.id;

  if (e.target.closest('.edit-btn'))   startEdit(id, li);
  if (e.target.closest('.delete-btn')) deleteTask(id);
});

addTaskBtn.addEventListener('click', addTask);
todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTask(); });

// Sort buttons
sortButtons.forEach(btn => {
  if (btn.dataset.sort === currentSort) btn.classList.add('active-sort');
  btn.addEventListener('click', () => {
    currentSort = btn.dataset.sort;
    Storage.set('taskSort', currentSort);
    sortButtons.forEach(b => b.classList.remove('active-sort'));
    btn.classList.add('active-sort');
    renderTasks();
  });
});

renderTasks();

/* ─────────────────────────────────────────
   QUICK LINKS
───────────────────────────────────────── */
const linkNameInput = document.getElementById('link-name');
const linkUrlInput  = document.getElementById('link-url');
const addLinkBtn    = document.getElementById('add-link-btn');
const linksGrid     = document.getElementById('links-grid');
const linksEmptyEl  = document.getElementById('links-empty');

let links = Storage.get('quickLinks', [
  { id: 'g1', name: 'Google',   url: 'https://google.com' },
  { id: 'g2', name: 'YouTube',  url: 'https://youtube.com' },
  { id: 'g3', name: 'GitHub',   url: 'https://github.com' }
]);

function saveLinks() {
  Storage.set('quickLinks', links);
}

function getFaviconUrl(url) {
  try {
    const { hostname } = new URL(url);
    return `https://www.google.com/s2/favicons?sz=32&domain=${hostname}`;
  } catch { return ''; }
}

function renderLinks() {
  linksGrid.innerHTML = '';

  if (links.length === 0) {
    linksEmptyEl.classList.add('visible');
    return;
  }
  linksEmptyEl.classList.remove('visible');

  links.forEach(link => {
    const anchor = document.createElement('a');
    anchor.href   = link.url;
    anchor.target = '_blank';
    anchor.rel    = 'noopener noreferrer';
    anchor.className = 'link-item';
    anchor.dataset.id = link.id;

    const favicon = getFaviconUrl(link.url);
    anchor.innerHTML = `
      ${favicon ? `<img class="link-favicon" src="${favicon}" alt="" loading="lazy" onerror="this.style.display='none'" />` : ''}
      <span>${escapeHtml(link.name)}</span>
      <button class="link-delete" title="Remove link">✕</button>`;

    // Stop the delete button from navigating
    anchor.querySelector('.link-delete').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteLink(link.id);
    });

    linksGrid.appendChild(anchor);
  });
}

function addLink() {
  const name = linkNameInput.value.trim();
  const url  = linkUrlInput.value.trim();
  if (!name || !url) return;

  // Auto-prepend https:// if missing
  const fullUrl = /^https?:\/\//i.test(url) ? url : 'https://' + url;

  try { new URL(fullUrl); } catch {
    linkUrlInput.style.borderColor = 'var(--danger)';
    setTimeout(() => { linkUrlInput.style.borderColor = ''; }, 1800);
    return;
  }

  links.push({ id: generateId(), name, url: fullUrl });
  saveLinks();
  renderLinks();
  linkNameInput.value = '';
  linkUrlInput.value  = '';
  linkNameInput.focus();
}

function deleteLink(id) {
  links = links.filter(l => l.id !== id);
  saveLinks();
  renderLinks();
}

addLinkBtn.addEventListener('click', addLink);
linkUrlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addLink(); });
linkNameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') linkUrlInput.focus(); });

renderLinks();
