/* habits.js
   Page-specific behavior for habit creation/list/tracking/reminders.
*/
(function () {
  const Storage = window.WellnessStorage;
  const Progress = window.WellnessProgress;

  function renderHabitListPage() {
    const container = document.getElementById("habitListContainer");
    if (!container) return;

    const state = Storage.readState();
    const today = Storage.todayKey();

    if (!state.habits.length) {
      container.innerHTML = "<p class='subtle'>No habits yet. Add your first habit.</p>";
      return;
    }

    container.innerHTML = "";
    state.habits.forEach((habit) => {
      const item = document.createElement("article");
      item.className = "item-row";
      item.dataset.id = habit.id;

      const done = !!habit.history[today];
      item.innerHTML = `
        <div>
          <strong>${habit.name}</strong>
          <p class="item-meta">${habit.category} • ${habit.frequency}</p>
          <span class="status ${done ? "done" : "pending"}">${done ? "Completed" : "Pending"}</span>
        </div>
        <div>
          <button class="btn btn-secondary edit-habit-btn" data-id="${habit.id}">Edit</button>
          <button class="btn btn-danger delete-habit-btn" data-id="${habit.id}">Delete</button>
        </div>
      `;
      container.appendChild(item);
    });

    container.addEventListener("click", (event) => {
      const deleteBtn = event.target.closest(".delete-habit-btn");
      const editBtn = event.target.closest(".edit-habit-btn");

      if (deleteBtn) {
        Storage.deleteHabit(deleteBtn.dataset.id);
        renderHabitListPage();
      }

      if (editBtn) {
        const stateNow = Storage.readState();
        const target = stateNow.habits.find((habit) => habit.id === editBtn.dataset.id);
        if (!target) return;

        const name = prompt("Update habit name:", target.name);
        if (name === null || !name.trim()) return;
        const category = prompt("Update category:", target.category) || target.category;
        const frequency = prompt("Update frequency:", target.frequency) || target.frequency;

        Storage.updateHabit(target.id, {
          name: name.trim(),
          category: category.trim(),
          frequency: frequency.trim()
        });
        renderHabitListPage();
      }
    }, { once: true });
  }

  function initAddHabitPage() {
    const form = document.getElementById("habitForm");
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const message = document.getElementById("habitMessage");
      const name = form.habitName.value;
      const category = form.habitCategory.value;
      const frequency = form.habitFrequency.value;

      if (!name.trim() || !category || !frequency) {
        if (message) message.textContent = "Please fill all fields.";
        return;
      }

      Storage.addHabit({ name, category, frequency });
      form.reset();
      if (message) message.textContent = "Habit saved successfully.";
    });
  }

  function renderTrackerPage() {
    const list = document.getElementById("trackerList");
    if (!list) return;

    const today = Storage.todayKey();
    const state = Storage.readState();
    const label = document.getElementById("todayLabel");
    if (label) label.textContent = "Date: " + today;

    if (!state.habits.length) {
      list.innerHTML = "<p class='subtle'>No habits found. Add a habit first.</p>";
      updateTrackerProgress(state.habits);
      return;
    }

    list.innerHTML = "";
    state.habits.forEach((habit) => {
      const row = document.createElement("label");
      row.className = "item-row";
      const checked = !!habit.history[today];

      row.innerHTML = `
        <span>
          <strong>${habit.name}</strong>
          <small class="item-meta">${habit.category} • ${habit.frequency}</small>
        </span>
        <input type="checkbox" data-id="${habit.id}" ${checked ? "checked" : ""} />
      `;
      list.appendChild(row);
    });

    list.addEventListener("change", (event) => {
      const checkbox = event.target.closest("input[type='checkbox']");
      if (!checkbox) return;
      Storage.setHabitCompletion(checkbox.dataset.id, today, checkbox.checked);
      updateTrackerProgress(Storage.readState().habits);
    });

    updateTrackerProgress(state.habits);
  }

  function updateTrackerProgress(habits) {
    const percentElement = document.getElementById("trackerPercent");
    const bar = document.getElementById("trackerBar");
    if (!percentElement || !bar) return;

    const percent = Progress.calculateDailyProgress(habits, Storage.todayKey());
    percentElement.textContent = percent + "%";
    bar.style.width = percent + "%";
  }

  function renderReminderPage() {
    const globalToggle = document.getElementById("globalReminderToggle");
    const list = document.getElementById("reminderHabitList");
    if (!globalToggle || !list) return;

    const state = Storage.readState();
    globalToggle.checked = !!state.settings.remindersEnabled;

    globalToggle.addEventListener("change", () => {
      Storage.setSettings({ remindersEnabled: globalToggle.checked });
    });

    if (!state.habits.length) {
      list.innerHTML = "<p class='subtle'>No habits available for reminders.</p>";
      return;
    }

    list.innerHTML = "";
    state.habits.forEach((habit) => {
      const row = document.createElement("label");
      row.className = "item-row";
      row.innerHTML = `
        <span>
          <strong>${habit.name}</strong>
          <small class="item-meta">${habit.category}</small>
        </span>
        <input type="checkbox" data-id="${habit.id}" ${habit.reminder ? "checked" : ""} />
      `;
      list.appendChild(row);
    });

    list.addEventListener("change", (event) => {
      const target = event.target.closest("input[type='checkbox']");
      if (!target) return;
      Storage.setHabitReminder(target.dataset.id, target.checked);
    });
  }

  function renderTodayHabitSummary(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const state = Storage.readState();
    const today = Storage.todayKey();
    if (!state.habits.length) {
      container.innerHTML = "<p class='subtle'>No habits added yet.</p>";
      return;
    }

    container.innerHTML = "";
    state.habits.forEach((habit) => {
      const done = !!habit.history[today];
      const row = document.createElement("article");
      row.className = "item-row";
      row.innerHTML = `
        <div>
          <strong>${habit.name}</strong>
          <p class="item-meta">${habit.category}</p>
        </div>
        <span class="status ${done ? "done" : "pending"}">${done ? "Done" : "Pending"}</span>
      `;
      container.appendChild(row);
    });
  }

  window.WellnessHabits = {
    initAddHabitPage,
    renderHabitListPage,
    renderTrackerPage,
    renderReminderPage,
    renderTodayHabitSummary
  };
})();
