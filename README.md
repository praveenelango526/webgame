# 🧬 What Kind of Human Are You?

A funny interactive personality quiz game built with Flask + HTML/CSS/JS.

---

## 📁 Project Structure

```
personality_game/
├── app.py                 ← Flask backend (result generation)
├── requirements.txt       ← Python dependencies
├── templates/
│   └── index.html         ← Game UI (4 screens)
└── static/
    ├── style.css          ← Arcade dark theme, animations
    └── script.js          ← Game logic, audio, API calls
```

---

## 🚀 How to Run Locally

### 1. Make sure Python 3.8+ is installed
```bash
python --version
```

### 2. Create and activate a virtual environment
```bash
python -m venv venv

# Mac/Linux
source venv/bin/activate

# Windows
venv\Scripts\activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Start the server
```bash
python app.py
```

### 5. Open your browser
Visit: **http://localhost:5000**

---

## 🎮 How the Game Works

1. **Welcome Screen** — Enter your name
2. **Questions Screen** — Answer 5 funny questions (4 multiple choice + 1 free text)
3. **Loading Screen** — Animated analysis sequence
4. **Result Screen** — Your personalised funny verdict with stats

---

## ✨ Features

- 🎨 Dark arcade aesthetic with neon gradients
- 🔊 Web Audio API sound effects (no files needed)
- 📊 Animated stat bars in the result
- 🔄 Randomized results — different every time
- 📤 Share your result button
- 📱 Fully responsive (mobile + desktop)
- ⚡ Flask backend with fallback if API is unreachable
