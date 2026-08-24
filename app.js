const STORAGE_KEY = "office-calendar-todos";
const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

const monthLabel = document.getElementById("month-label");
const calendarGrid = document.getElementById("calendar-grid");
const selectedDateLabel = document.getElementById("selected-date-label");
const todoList = document.getElementById("todo-list");
const emptyState = document.getElementById("empty-state");
const addForm = document.getElementById("add-form");
const titleInput = document.getElementById("todo-title");
const currentTime = document.getElementById("current-time");

let viewYear;
let viewMonth;
let selectedDate;
let todos = loadTodos();

function pad(value) {
  return String(value).padStart(2, "0");
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function formatMonthLabel(year, month) {
  return `${year}. ${pad(month + 1)}`;
}

function formatSelectedDate(key) {
  const date = parseDateKey(key);
  const weekday = WEEKDAY_LABELS[date.getDay()];
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())} ${weekday}`;
}

function todosForDate(dateKey) {
  return todos.filter((todo) => todo.date === dateKey);
}

function dateMeta(dateKey) {
  const items = todosForDate(dateKey);
  return {
    hasTodos: items.length > 0,
    hasUrgent: items.some((todo) => todo.priority === "urgent" && !todo.done),
  };
}

function renderCalendar() {
  monthLabel.textContent = formatMonthLabel(viewYear, viewMonth);
  calendarGrid.innerHTML = "";

  const first = new Date(viewYear, viewMonth, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevDays = new Date(viewYear, viewMonth, 0).getDate();
  const todayKey = toDateKey(startOfToday());
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  for (let index = 0; index < totalCells; index += 1) {
    const dayNumber = index - startOffset + 1;
    let cellYear = viewYear;
    let cellMonth = viewMonth;
    let cellDay = dayNumber;
    let outside = false;

    if (dayNumber < 1) {
      cellMonth = viewMonth - 1;
      cellDay = prevDays + dayNumber;
      outside = true;
      if (cellMonth < 0) {
        cellMonth = 11;
        cellYear -= 1;
      }
    } else if (dayNumber > daysInMonth) {
      cellMonth = viewMonth + 1;
      cellDay = dayNumber - daysInMonth;
      outside = true;
      if (cellMonth > 11) {
        cellMonth = 0;
        cellYear += 1;
      }
    }

    const dateKey = `${cellYear}-${pad(cellMonth + 1)}-${pad(cellDay)}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day-cell";
    button.dataset.date = dateKey;
    if (outside) button.classList.add("outside");
    if (dateKey === todayKey) button.classList.add("today");
    if (dateKey === selectedDate) button.classList.add("selected");

    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = String(cellDay);
    button.appendChild(number);

    const meta = dateMeta(dateKey);
    if (meta.hasTodos) {
      const dots = document.createElement("div");
      dots.className = "day-dots";
      const dot = document.createElement("span");
      if (meta.hasUrgent) dot.classList.add("urgent");
      dots.appendChild(dot);
      button.appendChild(dots);
    }

    button.addEventListener("click", () => {
      selectedDate = dateKey;
      if (outside) {
        viewYear = cellYear;
        viewMonth = cellMonth;
      }
      render();
    });

    calendarGrid.appendChild(button);
  }
}

function renderTodos() {
  selectedDateLabel.textContent = formatSelectedDate(selectedDate);
  const items = todosForDate(selectedDate).slice().sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (a.priority !== b.priority) return a.priority === "urgent" ? -1 : 1;
    return a.createdAt - b.createdAt;
  });

  todoList.innerHTML = "";
  emptyState.classList.toggle("hidden", items.length > 0);

  items.forEach((todo) => {
    const li = document.createElement("li");
    li.className = "todo-item";
    if (todo.priority === "urgent") li.classList.add("urgent");
    if (todo.done) li.classList.add("done");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = todo.done;
    checkbox.setAttribute("aria-label", `${todo.title} 완료`);
    checkbox.addEventListener("change", () => {
      todo.done = checkbox.checked;
      saveTodos();
      render();
    });

    const body = document.createElement("div");
    body.className = "todo-body";

    const title = document.createElement("span");
    title.className = "todo-title";
    title.textContent = todo.title;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = todo.priority === "urgent" ? "긴급" : "일반";

    body.append(title, badge);
    li.append(checkbox, body);
    todoList.appendChild(li);
  });
}

function render() {
  renderCalendar();
  renderTodos();
}

document.getElementById("prev-month").addEventListener("click", () => {
  viewMonth -= 1;
  if (viewMonth < 0) {
    viewMonth = 11;
    viewYear -= 1;
  }
  renderCalendar();
});

document.getElementById("next-month").addEventListener("click", () => {
  viewMonth += 1;
  if (viewMonth > 11) {
    viewMonth = 0;
    viewYear += 1;
  }
  renderCalendar();
});

addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;

  const priority = addForm.elements.priority.value;
  todos.push({
    id: crypto.randomUUID(),
    date: selectedDate,
    title,
    priority,
    done: false,
    createdAt: Date.now(),
  });
  saveTodos();
  addForm.reset();
  addForm.elements.priority.value = "normal";
  titleInput.focus();
  render();
});

function formatClock(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function tickClock() {
  const now = new Date();
  currentTime.textContent = formatClock(now);
  currentTime.dateTime = now.toISOString();

  const highlighted = document.querySelector(".day-cell.today");
  if (highlighted && highlighted.dataset.date !== toDateKey(now)) {
    renderCalendar();
  }
}

const today = startOfToday();
viewYear = today.getFullYear();
viewMonth = today.getMonth();
selectedDate = toDateKey(today);
render();
tickClock();
setInterval(tickClock, 1000);
