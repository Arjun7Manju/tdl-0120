(() => {
  const STORAGE_KEY = "simple-todo-list-v1";

  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const list = document.getElementById("todo-list");
  const emptyState = document.getElementById("empty-state");
  const itemsLeft = document.getElementById("items-left");
  const clearCompletedBtn = document.getElementById("clear-completed");
  const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));

  let todos = loadTodos();
  let currentFilter = "all";
  let editingId = null;

  function loadTodos() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.text === "string" &&
          typeof item.completed === "boolean"
      );
    } catch {
      return [];
    }
  }

  function saveTodos() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // Ignore storage errors (e.g., quota exceeded or disabled storage)
    }
  }

  function generateId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    todos.unshift({
      id: generateId(),
      text: trimmed,
      completed: false,
    });
    saveTodos();
    render();
  }

  function toggleTodo(id) {
    const todo = todos.find((item) => item.id === id);
    if (!todo) return;
    todo.completed = !todo.completed;
    saveTodos();
    render();
  }

  function deleteTodo(id) {
    todos = todos.filter((item) => item.id !== id);
    if (editingId === id) editingId = null;
    saveTodos();
    render();
  }

  function updateTodoText(id, newText) {
    const trimmed = newText.trim();
    if (trimmed) {
      const todo = todos.find((item) => item.id === id);
      if (todo) {
        todo.text = trimmed;
        saveTodos();
      }
    }
    editingId = null;
    render();
  }

  function clearCompleted() {
    todos = todos.filter((item) => !item.completed);
    saveTodos();
    render();
  }

  function getFilteredTodos() {
    if (currentFilter === "active") return todos.filter((item) => !item.completed);
    if (currentFilter === "completed") return todos.filter((item) => item.completed);
    return todos;
  }

  function getEmptyMessage() {
    if (currentFilter === "active") return "No active tasks. You're all caught up!";
    if (currentFilter === "completed") return "No completed tasks yet.";
    return "No tasks yet. Add one above!";
  }

  function createTodoElement(todo) {
    const li = document.createElement("li");
    li.className = todo.completed ? "todo-item completed" : "todo-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "todo-checkbox";
    checkbox.checked = todo.completed;
    checkbox.setAttribute("aria-label", `Mark "${todo.text}" as ${todo.completed ? "active" : "completed"}`);
    checkbox.addEventListener("change", () => toggleTodo(todo.id));
    li.appendChild(checkbox);

    if (editingId === todo.id) {
      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.className = "todo-edit-input";
      editInput.value = todo.text;
      editInput.maxLength = 200;
      editInput.setAttribute("aria-label", "Edit task");

      let handled = false;
      const commit = () => {
        if (handled) return;
        handled = true;
        updateTodoText(todo.id, editInput.value);
      };
      const cancel = () => {
        if (handled) return;
        handled = true;
        editingId = null;
        render();
      };

      editInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        } else if (event.key === "Escape") {
          event.preventDefault();
          cancel();
        }
      });
      editInput.addEventListener("blur", commit);

      li.appendChild(editInput);
      requestAnimationFrame(() => {
        editInput.focus();
        editInput.select();
      });
    } else {
      const textSpan = document.createElement("span");
      textSpan.className = "todo-text";
      textSpan.textContent = todo.text;
      textSpan.title = "Double-click to edit";
      textSpan.addEventListener("dblclick", () => {
        editingId = todo.id;
        render();
      });
      li.appendChild(textSpan);

      const actions = document.createElement("div");
      actions.className = "todo-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "icon-btn";
      editBtn.textContent = "Edit";
      editBtn.setAttribute("aria-label", `Edit "${todo.text}"`);
      editBtn.addEventListener("click", () => {
        editingId = todo.id;
        render();
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "icon-btn delete";
      deleteBtn.textContent = "Delete";
      deleteBtn.setAttribute("aria-label", `Delete "${todo.text}"`);
      deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

      actions.append(editBtn, deleteBtn);
      li.appendChild(actions);
    }

    return li;
  }

  function render() {
    const visible = getFilteredTodos();
    list.replaceChildren(...visible.map(createTodoElement));

    emptyState.hidden = visible.length > 0;
    emptyState.textContent = getEmptyMessage();

    const activeCount = todos.filter((item) => !item.completed).length;
    const completedCount = todos.length - activeCount;

    itemsLeft.textContent = `${activeCount} ${activeCount === 1 ? "item" : "items"} left`;
    clearCompletedBtn.hidden = completedCount === 0;

    for (const btn of filterButtons) {
      const isActive = btn.dataset.filter === currentFilter;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    addTodo(input.value);
    input.value = "";
    input.focus();
  });

  for (const btn of filterButtons) {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter;
      editingId = null;
      render();
    });
  }

  clearCompletedBtn.addEventListener("click", clearCompleted);

  render();
})();
