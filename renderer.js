const { ipcRenderer, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'tasks.json');

let tasks = loadTasks();
let editId = null;

/* ---------- MODAL ---------- */

const modal = document.getElementById('taskModal');
const modalText = document.getElementById('modalText');
const modalPriority = document.getElementById('modalPriority');

function updateSliderColor() {
  modalPriority.className = 'modal-priority p' + modalPriority.value;
}

function openModal(task = null) {
  modal.classList.remove('hidden');

  if (task) {
    editId = task.id;
    modalText.value = task.text;
    modalPriority.value = task.priority;
  } else {
    editId = null;
    modalText.value = '';
    modalPriority.value = 3;
  }

  updateSliderColor();

  setTimeout(() => modalText.focus(), 50);
}

function closeModal() {
  modal.classList.add('hidden');
}

/* ---------- EVENTS ---------- */

document.getElementById('addTaskBtn').onclick = () => openModal();
document.getElementById('closeModalBtn').onclick = closeModal;

modalPriority.oninput = updateSliderColor;

// CMD+ENTER + ESC
modalText.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    saveTask();
  }

  if (e.key === 'Escape') {
    closeModal();
  }
});

function saveTask() {
  const text = modalText.value.trim();
  const priority = Number(modalPriority.value);

  if (!text) return;

  if (editId) {
    const t = tasks.find(t => t.id === editId);
    t.text = text;
    t.priority = priority;
  } else {
    tasks.push({
      id: Date.now(),
      text,
      completed: false,
      priority,
      createdAt: new Date().toISOString()
    });
  }

  saveAndRender();
  closeModal();
}

document.getElementById('saveTaskBtn').onclick = saveTask;

ipcRenderer.on('open-modal', () => openModal());

/* ---------- LINK PARSER ---------- */

function parseLinks(text) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;

  return text.replace(urlRegex, (url) => {
    return `<a href="${url}" class="task-link">${url}</a>`;
  });
}

// ✅ безопасное открытие ссылок (делегирование)
document.addEventListener('click', (e) => {
  const link = e.target.closest('.task-link');

  if (link) {
    e.preventDefault();
    e.stopPropagation();

    const url = link.getAttribute('href');
    shell.openExternal(url);
  }
});

/* ---------- HELPERS ---------- */

function priorityLabel(p) {
  return ["LP", "Low", "Normal", "High", "LIVE"][p - 1];
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

/* ---------- TASK ACTIONS ---------- */

function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  t.completed = !t.completed;
  saveAndRender();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveAndRender();
}

function editTask(id) {
  const t = tasks.find(t => t.id === id);
  openModal(t);
}

/* ---------- RENDER ---------- */

function render() {
  const container = document.getElementById('tasks');
  container.innerHTML = '';

  const sorted = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed - b.completed;
    return b.priority - a.priority;
  });

  sorted.forEach(t => {
    const div = document.createElement('div');
    div.className = `task p${t.priority} ${t.completed ? 'completed' : 'active'}`;

    div.innerHTML = `
      <div class="task-top">
        <div class="task-left">
          
          <input type="checkbox"
            ${t.completed ? 'checked' : ''}
            onclick="toggleTask(${t.id})">

          <div class="task-text">
            ${parseLinks(t.text || "")}
          </div>

        </div>

        <div class="task-actions">
          <button class="icon-btn" onclick="editTask(${t.id})">✏️</button>
          <button class="icon-btn" onclick="deleteTask(${t.id})">🗑️</button>
        </div>
      </div>

      <div class="task-bottom">
        <span class="priority p${t.priority}">
          ${priorityLabel(t.priority)}
        </span>

        <span class="task-date">
          ${formatDate(t.createdAt)}
        </span>
      </div>
    `;

    container.appendChild(div);
  });
}

/* ---------- STORAGE ---------- */

function loadTasks() {
  if (!fs.existsSync(filePath)) return [];
  return JSON.parse(fs.readFileSync(filePath));
}

function saveTasks(tasks) {
  fs.writeFileSync(filePath, JSON.stringify(tasks, null, 2));
}

function saveAndRender() {
  saveTasks(tasks);
  render();
}

/* ---------- INIT ---------- */

render();