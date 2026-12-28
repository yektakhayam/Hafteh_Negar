const STORAGE_KEY = "hafteh-negar-habits-v1";
const WEEKDAYS = ["شنبه", "یکشنبه", "دوشنبه", "سه شنبه", "چهارشنبه", "پنجشنبه", "جمعه"];
const INITIALS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

function fa(value) {
  return String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);
}

const listEl = document.getElementById("habit-list");
const emptyEl = document.getElementById("empty-state");
const formEl = document.getElementById("add-form");
const inputEl = document.getElementById("habit-input");
const addButtonEl = document.getElementById("add-button");
const formMessageEl = document.getElementById("form-message");
const boardStatusEl = document.getElementById("board-status");
const resetButtonEl = document.getElementById("reset-week");
const weekRangeTextEl = document.getElementById("week-range-text");

let habits = loadHabits();

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function completion(checks) {
  return checks.filter(Boolean).length;
}

function percent(checks) {
  return Math.round((completion(checks) / checks.length) * 100);
}

function longestStreak(checks) {
  let best = 0;
  let run = 0;
  for (const checked of checks) {
    run = checked ? run + 1 : 0;
    if (run > best) best = run;
  }
  return best;
}

function currentDayIndex() {
  // Date#getDay(): یکشنبه = 0 ... شنبه = 6. ترتیب ما از شنبه آغاز می‌شود.
  return (new Date().getDay() + 1) % 7;
}

function loadHabits() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item) => item && typeof item.title === "string")
      .map((item) => ({
        id: typeof item.id === "string" ? item.id : makeId(),
        title: item.title,
        checks: Array.isArray(item.checks) && item.checks.length === 7
          ? item.checks.map(Boolean)
          : Array(7).fill(false),
      }));
  } catch (error) {
    return [];
  }
}

function saveHabits() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  } catch (error) {
    // ممکن است ذخیره‌سازی غیرفعال باشد.
  }
}

function formatPersianDayMonth(date) {
  const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
    day: "numeric",
    month: "long",
  }).formatToParts(date);

  const day = parts.find((p) => p.type === "day")?.value ?? "";
  const monthEn = parts.find((p) => p.type === "month")?.value ?? "";

  const MONTHS_FA = {
    Farvardin: "فروردین",
    Ordibehesht: "اردیبهشت",
    Khordad: "خرداد",
    Tir: "تیر",
    Mordad: "مرداد",
    Shahrivar: "شهریور",
    Mehr: "مهر",
    Aban: "آبان",
    Azar: "آذر",
    Dey: "دی",
    Bahman: "بهمن",
    Esfand: "اسفند",
  };

  const monthFa = MONTHS_FA[monthEn] || new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    month: "long",
  }).format(date);

  return `${fa(day)} ${monthFa}`;
}

function formatWeekRange() {
  const now = new Date();
  const daysSinceSaturday = (now.getDay() + 1) % 7;

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceSaturday);
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysSinceSaturday + 6);

  return `${formatPersianDayMonth(start)} – ${formatPersianDayMonth(end)}`;
}

function updateStats() {
  const totalTicks = habits.length * 7;
  const doneTicks = habits.reduce((sum, habit) => sum + completion(habit.checks), 0);
  const overall = totalTicks === 0 ? 0 : Math.round((doneTicks / totalTicks) * 100);
  const best = habits.reduce((max, habit) => Math.max(max, longestStreak(habit.checks)), 0);
  const today = currentDayIndex();
  const todayDone = habits.filter((habit) => habit.checks[today]).length;

  document.getElementById("overall-percent").textContent = `${fa(overall)}٪`;
  document.getElementById("overall-breakdown").textContent =
    `${fa(doneTicks)} تیک از ${fa(totalTicks)} تیک انجام شد`;
  document.getElementById("progress-fill").style.width = `${overall}%`;
  document.getElementById("progress-track").setAttribute("aria-valuenow", String(overall));
  document.getElementById("best-streak").textContent = fa(best);
  document.getElementById("today-ticks").textContent = `${fa(todayDone)} از ${fa(habits.length)}`;
  document.getElementById("today-label").textContent = WEEKDAYS[today];
}

