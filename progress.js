/* progress.js
   Progress math and chart rendering helpers.
*/
(function () {
  function dateOffsetKey(offsetDays) {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    return date.toISOString().slice(0, 10);
  }

  function completedCountOnDate(habits, dateKey) {
    return habits.reduce((count, habit) => count + (habit.history[dateKey] ? 1 : 0), 0);
  }

  function calculateDailyProgress(habits, dateKey) {
    if (!habits.length) return 0;
    const completed = completedCountOnDate(habits, dateKey);
    return Math.round((completed / habits.length) * 100);
  }

  function totalCompletions(habits) {
    return habits.reduce((sum, habit) => {
      return sum + Object.values(habit.history).reduce((a, b) => a + (b ? 1 : 0), 0);
    }, 0);
  }

  function completionRate(habits) {
    const dates = new Set();
    habits.forEach((habit) => {
      Object.keys(habit.history).forEach((key) => dates.add(key));
    });
    if (!habits.length || !dates.size) return 0;

    const totalPossible = habits.length * dates.size;
    const done = totalCompletions(habits);
    return Math.round((done / totalPossible) * 100);
  }

  function currentStreak(habits) {
    if (!habits.length) return 0;
    let streak = 0;
    let offset = 0;
    while (offset > -365) {
      const day = dateOffsetKey(offset);
      const daily = completedCountOnDate(habits, day);
      if (daily > 0) {
        streak += 1;
        offset -= 1;
      } else {
        break;
      }
    }
    return streak;
  }

  function weeklySeries(habits) {
    const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return Array.from({ length: 7 }, (_, i) => {
      const offset = i - 6;
      const key = dateOffsetKey(offset);
      const date = new Date(key);
      return {
        label: labels[date.getDay()],
        value: calculateDailyProgress(habits, key)
      };
    });
  }

  function monthlySeries(habits) {
    const blocks = [
      { label: "W1", start: -27, end: -21 },
      { label: "W2", start: -20, end: -14 },
      { label: "W3", start: -13, end: -7 },
      { label: "W4", start: -6, end: 0 }
    ];

    return blocks.map((block) => {
      const values = [];
      for (let i = block.start; i <= block.end; i += 1) {
        values.push(calculateDailyProgress(habits, dateOffsetKey(i)));
      }
      const average = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      return { label: block.label, value: average };
    });
  }

  function renderBarChart(container, series, isMonthly) {
    if (!container) return;
    container.innerHTML = "";
    container.classList.toggle("monthly", !!isMonthly);

    if (!series.length) {
      container.innerHTML = "<p class='subtle'>No data to display yet.</p>";
      return;
    }

    series.forEach((point) => {
      const wrapper = document.createElement("div");
      wrapper.className = "bar-wrap";

      const bar = document.createElement("div");
      bar.className = "bar";
      bar.style.height = Math.max(10, point.value * 1.7) + "px";
      bar.title = point.value + "%";

      const value = document.createElement("small");
      value.className = "bar-label";
      value.textContent = point.value + "%";

      const label = document.createElement("small");
      label.className = "bar-label";
      label.textContent = point.label;

      wrapper.append(bar, value, label);
      container.appendChild(wrapper);
    });
  }

  window.WellnessProgress = {
    dateOffsetKey,
    calculateDailyProgress,
    totalCompletions,
    completionRate,
    currentStreak,
    weeklySeries,
    monthlySeries,
    renderBarChart
  };
})();
