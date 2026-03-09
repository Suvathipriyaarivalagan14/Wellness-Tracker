/* storage.js
   Central localStorage state and reusable CRUD helpers for WellnessTrack.
*/
(function () {
  const STORAGE_KEY = "wellnessTrackData";

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function defaultState() {
    return {
      habits: [],
      goals: [],
      profile: {
        username: "",
        email: "",
        joined: todayKey()
      },
      settings: {
        theme: "light",
        notifications: true,
        remindersEnabled: true
      },
      session: {
        loggedIn: false,
        username: ""
      }
    };
  }

  function readState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = defaultState();
        writeState(initial);
        return initial;
      }
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch (error) {
      const fallback = defaultState();
      writeState(fallback);
      return fallback;
    }
  }

  function writeState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function updateState(updater) {
    const state = readState();
    updater(state);
    writeState(state);
    return state;
  }

  function createId(prefix) {
    return prefix + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
  }

  function addHabit(habitInput) {
    const habit = {
      id: createId("habit"),
      name: habitInput.name.trim(),
      category: habitInput.category,
      frequency: habitInput.frequency,
      reminder: true,
      createdAt: todayKey(),
      history: {}
    };
    updateState((state) => {
      state.habits.push(habit);
    });
    return habit;
  }

  function updateHabit(id, updates) {
    return updateState((state) => {
      state.habits = state.habits.map((habit) =>
        habit.id === id ? { ...habit, ...updates } : habit
      );
    });
  }

  function deleteHabit(id) {
    return updateState((state) => {
      state.habits = state.habits.filter((habit) => habit.id !== id);
    });
  }

  function setHabitCompletion(id, date, completed) {
    return updateState((state) => {
      const target = state.habits.find((habit) => habit.id === id);
      if (!target) return;
      target.history[date] = completed ? 1 : 0;
    });
  }

  function setHabitReminder(id, enabled) {
    return updateState((state) => {
      const target = state.habits.find((habit) => habit.id === id);
      if (!target) return;
      target.reminder = enabled;
    });
  }

  function addGoal(goalInput) {
    const goal = {
      id: createId("goal"),
      title: goalInput.title.trim(),
      target: Number(goalInput.target),
      createdAt: todayKey()
    };
    updateState((state) => {
      state.goals.push(goal);
    });
    return goal;
  }

  function deleteGoal(id) {
    return updateState((state) => {
      state.goals = state.goals.filter((goal) => goal.id !== id);
    });
  }

  function setProfile(profile) {
    return updateState((state) => {
      state.profile = {
        ...state.profile,
        ...profile
      };
    });
  }

  function setSettings(settings) {
    return updateState((state) => {
      state.settings = {
        ...state.settings,
        ...settings
      };
    });
  }

  function setSession(session) {
    return updateState((state) => {
      state.session = {
        ...state.session,
        ...session
      };
    });
  }

  window.WellnessStorage = {
    STORAGE_KEY,
    todayKey,
    readState,
    writeState,
    updateState,
    addHabit,
    updateHabit,
    deleteHabit,
    setHabitCompletion,
    setHabitReminder,
    addGoal,
    deleteGoal,
    setProfile,
    setSettings,
    setSession
  };
})();
