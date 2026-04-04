// ==========================================
// DSA GRIND TRACKER - Main Script
// Premium Glass Design with Timer & Deadlines
// ==========================================

const CONFIG = {
    GITHUB_USERNAME: 'srineshr1',
    LEETCODE_USERNAME: 'srineshrudraksha',
    PROGRESS_FILE: 'progress.json',
    REFRESH_INTERVAL: 30 * 60 * 1000, // 30 minutes
    TIMER_DURATION: 25 * 60, // 25 minutes in seconds
    QUOTE_INTERVAL: 30 * 1000 // Change quote every 30 seconds
};

// Motivational Quotes
const QUOTES = [
    "The only way to learn DSA is to practice every day.",
    "Consistency beats intensity. Keep grinding.",
    "Every problem you solve makes you stronger.",
    "Don't count the days, make the days count.",
    "The best time to start was yesterday. The next best is now.",
    "Embrace the struggle. That's where growth happens.",
    "Small daily improvements lead to stunning results.",
    "You don't have to be great to start, but you have to start to be great.",
    "Success is the sum of small efforts repeated daily.",
    "The harder you work, the luckier you get.",
    "Code today, succeed tomorrow.",
    "Think twice, code once.",
    "First, solve the problem. Then, write the code.",
    "It's not about being the best. It's about being better than yesterday."
];

// ==========================================
// STATE MANAGEMENT
// ==========================================

let state = {
    tasks: [],
    references: [],
    currentWeek: 1,
    currentTopic: 'Arrays',
    weeklyGoals: { problemsTarget: 20, problemsSolved: 0 },
    githubData: null,
    leetcodeData: null
};

// Timer state
let timerState = {
    timeRemaining: CONFIG.TIMER_DURATION,
    isRunning: false,
    intervalId: null
};

// Quote state
let currentQuoteIndex = 0;

// ==========================================
// DATE/TIME UTILITIES
// ==========================================

function formatDate(date) {
    return date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
    });
}

function formatTime(date) {
    return date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
    });
}

function getToday() {
    return new Date().toISOString().split('T')[0];
}

function isPast(dateStr) {
    return dateStr < getToday();
}

function getRelativeDate(dateStr) {
    const today = getToday();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    if (dateStr === today) return 'Today';
    if (dateStr === tomorrowStr) return 'Tomorrow';
    if (dateStr < today) return 'Overdue';
    
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function updateDateTime() {
    const now = new Date();
    const dateEl = document.getElementById('current-date');
    const timeEl = document.getElementById('current-time');
    
    if (dateEl) dateEl.textContent = formatDate(now);
    if (timeEl) timeEl.textContent = formatTime(now);
}

// ==========================================
// DRAG-TO-SCROLL FUNCTIONALITY
// ==========================================

function initDragScroll() {
    const taskLists = document.querySelectorAll('.task-list');
    
    taskLists.forEach(list => {
        let isDown = false;
        let startY;
        let scrollTop;
        
        // Enable overflow for scrolling
        list.style.overflowY = 'auto';
        
        list.addEventListener('mousedown', (e) => {
            // Ignore if clicking on a task card
            if (e.target.closest('.task-card')) return;
            
            isDown = true;
            list.classList.add('dragging');
            startY = e.pageY - list.offsetTop;
            scrollTop = list.scrollTop;
        });
        
        list.addEventListener('mouseleave', () => {
            isDown = false;
            list.classList.remove('dragging');
        });
        
        list.addEventListener('mouseup', () => {
            isDown = false;
            list.classList.remove('dragging');
        });
        
        list.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const y = e.pageY - list.offsetTop;
            const walk = (y - startY) * 1.5; // Scroll speed multiplier
            list.scrollTop = scrollTop - walk;
        });
        
        // Also enable wheel scrolling
        list.addEventListener('wheel', (e) => {
            e.preventDefault();
            list.scrollTop += e.deltaY;
        }, { passive: false });
    });
}

// ==========================================
// TASK MANAGEMENT
// ==========================================

