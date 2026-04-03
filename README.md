# DSA Grind Wallpaper

A beautiful, interactive desktop wallpaper for tracking your Data Structures & Algorithms learning journey.

## Features

- **Task Management** - Track daily DSA problems with todo/completed columns
- **GitHub Integration** - Live contribution graph and streak tracking
- **LeetCode Integration** - Submission calendar and problem solving stats
- **Pomodoro Timer** - Built-in focus timer for productive study sessions
- **Weekly Progress** - Visual progress bar toward your weekly goals
- **Auto Refresh** - Updates data every 30 minutes automatically

## Usage

1. Open `dsa-wallpaper/index.html` in your browser
2. Use as a wallpaper (fullscreen or windowed)
3. Click tasks to toggle completion status
4. Use the timer for focused study sessions

## Configuration

Edit `script.js` to change:
- `GITHUB_USERNAME` - Your GitHub username
- `LEETCODE_USERNAME` - Your LeetCode username
- `PROGRESS_FILE` - Path to your progress data file
- `TIMER_DURATION` - Focus timer length (default: 25 minutes)

## Data Format

Edit `progress.json` to manage your tasks:

```json
{
    "currentWeek": 1,
    "currentTopic": "Arrays & Hashing",
    "weeklyGoals": { "problemsTarget": 20, "problemsSolved": 0 },
    "tasks": [
        { "id": 1, "title": "Two Sum", "status": "todo", "dueDate": "2026-04-03" }
    ]
}
```

## Tech Stack

- HTML5, CSS3, JavaScript (Vanilla)
- Google Fonts (Outfit)
- GitHub Contributions API
- LeetCode API

## Screenshots

![DSA Grind Wallpaper](screenshot.png)
