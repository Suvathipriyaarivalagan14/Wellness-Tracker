/* app.js
   App-level initialization for each page (auth, dashboard, goals, charts, etc.).
*/
(function () {
  const Storage = window.WellnessStorage;
  const Progress = window.WellnessProgress;
  const Habits = window.WellnessHabits;

  function pageId() {
    return document.body.dataset.page || "";
  }

  function protectPrivatePages() {
    const current = pageId();
    const publicPages = ["landing", "login", "help"];
    if (publicPages.includes(current)) return;

    const state = Storage.readState();
    if (!state.session.loggedIn) {
      window.location.href = "login.html";
    }
  }

  function initLoginPage() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const username = form.username.value.trim();
      const password = form.password.value.trim();
      const message = document.getElementById("loginMessage");

      if (!username || !password) {
        if (message) message.textContent = "Both fields are required.";
        return;
      }

      Storage.setSession({ loggedIn: true, username });
      const state = Storage.readState();
      if (!state.profile.username) {
        Storage.setProfile({
          username,
          joined: Storage.todayKey()
        });
      }

      if (message) message.textContent = "Login successful. Redirecting...";
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 350);
    });
  }

  function renderDashboard() {
    const statsContainer = document.getElementById("dashboardStats");
    if (!statsContainer) return;

    const state = Storage.readState();
    const today = Storage.todayKey();
    const progress = Progress.calculateDailyProgress(state.habits, today);
    const completedToday = state.habits.reduce(
      (sum, habit) => sum + (habit.history[today] ? 1 : 0),
      0
    );
    const streak = Progress.currentStreak(state.habits);

    const stats = [
      { label: "Total Habits", value: state.habits.length },
      { label: "Completed Today", value: completedToday },
      { label: "Today's Progress", value: progress + "%" },
      { label: "Current Streak", value: streak + " days" }
    ];

    statsContainer.innerHTML = "";
    stats.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `
        <h3>${item.label}</h3>
        <p class="stat-value">${item.value}</p>
      `;
      statsContainer.appendChild(card);
    });

    Habits.renderTodayHabitSummary("todayHabits");
  }

  function initChartsPage() {
    const weekly = document.getElementById("weeklyChart");
    const monthly = document.getElementById("monthlyChart");
    if (!weekly || !monthly) return;

    const state = Storage.readState();
    const weeklyData = Progress.weeklySeries(state.habits);
    const monthlyData = Progress.monthlySeries(state.habits);

    Progress.renderBarChart(weekly, weeklyData, false);
    Progress.renderBarChart(monthly, monthlyData, true);
  }

  function initGoalsPage() {
    const form = document.getElementById("goalForm");
    const list = document.getElementById("goalList");
    if (!form || !list) return;

    function renderGoals() {
      const state = Storage.readState();
      const done = Progress.totalCompletions(state.habits);
      if (!state.goals.length) {
        list.innerHTML = "<p class='subtle'>No goals set yet.</p>";
        return;
      }

      list.innerHTML = "";
      state.goals.forEach((goal) => {
        const percent = Math.min(100, Math.round((done / goal.target) * 100));
        const row = document.createElement("article");
        row.className = "item-row";
        row.innerHTML = `
          <div>
            <strong>${goal.title}</strong>
            <p class="item-meta">Target: ${goal.target} completions</p>
            <div class="progress-track"><div class="progress-fill" style="width:${percent}%"></div></div>
            <p class="item-meta">${percent}% complete</p>
          </div>
          <button class="btn btn-danger" data-id="${goal.id}">Delete</button>
        `;
        list.appendChild(row);
      });

      list.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-id]");
        if (!button) return;
        Storage.deleteGoal(button.dataset.id);
        renderGoals();
      }, { once: true });
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const title = form.goalTitle.value.trim();
      const target = Number(form.goalTarget.value);
      const message = document.getElementById("goalMessage");

      if (!title || !target || target < 1) {
        if (message) message.textContent = "Enter valid goal details.";
        return;
      }

      Storage.addGoal({ title, target });
      form.reset();
      if (message) message.textContent = "Goal created.";
      renderGoals();
    });

    renderGoals();
  }

  function initInsightsPage() {
    const container = document.getElementById("insightsContainer");
    const suggestion = document.getElementById("insightSuggestion");
    if (!container || !suggestion) return;

    const state = Storage.readState();
    const completionRate = Progress.completionRate(state.habits);
    const streak = Progress.currentStreak(state.habits);
    const remindersOn = state.habits.filter((habit) => habit.reminder).length;

    const insights = [
      { label: "Completion Rate", value: completionRate + "%" },
      { label: "Habit Streak", value: streak + " days" },
      { label: "Reminders Enabled", value: remindersOn },
      { label: "Active Habits", value: state.habits.length }
    ];

    container.innerHTML = "";
    insights.forEach((item) => {
      const card = document.createElement("article");
      card.className = "card";
      card.innerHTML = `<h3>${item.label}</h3><p class="stat-value">${item.value}</p>`;
      container.appendChild(card);
    });

    if (completionRate < 40) {
      suggestion.textContent = "Keep habit targets small this week and focus on one key habit each morning.";
    } else if (completionRate < 75) {
      suggestion.textContent = "You are building momentum. Add fixed reminder times to improve consistency.";
    } else {
      suggestion.textContent = "Excellent consistency. Consider increasing goal targets gradually.";
    }
  }

  function initProfilePage() {
    const form = document.getElementById("profileForm");
    if (!form) return;

    const state = Storage.readState();
    form.profileUsername.value = state.profile.username || state.session.username || "";
    form.profileEmail.value = state.profile.email || "";
    form.profileJoined.value = state.profile.joined || Storage.todayKey();

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      Storage.setProfile({
        username: form.profileUsername.value.trim(),
        email: form.profileEmail.value.trim(),
        joined: form.profileJoined.value
      });
      const message = document.getElementById("profileMessage");
      if (message) message.textContent = "Profile updated.";
    });
  }

  function applyThemeFromState() {
    const state = Storage.readState();
    document.body.classList.toggle("dark-theme", state.settings.theme === "dark");
  }

  function initSettingsPage() {
    const themeToggle = document.getElementById("themeToggle");
    const notificationsToggle = document.getElementById("notificationsToggle");
    if (!themeToggle || !notificationsToggle) return;

    const state = Storage.readState();
    themeToggle.checked = state.settings.theme === "dark";
    notificationsToggle.checked = !!state.settings.notifications;

    themeToggle.addEventListener("change", () => {
      Storage.setSettings({ theme: themeToggle.checked ? "dark" : "light" });
      applyThemeFromState();
    });

    notificationsToggle.addEventListener("change", () => {
      Storage.setSettings({ notifications: notificationsToggle.checked });
    });
  }

  function initPageById() {
    const current = pageId();
    if (current === "login") initLoginPage();
    if (current === "dashboard") renderDashboard();
    if (current === "add-habit") Habits.initAddHabitPage();
    if (current === "habit-list") Habits.renderHabitListPage();
    if (current === "tracker") Habits.renderTrackerPage();
    if (current === "charts") initChartsPage();
    if (current === "goals") initGoalsPage();
    if (current === "reminders") Habits.renderReminderPage();
    if (current === "insights") initInsightsPage();
    if (current === "profile") initProfilePage();
    if (current === "settings") initSettingsPage();
  }

  document.addEventListener("DOMContentLoaded", () => {
    Storage.readState();
    applyThemeFromState();
    protectPrivatePages();
    initPageById();
  });
})();
