# ================================================================
# app.py — "What Kind of Human Are You?" Flask Game Backend
# ================================================================
# This file handles:
#   - Serving the HTML page
#   - Receiving the player's answers
#   - Generating a randomized funny result
# ================================================================

from flask import Flask, render_template, request, jsonify
import random

app = Flask(__name__)

# ----------------------------------------------------------------
# RESULT TEMPLATES
# Each result has: title, emoji, description, stats, color theme
# We mix and match pieces randomly for infinite combinations.
# ----------------------------------------------------------------

TITLES = [
    "Chaotic Genius",
    "Certified Goblin",
    "Legendary Nap Champion",
    "Accidental Philosopher",
    "Professional Overthinker",
    "Midnight Snack Wizard",
    "Supreme Couch Athlete",
    "Unhinged Mastermind",
    "Emotional Support Human",
    "Galaxy-Brain Creature",
    "Sleep-Deprived Oracle",
    "Delightfully Feral Being",
]

EMOJIS = ["🐼", "🦄", "🧠", "🌮", "🔮", "🦥", "🐉", "🌙", "⚡", "🎭", "🦊", "🪄"]

TRAITS = [
    ("genius", "potato energy"),
    ("chaotic energy", "unexpected wisdom"),
    ("main character vibes", "background NPC behavior"),
    ("galaxy brain", "sleep deprivation"),
    ("pure chaos", "accidental brilliance"),
    ("big dreams", "zero plans"),
    ("snack-fueled ambition", "delightful nonsense"),
    ("overthinking", "under-sleeping"),
    ("certified legend", "occasional disaster"),
    ("raw talent", "questionable life choices"),
]

VERDICTS = [
    "Science cannot explain you, and honestly? Good.",
    "You are a limited edition. There is no manual.",
    "Your existence is chaotic neutral and we love it.",
    "Doctors are baffled. Astrologers have given up.",
    "You were built different. The blueprints are lost.",
    "A true enigma wrapped in snacks and bad decisions.",
    "Historians will argue about you for centuries.",
    "You are the plot twist nobody saw coming.",
    "Future generations will study your energy.",
    "You are simultaneously the problem and the solution.",
]

FOOD_REACTIONS = {
    "pizza":    ("🍕", "a true chaotic good soul"),
    "burger":   ("🍔", "dangerously confident"),
    "sushi":    ("🍣", "suspiciously sophisticated"),
    "tacos":    ("🌮", "built for adventure"),
    "noodles":  ("🍜", "emotionally complex"),
    "salad":    ("🥗", "either enlightened or lying"),
    "ice cream":("🍦", "running on vibes and sugar"),
    "default":  ("🍽️", "a true culinary wildcard"),
}

SLEEP_REACTIONS = {
    "before 10": "You are either 70 years old or suspiciously well-adjusted.",
    "10-12pm":   "A reasonable human? In this economy?",
    "12-2am":    "A creature of the productive night.",
    "after 2am": "You have made peace with the void. The void respects you.",
}

SUPERPOWER_REACTIONS = {
    "fly":           "Sky's the limit — literally. Also great for avoiding traffic.",
    "invisible":     "You would absolutely use this for snacks and eavesdropping.",
    "telepathy":     "Dangerous. You'd know everyone's snack opinions.",
    "time travel":   "You'd go back 5 minutes to grab more snacks.",
    "super strength":"You'd open every stubborn jar. A true hero.",
    "default":       "A wildcard power for a wildcard human.",
}


def get_food_info(food_answer: str):
    """Match user's food answer to a reaction."""
    food_lower = food_answer.lower()
    for key in FOOD_REACTIONS:
        if key in food_lower:
            return FOOD_REACTIONS[key]
    return FOOD_REACTIONS["default"]


def get_sleep_reaction(sleep_answer: str):
    """Match sleep time to a reaction."""
    sleep_lower = sleep_answer.lower()
    if "before 10" in sleep_lower or "early" in sleep_lower:
        return SLEEP_REACTIONS["before 10"]
    elif "after 2" in sleep_lower or "3" in sleep_lower or "4" in sleep_lower:
        return SLEEP_REACTIONS["after 2am"]
    elif "12" in sleep_lower or "1" in sleep_lower:
        return SLEEP_REACTIONS["12-2am"]
    else:
        return SLEEP_REACTIONS["10-12pm"]


def get_superpower_reaction(power_answer: str):
    """Match superpower to a reaction."""
    power_lower = power_answer.lower()
    for key in SUPERPOWER_REACTIONS:
        if key in power_lower:
            return SUPERPOWER_REACTIONS[key]
    return SUPERPOWER_REACTIONS["default"]


def generate_stats():
    """Generate random funny percentage stats that add to 100."""
    a = random.randint(20, 60)
    b = random.randint(10, 100 - a - 10)
    c = 100 - a - b
    labels = random.sample([
        "genius", "gremlin energy", "snack dependency",
        "chaotic aura", "main character syndrome", "hidden talent",
        "nap potential", "overthinking", "pure vibes", "accidental wisdom"
    ], 3)
    return [
        {"label": labels[0], "value": a},
        {"label": labels[1], "value": b},
        {"label": labels[2], "value": c},
    ]


# ----------------------------------------------------------------
# Route: Homepage
# ----------------------------------------------------------------
@app.route("/")
def index():
    return render_template("index.html")


# ----------------------------------------------------------------
# Route: Generate Result
# Accepts POST JSON with: name, food, sleep, superpower,
#                         animal, weekend
# Returns: funny result object
# ----------------------------------------------------------------
@app.route("/api/result", methods=["POST"])
def generate_result():
    try:
        data = request.get_json()

        name      = data.get("name", "Mystery Human").strip() or "Mystery Human"
        food      = data.get("food", "something mysterious")
        sleep     = data.get("sleep", "who knows")
        superpower= data.get("superpower", "vibes")
        animal    = data.get("animal", "a cryptid")
        weekend   = data.get("weekend", "existing")

        # Pick random title, emoji, traits, verdict
        title   = random.choice(TITLES)
        emoji   = random.choice(EMOJIS)
        trait_a, trait_b = random.choice(TRAITS)
        verdict = random.choice(VERDICTS)

        # Personalised lines based on answers
        food_emoji, food_desc = get_food_info(food)
        sleep_line      = get_sleep_reaction(sleep)
        superpower_line = get_superpower_reaction(superpower)

        # Build a % breakdown
        pct_a = random.randint(55, 85)
        pct_b = 100 - pct_a

        headline = (
            f"{name}, you are {pct_a}% {trait_a} "
            f"and {pct_b}% {trait_b} {emoji}"
        )

        # Fun analysis lines
        analysis = [
            f"Your love for {food} {food_emoji} reveals you are {food_desc}.",
            f"Sleep schedule verdict: {sleep_line}",
            f"Chosen superpower: {superpower_line}",
            f"In a past life you were definitely {animal}. This explains everything.",
            f"Your ideal weekend ({weekend}) tells us you are chronically yourself. Iconic.",
        ]

        stats = generate_stats()

        return jsonify({
            "success":  True,
            "name":     name,
            "title":    title,
            "emoji":    emoji,
            "headline": headline,
            "verdict":  verdict,
            "analysis": analysis,
            "stats":    stats,
        })

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ----------------------------------------------------------------
if __name__ == "__main__":
    print("🎮 Game server starting...")
    print("📌 Visit: http://localhost:5000")
    app.run(debug=True)