async function loadProgress() {
    const hasLocalData = loadFromLocalStorage();
    
    if (hasLocalData) {
        console.log('Loaded progress from localStorage');
        carryForwardTasks();
        updateTopicDisplay();
        renderTasks();
        updateWeeklyProgress();
        renderDeadlines();
        return;
    }
    
    try {
        const response = await fetch(CONFIG.PROGRESS_FILE);
        const data = await response.json();
        
        state.tasks = data.tasks || [];
        state.references = data.references || [];
        state.currentWeek = data.currentWeek || 1;
        state.currentTopic = data.currentTopic || 'Arrays';
        state.weeklyGoals = data.weeklyGoals || { problemsTarget: 20, problemsSolved: 0 };
        
        saveToLocalStorage();
        carryForwardTasks();
        updateTopicDisplay();
        renderTasks();
        updateWeeklyProgress();
        renderDeadlines();
        
    } catch (error) {
        console.log('Could not load progress.json, using defaults');
        loadDemoData();
    }
}

function loadDemoData() {
    const today = getToday();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];
    
    state.tasks = [
        { id: 1, title: "Two Sum", status: "todo", dueDate: today, isCarryOver: false },
        { id: 2, title: "Valid Parentheses", status: "todo", dueDate: today, isCarryOver: false },
        { id: 3, title: "Contains Duplicate", status: "completed", dueDate: today, completedDate: today },
        { id: 4, title: "Valid Anagram", status: "todo", dueDate: tomorrowStr, isCarryOver: false },
        { id: 5, title: "Group Anagrams", status: "todo", dueDate: tomorrowStr, isCarryOver: false }
    ];
    
    state.currentWeek = 1;
    state.currentTopic = 'Arrays & Hashing';
    state.weeklyGoals = { problemsTarget: 20, problemsSolved: 1 };
    
    carryForwardTasks();
    updateTopicDisplay();
    renderTasks();
    updateWeeklyProgress();
    renderDeadlines();
}

function carryForwardTasks() {
    const today = getToday();
    let modified = false;
    
    state.tasks.forEach(task => {
        if (task.status !== 'completed' && isPast(task.dueDate)) {
            task.dueDate = today;
            task.isCarryOver = true;
            modified = true;
        }
    });
    
    if (modified) {
        console.log('Tasks carried forward to today');
        saveToLocalStorage();
    }
}

function sortTasks(tasks) {
    return tasks.sort((a, b) => {
        // Carry-over tasks first
        if (a.isCarryOver && !b.isCarryOver) return -1;
        if (!a.isCarryOver && b.isCarryOver) return 1;
        return 0;
    });
}

function renderTasks() {
    const todoList = document.getElementById('todo-list');
    const doneList = document.getElementById('done-list');
    
    if (!todoList || !doneList) return;
    
    // Clear lists
    todoList.innerHTML = '';
    doneList.innerHTML = '';
    
    // Get today's date for filtering
    const today = getToday();
    
    // Filter tasks: TODAY column shows today's incomplete tasks
    const todoTasks = sortTasks(
        state.tasks.filter(t => t.status === 'todo' && (t.dueDate === today || t.isCarryOver))
    );
    
    // COMPLETED column shows all completed tasks (most recent first)
    const completedTasks = state.tasks
        .filter(t => t.status === 'completed')
        .sort((a, b) => (b.completedDate || '').localeCompare(a.completedDate || ''))
        .slice(0, 15); // Last 15 completed
    
    // Render each list
    todoTasks.forEach(task => todoList.appendChild(createTaskCard(task, false)));
    completedTasks.forEach(task => doneList.appendChild(createTaskCard(task, true)));
    
    // Update counts
    const todoCount = document.getElementById('todo-count');
    const doneCount = document.getElementById('done-count');
    
    if (todoCount) todoCount.textContent = todoTasks.length;
    if (doneCount) doneCount.textContent = completedTasks.length;
}

function createTaskCard(task, isCompleted) {
    const card = document.createElement('div');
    card.className = `task-card ${task.isCarryOver ? 'carryover' : ''} ${isCompleted ? 'completed' : ''}`;
    card.dataset.id = task.id;
    
    // Simple checkbox + title only
    card.innerHTML = `
        <div class="task-checkbox ${isCompleted ? 'checked' : ''}"></div>
        <div class="task-title">${task.title}</div>
    `;
    
    // 2-state toggle: todo <-> completed
    card.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTaskStatus(task.id);
    });
    
    return card;
}

