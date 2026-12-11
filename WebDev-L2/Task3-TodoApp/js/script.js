(() => {
  "use strict";

  const STORAGE_KEY = "daylist.tasks.v1";
  const form = document.querySelector("#task-form");
  const input = document.querySelector("#task-input");
  const pendingList = document.querySelector("#pending-list");
  const completedList = document.querySelector("#completed-list");
  const pendingCount = document.querySelector("#pending-count");
  const completedCount = document.querySelector("#completed-count");
  const pendingEmpty = document.querySelector("#pending-empty");
  const completedEmpty = document.querySelector("#completed-empty");
  const toast = document.querySelector("#toast");

  let tasks = loadTasks();
  let toastTimer;

  function loadTasks() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved.filter(isValidTask) : [];
    } catch {
      return [];
    }
  }

  function isValidTask(task) {
    return (
      task &&
      typeof task.id === "string" &&
      typeof task.text === "string" &&
      typeof task.createdAt === "string" &&
      typeof task.completed === "boolean"
    );
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch {
      showToast("Couldn't save changes on this device.");
    }
  }

  function createId() {
    return (
      globalThis.crypto?.randomUUID?.() ||
      `task-${Date.now()}-${Math.random().toString(16).slice(2)}`
    );
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function makeButton(label, symbol, className, action, taskId) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.dataset.action = action;
    button.dataset.id = taskId;
    button.setAttribute("aria-label", label);
    button.title = label;
    button.textContent = symbol;
    return button;
  }

  function renderTask(task) {
    const item = document.createElement("li");
    item.className = "task-item";
    item.dataset.id = task.id;

    const toggle = makeButton(
      task.completed ? "Move to pending" : "Mark complete",
      task.completed ? "✓" : "",
      "complete-toggle",
      "toggle",
      task.id,
    );

    const content = document.createElement("div");
    content.className = "task-content";
    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;
    const time = document.createElement("time");
    time.className = "task-time";
    time.dateTime = task.completedAt || task.createdAt;
    time.textContent = task.completed
      ? `Completed ${formatDate(task.completedAt || task.createdAt)}`
      : `Added ${formatDate(task.createdAt)}`;
    content.append(text, time);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(
      makeButton("Edit task", "✎", "icon-button", "edit", task.id),
      makeButton("Delete task", "×", "icon-button delete", "delete", task.id),
    );

    item.append(toggle, content, actions);
    return item;
  }

  function render() {
    const pending = tasks.filter((task) => !task.completed);
    const completed = tasks.filter((task) => task.completed);

    pendingList.replaceChildren(...pending.map(renderTask));
    completedList.replaceChildren(...completed.map(renderTask));

    pendingCount.textContent = pending.length;
    completedCount.textContent = completed.length;
    pendingEmpty.hidden = pending.length > 0;
    completedEmpty.hidden = completed.length > 0;
  }

  function addTask(text) {
    const cleanText = text.trim();
    if (!cleanText) return;
    tasks.unshift({
      id: createId(),
      text: cleanText,
      createdAt: new Date().toISOString(),
      completed: false,
      completedAt: null,
    });
    saveTasks();
    render();
    showToast("Task added to your list.");
  }

  function toggleTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;
    saveTasks();
    render();
    showToast(
      task.completed
        ? "Nicely done. Task completed!"
        : "Task moved back to pending.",
    );
  }

  function deleteTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    tasks = tasks.filter((item) => item.id !== id);
    saveTasks();
    render();
    showToast("Task deleted.");
  }

  function beginEdit(item, task) {
    const content = item.querySelector(".task-content");
    const form = document.createElement("form");
    form.className = "edit-form";
    const field = document.createElement("input");
    field.className = "edit-input";
    field.type = "text";
    field.maxLength = 180;
    field.value = task.text;
    field.setAttribute("aria-label", "Edit task");
    const save = document.createElement("button");
    save.className = "edit-save";
    save.type = "submit";
    save.textContent = "Save";
    const cancel = document.createElement("button");
    cancel.className = "edit-cancel";
    cancel.type = "button";
    cancel.textContent = "Cancel";
    form.append(field, save, cancel);
    content.replaceChildren(form);
    item.querySelector(".task-actions").hidden = true;
    field.focus();
    field.select();

    const finish = (shouldSave) => {
      if (shouldSave) {
        const value = field.value.trim();
        if (!value) {
          field.focus();
          showToast("A task can't be empty.");
          return;
        }
        task.text = value;
        saveTasks();
        showToast("Task updated.");
      }
      render();
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      finish(true);
    });
    cancel.addEventListener("click", () => finish(false));
    field.addEventListener("keydown", (event) => {
      if (event.key === "Escape") finish(false);
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    addTask(input.value);
    input.value = "";
    input.focus();
  });

  document.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "toggle") toggleTask(id);
    if (action === "delete") deleteTask(id);
    if (action === "edit") {
      const task = tasks.find((item) => item.id === id);
      const item = button.closest(".task-item");
      if (task && item) beginEdit(item, task);
    }
  });

  const now = new Date();
  const dayOfWeek = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
  }).format(now);
  console.log(`Today is ${dayOfWeek}.`);

  document.querySelector("#date-label").textContent = new Intl.DateTimeFormat(
    "en-US",
    { weekday: "long", month: "long", day: "numeric" },
  )
    .format(now)
    .toUpperCase();
  document.querySelector("#today-label").textContent = new Intl.DateTimeFormat(
    "en-US",
    { weekday: "long" },
  )
    .format(now)
    .toUpperCase();

  render();
})();
