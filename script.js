document.addEventListener('DOMContentLoaded', () => {
    // State
    let tasks = [];
    let sessionStarted = false;

    // DOM Elements
    const activeTaskName = document.getElementById('activeTaskName');
    const taskTimer = document.getElementById('taskTimer');
    const completeBtn = document.getElementById('completeBtn');
    const taskList = document.getElementById('taskQueue');
    const taskInput = document.getElementById('taskInput');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const clearAllBtn = document.getElementById('clearAllBtn');

    // Session Elements
    const startSessionContainer = document.getElementById('startSessionContainer');
    const activeTaskContainer = document.getElementById('activeTaskContainer');
    const startSessionBtn = document.getElementById('startSessionBtn');
    const countdownOverlay = document.getElementById('countdownOverlay');
    const countdownNumber = document.querySelector('.countdown-number');

    // Insights Elements
    const avgPaceEl = document.getElementById('avgPace');
    const totalFocusEl = document.getElementById('totalFocus');
    const durationChartEl = document.getElementById('durationChart');

    // Clock & Date
    const clockEl = document.getElementById('clock');
    const dateEl = document.getElementById('date');
    const weatherTempEl = document.getElementById('weatherTemp');
    const weatherIconEl = document.getElementById('weatherIcon');

    // Dark Mode Elements
    const darkModeToggle = document.getElementById('darkModeToggle');
    const themeIcon = document.querySelector('.theme-icon');

    // --- Dark Mode ---
    function initDarkMode() {
        const savedTheme = localStorage.getItem('darkMode');
        if (savedTheme === 'true') {
            document.body.classList.add('dark-mode');
            themeIcon.textContent = '☀️';
        } else {
            document.body.classList.remove('dark-mode');
            themeIcon.textContent = '🌙';
        }
    }

    function toggleDarkMode() {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('darkMode', isDark);
        themeIcon.textContent = isDark ? '☀️' : '🌙';
    }

    darkModeToggle.addEventListener('click', toggleDarkMode);
    initDarkMode();

    // --- Clock & Date ---
    function updateClock() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        clockEl.textContent = timeString;

        const dateString = now.toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
        });
        dateEl.textContent = dateString;
    }
    setInterval(updateClock, 1000);
    updateClock();

    // --- Weather ---
    let weatherState = {
        lat: 40.71,
        lon: -74.01
    };

    const savedWeather = localStorage.getItem('weatherState');
    if (savedWeather) {
        try {
            weatherState = JSON.parse(savedWeather);
        } catch (e) {
            console.error('Error parsing saved weather state', e);
        }
    }

    // Get user's location for weather
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                weatherState.lat = position.coords.latitude;
                weatherState.lon = position.coords.longitude;
                localStorage.setItem('weatherState', JSON.stringify(weatherState));
                fetchWeather();
            },
            (error) => {
                console.warn("Geolocation error:", error.message);
                // Use default location
                fetchWeather();
            },
            { timeout: 10000, maximumAge: 0 }
        );
    } else {
        fetchWeather();
    }

    async function fetchWeather() {
        try {
            const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${weatherState.lat}&longitude=${weatherState.lon}&current_weather=true`);
            const data = await response.json();

            if (data.current_weather) {
                const temp = Math.round(data.current_weather.temperature);
                const code = data.current_weather.weathercode;

                weatherTempEl.textContent = `${temp}°`;
                weatherIconEl.textContent = getWeatherIcon(code);
            }
        } catch (error) {
            console.error('Error fetching weather:', error);
            weatherTempEl.textContent = '--°';
        }
    }

    function getWeatherIcon(code) {
        if (code === 0) return '☀️';
        if (code >= 1 && code <= 3) return '⛅';
        if (code >= 45 && code <= 48) return '🌫️';
        if (code >= 51 && code <= 67) return '🌧️';
        if (code >= 71 && code <= 77) return '❄️';
        if (code >= 80 && code <= 82) return '🌧️';
        if (code >= 95) return '⛈️';
        return '🌡️';
    }

    setInterval(fetchWeather, 30 * 60 * 1000);

    // --- Task Management ---
    function loadState() {
        const savedTasks = localStorage.getItem('tasks');
        const savedSession = localStorage.getItem('sessionStarted');

        if (savedTasks) {
            tasks = JSON.parse(savedTasks);
        }

        if (savedSession) {
            sessionStarted = JSON.parse(savedSession);
        }

        render();
    }

    function saveState() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
        localStorage.setItem('sessionStarted', JSON.stringify(sessionStarted));
    }

    function startSession() {
        if (tasks.length === 0) {
            alert("Add some tasks first! 📝");
            return;
        }

        countdownOverlay.classList.remove('hidden');

        let count = 3;
        countdownNumber.textContent = count;

        const interval = setInterval(() => {
            count--;
            if (count > 0) {
                countdownNumber.textContent = count;
            } else if (count === 0) {
                countdownNumber.textContent = "GO! 🚀";
            } else {
                clearInterval(interval);
                countdownOverlay.classList.add('hidden');

                sessionStarted = true;

                const activeTask = tasks.find(t => !t.completed);
                if (activeTask && !activeTask.startTime) {
                    activeTask.startTime = Date.now();
                }

                saveState();
                render();
            }
        }, 1000);
    }

    function render() {
        // 1. Render Task Queue
        taskList.innerHTML = '';
        const queueTasks = tasks.filter(t => !t.completed);

        const tasksToShowInQueue = sessionStarted ? queueTasks.slice(1) : queueTasks;

        tasksToShowInQueue.forEach((task, index) => {
            const li = document.createElement('li');
            li.className = 'task-item';
            const originalIndex = tasks.indexOf(task);

            li.innerHTML = `
                <span>${task.name}</span>
                <button class="text-btn" onclick="deleteTask(${originalIndex})">✕</button>
            `;
            taskList.appendChild(li);
        });

        // 2. Render Focus Area
        const activeTask = queueTasks[0];

        if (!sessionStarted) {
            startSessionContainer.classList.remove('hidden');
            activeTaskContainer.classList.add('hidden');

            const header = startSessionContainer.querySelector('h2');
            header.textContent = tasks.length > 0 ? "Ready to Focus?" : "Add Tasks to Start";
            startSessionBtn.disabled = tasks.length === 0;

        } else {
            startSessionContainer.classList.add('hidden');
            activeTaskContainer.classList.remove('hidden');

            if (activeTask) {
                activeTaskName.textContent = activeTask.name;
                completeBtn.disabled = false;

                if (!activeTask.startTime) {
                    activeTask.startTime = Date.now();
                    saveState();
                }
            } else {
                activeTaskName.textContent = "All Tasks Completed! 🎉";
                taskTimer.textContent = "00:00";
                completeBtn.disabled = true;
            }
        }

        // 3. Update Progress Bar
        const total = tasks.length;
        const completed = tasks.filter(t => t.completed).length;
        const percentage = total === 0 ? 0 : (completed / total) * 100;

        document.getElementById('progressFill').style.width = `${percentage}%`;
        document.getElementById('progressText').textContent = `${Math.round(percentage)}%`;

        // 4. Render Insights
        renderInsights();
    }

    function renderInsights() {
        const completedTasks = tasks.filter(t => t.completed && t.duration > 0);

        let totalSeconds = completedTasks.reduce((acc, t) => acc + t.duration, 0);
        let avgSeconds = completedTasks.length > 0 ? Math.round(totalSeconds / completedTasks.length) : 0;

        totalFocusEl.textContent = formatDuration(totalSeconds);
        avgPaceEl.textContent = formatDuration(avgSeconds);

        durationChartEl.innerHTML = '';

        if (completedTasks.length === 0) {
            durationChartEl.innerHTML = '<div class="empty-chart-msg">Complete tasks to see insights</div>';
            return;
        }

        const maxDuration = Math.max(...completedTasks.map(t => t.duration));
        const recentTasks = completedTasks.slice(-5);

        recentTasks.forEach(task => {
            const row = document.createElement('div');
            row.className = 'bar-row';

            const percentage = (task.duration / maxDuration) * 100;

            row.innerHTML = `
                <div class="bar-label" title="${task.name}">${task.name}</div>
                <div class="bar-track">
                    <div class="bar-fill" style="width: ${percentage}%"></div>
                    <div class="bar-value">${formatDuration(task.duration)}</div>
                </div>
            `;
            durationChartEl.appendChild(row);
        });
    }

    function formatDuration(seconds) {
        if (seconds < 60) return `${seconds}s`;
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        if (s === 0) return `${m}m`;
        return `${m}m ${s}s`;
    }

    function addTask() {
        const text = taskInput.value.trim();
        if (text) {
            tasks.push({
                name: text,
                completed: false,
                startTime: null,
                duration: 0
            });
            taskInput.value = '';
            saveState();
            render();
        }
    }

    window.deleteTask = (index) => {
        tasks.splice(index, 1);
        saveState();
        render();
    };

    function createConfetti(x, y) {
        const colors = ['#38bdf8', '#818cf8', '#c084fc', '#34d399', '#fbbf24', '#f472b6'];
        const particleCount = 50;

        for (let i = 0; i < particleCount; i++) {
            const el = document.createElement('div');
            el.className = 'confetti';

            el.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];

            el.style.left = `${x}px`;
            el.style.top = `${y}px`;

            const angle = Math.random() * Math.PI * 2;
            const velocity = 50 + Math.random() * 150;
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;
            const r = Math.random() * 360;

            el.style.setProperty('--tx', `${tx}px`);
            el.style.setProperty('--ty', `${ty}px`);
            el.style.setProperty('--r', `${r}deg`);

            document.body.appendChild(el);

            setTimeout(() => el.remove(), 1000);
        }
    }

    function clearAll(e) {
        createConfetti(e.clientX, e.clientY);

        const taskItems = document.querySelectorAll('.task-item');
        taskItems.forEach(item => item.classList.add('clearing'));

        setTimeout(() => {
            tasks = [];
            sessionStarted = false;
            saveState();
            render();
        }, 400);
    }

    // Complete Task
    completeBtn.addEventListener('click', () => {
        const activeTask = tasks.find(t => !t.completed);
        if (activeTask) {
            activeTask.completed = true;
            activeTask.endTime = Date.now();
            activeTask.duration = Math.round((activeTask.endTime - activeTask.startTime) / 1000);

            const rect = completeBtn.getBoundingClientRect();
            createConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);

            saveState();
            render();
        }
    });

    // Timer Loop
    setInterval(() => {
        if (!sessionStarted) return;

        const activeTask = tasks.find(t => !t.completed);
        if (activeTask && activeTask.startTime) {
            const elapsed = Date.now() - activeTask.startTime;
            const seconds = Math.floor((elapsed / 1000) % 60);
            const minutes = Math.floor((elapsed / 1000 / 60));
            taskTimer.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            taskTimer.style.display = 'block';
        }
    }, 1000);

    // Event Listeners
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });

    clearAllBtn.addEventListener('click', (e) => clearAll(e));
    startSessionBtn.addEventListener('click', startSession);

    // Initialize
    loadState();
});