function toggleTaskStatus(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    
    // 2-state toggle: todo <-> completed
    if (task.status === 'todo') {
        task.status = 'completed';
        task.completedDate = getToday();
        task.isCarryOver = false;
        state.weeklyGoals.problemsSolved++;
    } else {
        task.status = 'todo';
        task.completedDate = null;
        if (state.weeklyGoals.problemsSolved > 0) {
            state.weeklyGoals.problemsSolved--;
        }
    }
    
    // Re-render
    renderTasks();
    updateWeeklyProgress();
    renderDeadlines();
    saveToLocalStorage();
}

// ==========================================
// DEADLINES SECTION
// ==========================================

function renderDeadlines() {
    const deadlineList = document.getElementById('deadline-list');
    if (!deadlineList) return;
    
    deadlineList.innerHTML = '';
    
    const today = getToday();
    
    // Get upcoming incomplete tasks (next 5)
    const upcomingTasks = state.tasks
        .filter(t => t.status === 'todo')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4);
    
    if (upcomingTasks.length === 0) {
        deadlineList.innerHTML = '<div class="deadline-item"><span class="deadline-title" style="color: var(--text-muted);">No upcoming tasks</span></div>';
        return;
    }
    
    upcomingTasks.forEach(task => {
        const isOverdue = task.dueDate < today || task.isCarryOver;
        const item = document.createElement('div');
        item.className = `deadline-item ${isOverdue ? 'overdue' : ''}`;
        item.innerHTML = `
            <div class="deadline-dot"></div>
            <span class="deadline-title">${task.title}</span>
            <span class="deadline-date">${getRelativeDate(task.dueDate)}</span>
        `;
        deadlineList.appendChild(item);
    });
}

// ==========================================
// TIMER FUNCTIONALITY
// ==========================================

function initTimer() {
    const startBtn = document.getElementById('timer-start');
    const resetBtn = document.getElementById('timer-reset');
    
    if (startBtn) {
        startBtn.addEventListener('click', toggleTimer);
    }
    
    if (resetBtn) {
        resetBtn.addEventListener('click', resetTimer);
    }
    
    updateTimerDisplay();
}