function createStamp(habit, index, today) {
  const cell = document.createElement("div");
  cell.className = "day-cell";

  const label = document.createElement("span");
  label.className = "day-label" + (index === today ? " is-today" : "");
  label.textContent = INITIALS[index];

  const stamp = document.createElement("button");
  stamp.type = "button";
  stamp.className = "stamp" +
    (habit.checks[index] ? " done" : "") +
    (index === today ? " is-today" : "");
  stamp.setAttribute("aria-pressed", String(habit.checks[index]));
  stamp.setAttribute(
    "aria-label",
    `${habit.title}، ${WEEKDAYS[index]}: ${habit.checks[index] ? "انجام شده" : "انجام نشده"}`
  );
  stamp.title = `${WEEKDAYS[index]}${index === today ? " (امروز)" : ""}`;
  stamp.addEventListener("click", () => {
    habit.checks[index] = !habit.checks[index];
    saveHabits();
    render();
  });

  cell.append(label, stamp);
  return cell;
}

function createHabitRow(habit, today) {
  const row = document.createElement("article");
  row.className = "habit-row";

  const top = document.createElement("div");
  top.className = "habit-top";

  const heading = document.createElement("div");
  const title = document.createElement("h3");
  title.className = "habit-title";
  title.textContent = habit.title;

  const meta = document.createElement("p");
  meta.className = "habit-meta";
  meta.textContent = `${fa(completion(habit.checks))} از ۷ روز این هفته`;
  heading.append(title, meta);

  const side = document.createElement("div");
  side.className = "habit-side";

  const value = document.createElement("span");
  value.className = "habit-percent";
  value.textContent = `${fa(percent(habit.checks))}٪`;

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "btn-delete";
 remove.innerHTML = `
<svg viewBox="0 0 24 24" class="delete-icon"
fill="none" stroke="currentColor"
stroke-width="1.7" stroke-linecap="round"
stroke-linejoin="round">
<path d="M3 6h18"/>
<path d="M8 6V4h8v2"/>
<path d="m19 6-1 14H6L5 6"/>
<path d="M10 11v5"/>
<path d="M14 11v5"/>
</svg>`;
  remove.setAttribute("aria-label", `حذف عادت: ${habit.title}`);
  remove.title = "حذف عادت";
  remove.addEventListener("click", () => {
    habits = habits.filter((item) => item.id !== habit.id);
    saveHabits();
    render();
  });
  side.append(value, remove);

  const stamps = document.createElement("div");
  stamps.className = "stamps";
  for (let i = 0; i < 7; i++) {
    stamps.append(createStamp(habit, i, today));
  }

  top.append(heading, side);
  row.append(top, stamps);
  return row;
}

function render() {
  listEl.replaceChildren();
  const today = currentDayIndex();

  for (const habit of habits) {
    listEl.append(createHabitRow(habit, today));
  }

  emptyEl.hidden = habits.length > 0;
  updateStats();
}

function resetWeek() {
  for (const habit of habits) {
    habit.checks = Array(7).fill(false);
  }
  saveHabits();
  render();
  boardStatusEl.textContent = habits.length
    ? "هفته بازنشانی شد. نام همه عادت ها حفظ شد."
    : "هنوز عادتی برای بازنشانی وجود ندارد.";
}

formEl.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = inputEl.value.trim();
  if (!title) {
    formMessageEl.textContent = "ابتدا نام عادتی را بنویسید.";
    inputEl.focus();
    return;
  }

  habits.push({ id: makeId(), title, checks: Array(7).fill(false) });
  inputEl.value = "";
  addButtonEl.disabled = true;
  formMessageEl.textContent = "";
  boardStatusEl.textContent = "";
  saveHabits();
  render();
  inputEl.focus();
});

inputEl.addEventListener("input", () => {
  addButtonEl.disabled = inputEl.value.trim() === "";
  if (formMessageEl.textContent) formMessageEl.textContent = "";
});

resetButtonEl.addEventListener("click", resetWeek);

weekRangeTextEl.textContent = formatWeekRange();
addButtonEl.disabled = true;
render();
