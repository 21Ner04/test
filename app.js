"use strict";

const STORAGE_KEY = "dela-todo-tasks-v1";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const emptyState = document.querySelector("#empty-state");
const emptyTitle = document.querySelector("#empty-title");
const emptyCopy = document.querySelector("#empty-copy");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll("[data-filter]");
const toast = document.querySelector("#toast");

let toastTimeout;
let tasks = loadTasks();
let activeFilter = "all";

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError("Сохранённые задачи имеют неверный формат.");

    return parsed.filter(
      (task) =>
        task &&
        typeof task.id === "string" &&
        typeof task.text === "string" &&
        typeof task.completed === "boolean",
    );
  } catch (error) {
    console.error("Не удалось загрузить список задач из хранилища.", error);
    showToast("Не удалось прочитать сохранённые задачи.");
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Не удалось сохранить список задач.", error);
    showToast("Не удалось сохранить задачи. Проверьте настройки браузера.");
  }
}

function createIcon(pathData) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", pathData);
  svg.append(path);

  return svg;
}

function getVisibleTasks() {
  return tasks.filter((task) => {
    if (activeFilter === "active") return !task.completed;
    if (activeFilter === "completed") return task.completed;
    return true;
  });
}

function updateListSummary(visibleTasks) {
  const remaining = tasks.filter((task) => !task.completed).length;

  taskCount.textContent = getTaskCountLabel(remaining);
  emptyState.hidden = visibleTasks.length > 0;
  taskList.hidden = visibleTasks.length === 0;
  clearCompletedButton.hidden = !tasks.some((task) => task.completed);

  if (tasks.length === 0) {
    emptyTitle.textContent = "Чистый лист — отличное начало.";
    emptyCopy.textContent = "Добавьте первую задачу выше.";
  } else if (activeFilter === "active" && visibleTasks.length === 0) {
    emptyTitle.textContent = "Все задачи выполнены!";
    emptyCopy.textContent = "Можно немного выдохнуть.";
  } else if (activeFilter === "completed" && visibleTasks.length === 0) {
    emptyTitle.textContent = "Пока ничего не готово.";
    emptyCopy.textContent = "Выполненные задачи появятся здесь.";
  }
}

function renderTasks({ enteringTaskId = null, preserveScroll = false } = {}) {
  const scrollTop = preserveScroll ? taskList.scrollTop : 0;
  const visibleTasks = getVisibleTasks();

  taskList.replaceChildren();
  for (const task of visibleTasks) {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " is-completed" : ""}`;
    if (task.id === enteringTaskId) item.classList.add("is-entering");

    const toggle = document.createElement("button");
    toggle.className = "task-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", task.completed ? "Отметить как активную" : "Отметить как выполненную");
    toggle.setAttribute("aria-pressed", String(task.completed));
    toggle.append(createIcon("m5 12.5 4.2 4.2L19 7"));
    toggle.addEventListener("click", () => toggleTask(task.id, item, toggle));

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.setAttribute("aria-label", `Удалить задачу: ${task.text}`);
    remove.append(createIcon("M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"));
    remove.addEventListener("click", () => deleteTask(task.id));

    item.append(toggle, text, remove);
    taskList.append(item);
  }

  updateListSummary(visibleTasks);
  taskList.scrollTop = scrollTop;
}

function getTaskCountLabel(count) {
  const remainder10 = count % 10;
  const remainder100 = count % 100;
  if (remainder10 === 1 && remainder100 !== 11) return `${count} задача осталась`;
  if (remainder10 >= 2 && remainder10 <= 4 && (remainder100 < 12 || remainder100 > 14)) {
    return `${count} задачи остались`;
  }
  return `${count} задач осталось`;
}

function addTask(text) {
  const task = { id: crypto.randomUUID(), text, completed: false };
  tasks.unshift(task);
  saveTasks();
  renderTasks({ enteringTaskId: task.id, preserveScroll: true });
}

function toggleTask(id, item, button) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();

  const matchesFilter =
    activeFilter === "all" ||
    (activeFilter === "active" && !task.completed) ||
    (activeFilter === "completed" && task.completed);

  if (!matchesFilter) {
    item.remove();
  } else {
    item.classList.toggle("is-completed", task.completed);
    button.setAttribute("aria-label", task.completed ? "Отметить как активную" : "Отметить как выполненную");
    button.setAttribute("aria-pressed", String(task.completed));
  }

  updateListSummary(getVisibleTasks());
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  renderTasks({ preserveScroll: true });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) {
    taskInput.focus({ preventScroll: true });
    return;
  }

  addTask(text);
  taskInput.value = "";
  taskInput.focus();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      const selected = filterButton === button;
      filterButton.classList.toggle("is-selected", selected);
      filterButton.setAttribute("aria-pressed", String(selected));
    });
    renderTasks();
  });
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks({ preserveScroll: true });
});

renderTasks();