function toggleTimer() {
    if (timerState.isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function startTimer() {
    timerState.isRunning = true;
    
    const startBtn = document.getElementById('timer-start');
    const timerDisplay = document.getElementById('timer-display');
    
    if (startBtn) {
        startBtn.textContent = 'PAUSE';
        startBtn.classList.remove('primary');
        startBtn.classList.add('danger');
    }
    
    if (timerDisplay) {
        timerDisplay.classList.add('running');
    }
    
    timerState.intervalId = setInterval(() => {
        timerState.timeRemaining--;
        
        if (timerState.timeRemaining <= 0) {
            timerComplete();
        } else {
            updateTimerDisplay();
        }
    }, 1000);
}

function pauseTimer() {
    timerState.isRunning = false;
    
    const startBtn = document.getElementById('timer-start');
    const timerDisplay = document.getElementById('timer-display');
    
    if (startBtn) {
        startBtn.textContent = 'RESUME';
        startBtn.classList.add('primary');
        startBtn.classList.remove('danger');
    }
    
    if (timerDisplay) {
        timerDisplay.classList.remove('running');
    }
    
    if (timerState.intervalId) {
        clearInterval(timerState.intervalId);
        timerState.intervalId = null;
    }
}

function resetTimer() {
    pauseTimer();
    timerState.timeRemaining = CONFIG.TIMER_DURATION;
    
    const startBtn = document.getElementById('timer-start');
    if (startBtn) {
        startBtn.textContent = 'START';
        startBtn.classList.add('primary');
        startBtn.classList.remove('danger');
    }
    
    updateTimerDisplay();
}

function timerComplete() {
    pauseTimer();
    timerState.timeRemaining = CONFIG.TIMER_DURATION;
    
    const startBtn = document.getElementById('timer-start');
    if (startBtn) {
        startBtn.textContent = 'START';
        startBtn.classList.add('primary');
        startBtn.classList.remove('danger');
    }
    
    updateTimerDisplay();
    
    // Play notification sound or show alert
    console.log('Timer complete! Take a break.');
    
    // Try to show notification
    if (Notification.permission === 'granted') {
        new Notification('Focus Timer Complete!', {
            body: 'Great work! Time for a short break.',
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">⏱️</text></svg>'
        });
    }
}

function updateTimerDisplay() {
    const display = document.getElementById('timer-display');
    if (!display) return;
    
    const minutes = Math.floor(timerState.timeRemaining / 60);
    const seconds = timerState.timeRemaining % 60;
    
    display.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// ==========================================
// QUOTES ROTATION
// ==========================================

function initQuotes() {
    updateQuote();
    setInterval(updateQuote, CONFIG.QUOTE_INTERVAL);
}

function updateQuote() {
    const quoteEl = document.getElementById('quote-text');
    if (!quoteEl) return;
    
    currentQuoteIndex = (currentQuoteIndex + 1) % QUOTES.length;
    quoteEl.textContent = `"${QUOTES[currentQuoteIndex]}"`;
}

// ==========================================
// WEEKLY PROGRESS BAR
// ==========================================

function updateWeeklyProgress() {
    const solved = state.weeklyGoals.problemsSolved;
    const target = state.weeklyGoals.problemsTarget;
    const percentage = Math.min((solved / target) * 100, 100);
    
    // Header progress
    const solvedEl = document.getElementById('weekly-solved');
    const targetEl = document.getElementById('weekly-target');
    const ringFill = document.getElementById('progress-ring-fill');
    
    if (solvedEl) solvedEl.textContent = solved;
    if (targetEl) targetEl.textContent = target;
    if (ringFill) ringFill.setAttribute('stroke-dasharray', `${percentage}, 100`);
    
    // Bottom bar progress
    const progressFill = document.getElementById('week-progress-fill');
    const progressText = document.getElementById('week-progress-text');
    
    if (progressFill) {
        progressFill.style.width = `${percentage}%`;
    }
    
    if (progressText) {
        progressText.textContent = `${solved}/${target} (${Math.round(percentage)}%)`;
    }
}

// ==========================================
// STORAGE
// ==========================================

function saveToLocalStorage() {
    localStorage.setItem('dsa-progress', JSON.stringify({
        tasks: state.tasks,
        references: state.references,
        currentWeek: state.currentWeek,
        currentTopic: state.currentTopic,
        weeklyGoals: state.weeklyGoals,
        savedAt: new Date().toISOString()
    }));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('dsa-progress');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            state.tasks = data.tasks || state.tasks;
            state.references = data.references || state.references;
            state.currentWeek = data.currentWeek || state.currentWeek;
            state.currentTopic = data.currentTopic || state.currentTopic;
            state.weeklyGoals = data.weeklyGoals || state.weeklyGoals;
            return true;
        } catch (e) {
            return false;
        }
    }
    return false;
}

function downloadProgress() {
    const data = {
        currentWeek: state.currentWeek,
        currentTopic: state.currentTopic,
        weeklyGoals: state.weeklyGoals,
        references: state.references,
        tasks: state.tasks
    };
    
    const blob = new Blob([JSON.stringify(data, null, 4)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'progress.json';
    a.click();
    URL.revokeObjectURL(url);
    console.log('Progress downloaded!');
}

function initSaveButton() {
    const saveBtn = document.getElementById('save-progress');
    if (saveBtn) {
        saveBtn.addEventListener('click', downloadProgress);
    }
}

// ==========================================
// UI UPDATES
// ==========================================

function updateTopicDisplay() {
    const topicEl = document.getElementById('current-topic');
    if (topicEl) {
        topicEl.textContent = `Week ${state.currentWeek} — ${state.currentTopic}`;
    }
}

// ==========================================
// GITHUB API
// ==========================================

async function fetchGitHubData() {
    try {
        const response = await fetch(
            `https://github-contributions-api.jogruber.de/v4/${CONFIG.GITHUB_USERNAME}?y=last`
        );
        
        if (!response.ok) throw new Error('GitHub API failed');
        
        const data = await response.json();
        state.githubData = data;
        renderGitHubGrid(data);
        calculateGitHubStats(data);
        
    } catch (error) {
        console.error('GitHub fetch error:', error);
        renderPlaceholderGrid('github-grid');
        setStatValue('github-streak', '?');
        setStatValue('github-today', '?');
        setStatValue('github-total', '?');
    }
}

function renderGitHubGrid(data) {
    const grid = document.getElementById('github-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    // Parse contributions - the API returns an object with contributions array
    const contributions = data.contributions || [];
    
    // Get last 18 weeks to fill the sidebar width
    const weeks = [];
    const today = new Date();
    
    for (let w = 17; w >= 0; w--) {
        const week = [];
        for (let d = 0; d < 7; d++) {
            const date = new Date(today);
            date.setDate(date.getDate() - (w * 7 + (6 - d)));
            const dateStr = date.toISOString().split('T')[0];
            
            // Find contribution for this date
            const contrib = contributions.find(c => c.date === dateStr);
            const count = contrib ? contrib.count : 0;
            const level = contrib ? contrib.level : 0;
            
            week.push({ date: dateStr, count, level });
        }
        weeks.push(week);
    }
    
    // Render
    weeks.forEach(week => {
        const weekDiv = document.createElement('div');
        weekDiv.className = 'contribution-week';
        
        week.forEach(day => {
            const dayDiv = document.createElement('div');
            dayDiv.className = `contribution-day level-${day.level}`;
            dayDiv.title = `${day.date}: ${day.count} contributions`;
            weekDiv.appendChild(dayDiv);
        });
        
        grid.appendChild(weekDiv);
    });
}

function calculateGitHubStats(data) {
    const totalContributions = data.total?.lastYear || 0;
    
    // Find today's contributions
    const today = getToday();
    const contributions = data.contributions || [];
    const todayData = contributions.find(c => c.date === today);
    const todayContributions = todayData ? todayData.count : 0;
    
    // Calculate streak
    let streak = 0;
    const sortedContribs = [...contributions].sort((a, b) => 
        new Date(b.date) - new Date(a.date)
    );
    
    for (const contrib of sortedContribs) {
        if (contrib.count > 0) {
            streak++;
        } else {
            // Allow today to be zero (might not have contributed yet)
            if (contrib.date !== today) break;
        }
    }
    
    setStatValue('github-streak', streak || '-');
    setStatValue('github-today', todayContributions);
    setStatValue('github-total', totalContributions || '-');
}

// ==========================================
// LEETCODE API
// ==========================================

async function fetchLeetCodeData() {
    const baseUrl = 'https://alfa-leetcode-api.onrender.com';
    
    try {
        const [solvedRes, calendarRes] = await Promise.all([
            fetch(`${baseUrl}/${CONFIG.LEETCODE_USERNAME}/solved`),
            fetch(`${baseUrl}/${CONFIG.LEETCODE_USERNAME}/calendar`)
        ]);
        
        if (!solvedRes.ok || !calendarRes.ok) throw new Error('LeetCode API failed');
        
        const solvedData = await solvedRes.json();
        const calendarData = await calendarRes.json();
        
        state.leetcodeData = { solved: solvedData, calendar: calendarData };
        
        renderLeetCodeGrid(calendarData);
        renderLeetCodeStats(solvedData, calendarData);
        
    } catch (error) {
        console.error('LeetCode fetch error:', error);
        renderPlaceholderGrid('leetcode-grid');
        setStatValue('lc-streak', '?');
        setStatValue('lc-easy', '?');
        setStatValue('lc-medium', '?');
        setStatValue('lc-hard', '?');
    }
}

function renderLeetCodeGrid(calendarData) {
    const grid = document.getElementById('leetcode-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    // Parse submission calendar
    let calendar = {};
    const submissionCalendar = calendarData.submissionCalendar;
    
    if (typeof submissionCalendar === 'string') {
        try {
            calendar = JSON.parse(submissionCalendar);
        } catch (e) {
            calendar = {};
        }
    } else if (typeof submissionCalendar === 'object') {
        calendar = submissionCalendar || {};
    }
    
    // Generate last 18 weeks to match GitHub grid
    const weeks = [];
    const today = new Date();
    
    for (let w = 17; w >= 0; w--) {
        const week = [];
        for (let d = 0; d < 7; d++) {
            const date = new Date(today);
            date.setDate(date.getDate() - (w * 7 + (6 - d)));
            
            // Find submission count for this date
            let count = 0;
            Object.keys(calendar).forEach(ts => {
                const tsDate = new Date(parseInt(ts) * 1000);
                if (tsDate.toDateString() === date.toDateString()) {
                    count = calendar[ts];
                }
            });
            
            const level = count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : count < 6 ? 3 : 4;
            
            week.push({
                date: date.toISOString().split('T')[0],
                count,
                level
            });
        }
        weeks.push(week);
    }
    
    // Render
    weeks.forEach(week => {
        const weekDiv = document.createElement('div');
        weekDiv.className = 'contribution-week';
        
        week.forEach(day => {
            const dayDiv = document.createElement('div');
            dayDiv.className = `contribution-day level-${day.level}`;
            dayDiv.title = `${day.date}: ${day.count} submissions`;
            weekDiv.appendChild(dayDiv);
        });
        
        grid.appendChild(weekDiv);
    });
}

function renderLeetCodeStats(solvedData, calendarData) {
    const easy = solvedData.easySolved || solvedData.easy || 0;
    const medium = solvedData.mediumSolved || solvedData.medium || 0;
    const hard = solvedData.hardSolved || solvedData.hard || 0;
    
    // Calculate streak
    let streak = calendarData.streak || 0;
    if (!streak && calendarData.submissionCalendar) {
        streak = calculateLeetCodeStreak(calendarData.submissionCalendar);
    }
    
    setStatValue('lc-streak', streak);
    setStatValue('lc-easy', easy);
    setStatValue('lc-medium', medium);
    setStatValue('lc-hard', hard);
}

function calculateLeetCodeStreak(submissionCalendar) {
    let calendar = {};
    
    if (typeof submissionCalendar === 'string') {
        try {
            calendar = JSON.parse(submissionCalendar);
        } catch (e) {
            return 0;
        }
    } else {
        calendar = submissionCalendar || {};
    }
    
    // Convert to sorted array of dates
    const dates = Object.keys(calendar)
        .map(ts => ({
            date: new Date(parseInt(ts) * 1000),
            count: calendar[ts]
        }))
        .sort((a, b) => b.date - a.date);
    
    // Calculate streak from today backwards
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    for (let i = 0; i < 365; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - i);
        checkDate.setHours(0, 0, 0, 0);
        
        const hasSubmission = dates.some(d => {
            const dDate = new Date(d.date);
            dDate.setHours(0, 0, 0, 0);
            return dDate.getTime() === checkDate.getTime() && d.count > 0;
        });
        
        if (hasSubmission) {
            streak++;
        } else if (i > 0) {
            break;
        }
    }
    
    return streak;
}

// ==========================================
// UTILITIES
// ==========================================

function setStatValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function renderPlaceholderGrid(gridId) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.innerHTML = '';
    
    for (let w = 0; w < 18; w++) {
        const weekDiv = document.createElement('div');
        weekDiv.className = 'contribution-week';
        
        for (let d = 0; d < 7; d++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'contribution-day level-0';
            weekDiv.appendChild(dayDiv);
        }
        
        grid.appendChild(weekDiv);
    }
}

// ==========================================
// MIDNIGHT CHECK
// ==========================================

function scheduleMidnightCheck() {
    const now = new Date();
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    
    const msUntilMidnight = midnight - now;
    
    setTimeout(() => {
        console.log('Midnight carry-forward check');
        carryForwardTasks();
        renderTasks();
        renderDeadlines();
        saveToLocalStorage();
        scheduleMidnightCheck();
    }, msUntilMidnight);
}

// ==========================================
// INITIALIZATION
// ==========================================

async function init() {
    console.log('DSA Grind Tracker initializing...');
    
    // Update time immediately
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    // Load from localStorage first (faster)
    loadFromLocalStorage();
    
    // Load progress data
    await loadProgress();
    
    // Initialize UI components
    initDragScroll();
    initTimer();
    initQuotes();
    initSaveButton();
    
    // Fetch API data
    fetchGitHubData();
    fetchLeetCodeData();
    
    // Set up periodic refresh
    setInterval(() => {
        fetchGitHubData();
        fetchLeetCodeData();
    }, CONFIG.REFRESH_INTERVAL);
    
    // Schedule midnight check
    scheduleMidnightCheck();
    
    // Request notification permission for timer
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
    
    console.log('DSA Grind Tracker ready!');
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
