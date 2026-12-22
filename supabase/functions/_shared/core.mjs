// GENERATED from packages/core by 'npm run build:edge -w @gymolingo/core' – do not edit.

// src/dates.ts
var pad = (n) => String(n).padStart(2, "0");
function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function todayISO(now = /* @__PURE__ */ new Date()) {
  return toISODate(now);
}
function parseISODate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}
function addDays(date, days) {
  const d = parseISODate(date);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}
function diffDays(a, b) {
  const ms = parseISODate(b).getTime() - parseISODate(a).getTime();
  return Math.round(ms / 864e5);
}
function weekdayIndex(date) {
  const js = parseISODate(date).getDay();
  return (js + 6) % 7;
}
function startOfWeek(date) {
  return addDays(date, -weekdayIndex(date));
}
function endOfWeek(date) {
  return addDays(startOfWeek(date), 6);
}
function startOfMonth(date) {
  return `${date.slice(0, 7)}-01`;
}
function dateRange(from, to) {
  const out = [];
  if (from > to) return out;
  let cur = from;
  while (cur <= to) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}
function isBetween(date, from, to) {
  return date >= from && date <= to;
}
function isoWeekNumber(date) {
  const d = parseISODate(date);
  const target = new Date(d.valueOf());
  const dayNr = (d.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = new Date(target.getFullYear(), 0, 4, 12);
  const week = 1 + Math.round(((target.getTime() - firstThursday.getTime()) / 864e5 - 3 + (firstThursday.getDay() + 6) % 7) / 7);
  return { year: target.getFullYear(), week };
}
function timeToMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function minutesToTime(min) {
  const m = (Math.round(min) % 1440 + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
function ageFromBirthYear(birthYear, now = /* @__PURE__ */ new Date()) {
  return now.getFullYear() - birthYear;
}
var PERIOD_DAYS = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "6m": 182,
  "1y": 365
};
function periodRange(period, today, firstDataDate2) {
  let days;
  if (period === "all") {
    days = firstDataDate2 ? Math.max(1, diffDays(firstDataDate2, today) + 1) : 30;
  } else {
    days = PERIOD_DAYS[period];
  }
  const from = addDays(today, -(days - 1));
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  return { from, to: today, prevFrom, prevTo, days };
}
var WEEKDAY_SHORT_DE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
var WEEKDAY_LONG_DE = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
function formatDateDE(date, withWeekday = false) {
  const d = parseISODate(date);
  const s = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
  return withWeekday ? `${WEEKDAY_SHORT_DE[weekdayIndex(date)]}, ${s}` : s;
}

// src/format.ts
function formatNumberDE(n, maxDecimals = 1) {
  if (!Number.isFinite(n)) return "\u2013";
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(n * factor) / factor;
  const [int, dec] = String(Math.abs(rounded)).split(".");
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${rounded < 0 ? "\u2212" : ""}${withSep}${dec ? "," + dec : ""}`;
}
function formatKg(n) {
  return `${formatNumberDE(n, 2)} kg`;
}
function formatSigned(n, maxDecimals = 1, unit = "") {
  const s = formatNumberDE(Math.abs(n), maxDecimals);
  const sign = n > 0 ? "+" : n < 0 ? "\u2212" : "\xB1";
  return `${sign}${s}${unit ? " " + unit : ""}`;
}
function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor(s % 3600 / 60);
  const sec = s % 60;
  const pad2 = (x) => String(x).padStart(2, "0");
  return h > 0 ? `${h}:${pad2(m)}:${pad2(sec)}` : `${m}:${pad2(sec)}`;
}
function formatLastSeen(iso, now = /* @__PURE__ */ new Date()) {
  if (!iso) return "noch nie online";
  const t = new Date(iso);
  const mins = Math.floor((now.getTime() - t.getTime()) / 6e4);
  if (mins < 5) return "gerade online";
  if (mins < 60) return `vor ${mins} Min.`;
  const hhmm = `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(now) - day(t)) / 864e5);
  if (days === 0) return `heute ${hhmm}`;
  if (days === 1) return `gestern ${hhmm}`;
  if (days < 30) return `vor ${days} Tagen`;
  return `am ${String(t.getDate()).padStart(2, "0")}.${String(t.getMonth() + 1).padStart(2, "0")}.`;
}

// src/nutrition/targets.ts
var ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9
};
var ACTIVITY_LABELS_DE = {
  sedentary: "\xDCberwiegend sitzend (< 5.000 Schritte)",
  light: "Leicht aktiv (5.000\u20137.500 Schritte)",
  moderate: "M\xE4\xDFig aktiv (7.500\u201310.000 Schritte)",
  active: "Aktiv (10.000\u201312.500 Schritte / k\xF6rperlicher Job)",
  very_active: "Sehr aktiv (> 12.500 Schritte / harte k\xF6rperliche Arbeit)"
};
function mifflinStJeor(sex, weight, height, age) {
  const base = 10 * weight + 6.25 * height - 5 * age;
  if (sex === "male") return base + 5;
  if (sex === "female") return base - 161;
  return base - 78;
}
var round = (n, step = 1) => Math.round(n / step) * step;
function calculateTargets(input) {
  const explanation = [];
  const bmr = mifflinStJeor(input.sex, input.weight_kg, input.height_cm, input.age);
  explanation.push(`Grundumsatz (Mifflin-St Jeor): ${Math.round(bmr)} kcal`);
  const trainingBonus = Math.min(7, Math.max(0, input.training_days_per_week)) * 0.025;
  const factor = ACTIVITY_FACTORS[input.activity_level] + trainingBonus;
  const tdee = bmr * factor;
  explanation.push(
    `Gesamtumsatz: ${Math.round(bmr)} \xD7 ${factor.toFixed(3)} (Alltag + ${input.training_days_per_week} Trainingstage) \u2248 ${Math.round(tdee)} kcal`
  );
  let calorieTarget;
  let weeklyRate;
  switch (input.goal) {
    case "fat_loss": {
      const deficit = Math.min(750, tdee * 0.2);
      calorieTarget = Math.max(tdee - deficit, bmr * 1);
      weeklyRate = -((tdee - calorieTarget) * 7) / 7700;
      explanation.push(`Fettabbau: Defizit von ${Math.round(tdee - calorieTarget)} kcal/Tag`);
      break;
    }
    case "muscle_gain": {
      const surplus = Math.min(350, tdee * 0.1);
      calorieTarget = tdee + surplus;
      weeklyRate = surplus * 7 / 7700;
      explanation.push(`Muskelaufbau: moderater \xDCberschuss von ${Math.round(surplus)} kcal/Tag`);
      break;
    }
    case "recomposition": {
      calorieTarget = tdee - Math.min(250, tdee * 0.08);
      weeklyRate = -((tdee - calorieTarget) * 7) / 7700;
      explanation.push("Recomposition: leichtes Defizit, hoher Proteinanteil");
      break;
    }
    case "strength":
    default: {
      calorieTarget = tdee + 100;
      weeklyRate = 100 * 7 / 7700;
      explanation.push("Kraftsteigerung: Erhaltung mit kleinem Puffer f\xFCr Leistung");
      break;
    }
  }
  const proteinPerKg = {
    fat_loss: 2.2,
    recomposition: 2.2,
    muscle_gain: 1.8,
    strength: 1.8
  };
  const bmi2 = input.weight_kg / Math.pow(input.height_cm / 100, 2);
  const refWeight = bmi2 > 30 ? 27 * Math.pow(input.height_cm / 100, 2) : input.weight_kg;
  let protein = proteinPerKg[input.goal] * refWeight;
  explanation.push(
    `Protein: ${proteinPerKg[input.goal]} g/kg \xD7 ${Math.round(refWeight)} kg${bmi2 > 30 ? " (Referenzgewicht)" : ""}`
  );
  const fatShare = input.diet_type === "keto" ? 0.65 : 0.27;
  let fat = Math.max(calorieTarget * fatShare / 9, 0.6 * input.weight_kg);
  let carbs = (calorieTarget - protein * 4 - fat * 9) / 4;
  if (input.diet_type === "keto") carbs = Math.min(carbs, 30);
  if (carbs < 50 && input.diet_type !== "keto") {
    const missing = 50 - carbs;
    const fatFloor = 0.6 * input.weight_kg;
    const fatReduction = Math.min(missing * (4 / 9), Math.max(0, fat - fatFloor));
    fat -= fatReduction;
    carbs = (calorieTarget - protein * 4 - fat * 9) / 4;
  }
  carbs = Math.max(0, carbs);
  if (input.diet_type === "keto") {
    fat = Math.max(0, (calorieTarget - protein * 4 - carbs * 4) / 9);
  }
  const fiber = Math.round(calorieTarget / 1e3 * 14);
  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calorie_target: round(calorieTarget, 10),
    protein_target_g: round(protein, 5),
    carbs_target_g: round(carbs, 5),
    fat_target_g: round(fat, 5),
    fiber_target_g: Math.max(30, fiber),
    weekly_rate_kg: Math.round(weeklyRate * 100) / 100,
    explanation
  };
}
function suggestStepTarget(goal, activity) {
  const base = {
    sedentary: 6e3,
    light: 7500,
    moderate: 9e3,
    active: 11e3,
    very_active: 12500
  };
  const bonus = goal === "fat_loss" ? 1500 : goal === "recomposition" ? 1e3 : 0;
  return Math.min(15e3, base[activity] + bonus);
}
function adaptiveCalorieAdjustment(params) {
  const { plannedWeeklyRateKg, observedWeeklyRateKg, daysOfData, loggingCompleteness } = params;
  if (observedWeeklyRateKg === null || daysOfData < 14) return null;
  const diffKg = observedWeeklyRateKg - plannedWeeklyRateKg;
  if (Math.abs(diffKg) < 0.15) return null;
  let adjust = -(diffKg * 7700 / 7);
  adjust = Math.max(-250, Math.min(250, adjust));
  adjust = Math.round(adjust / 25) * 25;
  if (adjust === 0) return null;
  const confidence = loggingCompleteness >= 0.8 ? "" : " (Hinweis: Ern\xE4hrungsprotokoll l\xFCckenhaft, Empfehlung mit Vorsicht)";
  const dir = adjust < 0 ? "senken" : "erh\xF6hen";
  return {
    adjustKcal: adjust,
    reason: `Dein Gewichtstrend liegt bei ${observedWeeklyRateKg >= 0 ? "+" : ""}${observedWeeklyRateKg.toFixed(2)} kg/Woche, geplant waren ${plannedWeeklyRateKg >= 0 ? "+" : ""}${plannedWeeklyRateKg.toFixed(2)} kg/Woche. Kalorienziel um ${Math.abs(adjust)} kcal ${dir}.${confidence}`
  };
}

// src/nutrition/calc.ts
var EMPTY_TOTALS = { kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 };
var r1 = (n) => Math.round(n * 10) / 10;
function nutrientsForAmount(food, grams) {
  const f = Math.max(0, grams) / 100;
  return {
    kcal: Math.round(food.kcal_100 * f),
    protein_g: r1(food.protein_100 * f),
    carbs_g: r1(food.carbs_100 * f),
    fat_g: r1(food.fat_100 * f),
    fiber_g: r1((food.fiber_100 ?? 0) * f)
  };
}
function kcalFromMacros(protein, carbs, fat) {
  return Math.round(protein * 4 + carbs * 4 + fat * 9);
}
function validateNutrients(n) {
  const issues = [];
  if ([n.kcal_100, n.protein_100, n.carbs_100, n.fat_100].some((v) => v < 0 || Number.isNaN(v)))
    issues.push("Werte d\xFCrfen nicht negativ sein.");
  if (n.protein_100 + n.carbs_100 + n.fat_100 > 100.5) issues.push("Makros ergeben mehr als 100 g pro 100 g.");
  if (n.kcal_100 > 900) issues.push("Mehr als 900 kcal pro 100 g ist physikalisch nicht m\xF6glich.");
  const calc = kcalFromMacros(n.protein_100, n.carbs_100, n.fat_100);
  if (Math.abs(calc - n.kcal_100) > Math.max(40, n.kcal_100 * 0.25))
    issues.push(`Kalorien (${Math.round(n.kcal_100)}) passen nicht zu den Makros (\u2248 ${calc} kcal).`);
  return issues;
}
function sumTotals(entries) {
  const t = entries.reduce(
    (acc, e) => ({
      kcal: acc.kcal + (e.kcal || 0),
      protein_g: acc.protein_g + (e.protein_g || 0),
      carbs_g: acc.carbs_g + (e.carbs_g || 0),
      fat_g: acc.fat_g + (e.fat_g || 0),
      fiber_g: acc.fiber_g + (e.fiber_g || 0)
    }),
    { ...EMPTY_TOTALS }
  );
  return { kcal: Math.round(t.kcal), protein_g: r1(t.protein_g), carbs_g: r1(t.carbs_g), fat_g: r1(t.fat_g), fiber_g: r1(t.fiber_g) };
}
var MEAL_ORDER = ["breakfast", "lunch", "dinner", "snack"];
var MEAL_LABELS_DE = {
  breakfast: "Fr\xFChst\xFCck",
  lunch: "Mittagessen",
  dinner: "Abendessen",
  snack: "Snacks"
};
var byDateCache = /* @__PURE__ */ new WeakMap();
function mealsByDate(all) {
  let m = byDateCache.get(all);
  if (!m) {
    m = /* @__PURE__ */ new Map();
    for (const e of all) {
      if (e.deleted) continue;
      const arr = m.get(e.date);
      if (arr) arr.push(e);
      else m.set(e.date, [e]);
    }
    byDateCache.set(all, m);
  }
  return m;
}
function dayNutrition(date, all) {
  const entries = mealsByDate(all).get(date) ?? [];
  const byMeal = Object.fromEntries(
    MEAL_ORDER.map((m) => [m, sumTotals(entries.filter((e) => e.meal === m))])
  );
  return {
    date,
    totals: sumTotals(entries),
    byMeal,
    entries: entries.length,
    estimatedEntries: entries.filter((e) => e.is_estimate).length
  };
}
function remainingForDay(totals, targets) {
  const safe = (a, b) => b > 0 ? a / b : 0;
  return {
    kcal: Math.round(targets.calorie_target - totals.kcal),
    protein_g: r1(targets.protein_target_g - totals.protein_g),
    carbs_g: r1(targets.carbs_target_g - totals.carbs_g),
    fat_g: r1(targets.fat_target_g - totals.fat_g),
    pct: {
      kcal: safe(totals.kcal, targets.calorie_target),
      protein: safe(totals.protein_g, targets.protein_target_g),
      carbs: safe(totals.carbs_g, targets.carbs_target_g),
      fat: safe(totals.fat_g, targets.fat_target_g)
    }
  };
}
function recipeNutrients(items) {
  const live = items.filter((i) => !i.deleted);
  const totalGrams = live.reduce((s, i) => s + i.amount_g, 0);
  const totals = sumTotals(live.map((i) => ({ ...nutrientsForAmount(i, i.amount_g) })));
  const f = totalGrams > 0 ? 100 / totalGrams : 0;
  return {
    totalGrams,
    totals,
    per100: {
      kcal_100: Math.round(totals.kcal * f),
      protein_100: r1(totals.protein_g * f),
      carbs_100: r1(totals.carbs_g * f),
      fat_100: r1(totals.fat_g * f),
      fiber_100: r1(totals.fiber_g * f),
      sugar_100: null,
      salt_100: null
    }
  };
}
function isDayLogged(day, calorieTarget) {
  return day.entries >= 2 || calorieTarget > 0 && day.totals.kcal >= calorieTarget * 0.5;
}
function isProteinHit(day, proteinTarget) {
  return proteinTarget > 0 && day.totals.protein_g >= proteinTarget * 0.95;
}
function isCaloriesOnTarget(day, calorieTarget) {
  if (calorieTarget <= 0 || day.entries === 0) return false;
  return Math.abs(day.totals.kcal - calorieTarget) <= calorieTarget * 0.1;
}

// src/training/exercises.ts
var INC = {
  barbell: 2.5,
  smith: 2.5,
  dumbbell: 2,
  machine: 5,
  cable: 5,
  kettlebell: 4,
  bodyweight: 2.5,
  bands: 0
};
function ex(d) {
  const category = d.category ?? "compound";
  return {
    secondary_muscles: [],
    is_bodyweight: d.equipment === "bodyweight",
    increment_kg: INC[d.equipment],
    default_rep_min: category === "isolation" ? 10 : 6,
    default_rep_max: category === "isolation" ? 15 : 10,
    category,
    ...d
  };
}
var EXERCISES = [
  // Chest
  ex({ id: "bench-press", name: "Bankdr\xFCcken (Langhantel)", name_en: "Barbell Bench Press", primary_muscle: "chest", secondary_muscles: ["triceps", "shoulders"], equipment: "barbell", default_rep_min: 5, default_rep_max: 8 }),
  ex({ id: "incline-bench-press", name: "Schr\xE4gbankdr\xFCcken (Langhantel)", name_en: "Incline Barbell Bench Press", primary_muscle: "chest", secondary_muscles: ["shoulders", "triceps"], equipment: "barbell" }),
  ex({ id: "db-bench-press", name: "Kurzhantel-Bankdr\xFCcken", name_en: "Dumbbell Bench Press", primary_muscle: "chest", secondary_muscles: ["triceps", "shoulders"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "incline-db-press", name: "Schr\xE4gbankdr\xFCcken (Kurzhantel)", name_en: "Incline Dumbbell Press", primary_muscle: "chest", secondary_muscles: ["shoulders", "triceps"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "machine-chest-press", name: "Brustpresse (Maschine)", name_en: "Machine Chest Press", primary_muscle: "chest", secondary_muscles: ["triceps"], equipment: "machine", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "smith-incline-press", name: "Schr\xE4gbankdr\xFCcken (Multipresse)", name_en: "Smith Machine Incline Press", primary_muscle: "chest", secondary_muscles: ["shoulders", "triceps"], equipment: "smith", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "cable-fly", name: "Kabelzug-Fliegende", name_en: "Cable Fly", primary_muscle: "chest", equipment: "cable", category: "isolation" }),
  ex({ id: "pec-deck", name: "Butterfly (Maschine)", name_en: "Pec Deck", primary_muscle: "chest", equipment: "machine", category: "isolation" }),
  ex({ id: "db-fly", name: "Kurzhantel-Fliegende", name_en: "Dumbbell Fly", primary_muscle: "chest", equipment: "dumbbell", category: "isolation" }),
  ex({ id: "dips", name: "Dips", name_en: "Dips", primary_muscle: "chest", secondary_muscles: ["triceps", "shoulders"], equipment: "bodyweight", default_rep_min: 6, default_rep_max: 12 }),
  ex({ id: "push-up", name: "Liegest\xFCtze", name_en: "Push-up", primary_muscle: "chest", secondary_muscles: ["triceps", "shoulders"], equipment: "bodyweight", default_rep_min: 10, default_rep_max: 25 }),
  // Back
  ex({ id: "deadlift", name: "Kreuzheben", name_en: "Deadlift", primary_muscle: "lower_back", secondary_muscles: ["glutes", "hamstrings", "back", "traps"], equipment: "barbell", default_rep_min: 3, default_rep_max: 6, increment_kg: 5 }),
  ex({ id: "barbell-row", name: "Langhantelrudern", name_en: "Barbell Row", primary_muscle: "back", secondary_muscles: ["lats", "biceps", "rear_delts"], equipment: "barbell" }),
  ex({ id: "db-row", name: "Einarmiges Kurzhantelrudern", name_en: "One-Arm Dumbbell Row", primary_muscle: "back", secondary_muscles: ["lats", "biceps"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "pull-up", name: "Klimmz\xFCge", name_en: "Pull-up", primary_muscle: "lats", secondary_muscles: ["biceps", "back"], equipment: "bodyweight", default_rep_min: 5, default_rep_max: 10 }),
  ex({ id: "chin-up", name: "Klimmz\xFCge (Untergriff)", name_en: "Chin-up", primary_muscle: "lats", secondary_muscles: ["biceps"], equipment: "bodyweight", default_rep_min: 5, default_rep_max: 10 }),
  ex({ id: "lat-pulldown", name: "Latzug", name_en: "Lat Pulldown", primary_muscle: "lats", secondary_muscles: ["biceps", "back"], equipment: "cable", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "close-grip-pulldown", name: "Latzug (enger Griff)", name_en: "Close-Grip Pulldown", primary_muscle: "lats", secondary_muscles: ["biceps"], equipment: "cable", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "seated-cable-row", name: "Rudern am Kabelzug (sitzend)", name_en: "Seated Cable Row", primary_muscle: "back", secondary_muscles: ["lats", "biceps", "rear_delts"], equipment: "cable", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "machine-row", name: "Rudermaschine (T-Bar/Brustgest\xFCtzt)", name_en: "Chest-Supported Machine Row", primary_muscle: "back", secondary_muscles: ["lats", "rear_delts", "biceps"], equipment: "machine", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "straight-arm-pulldown", name: "\xDCberz\xFCge am Kabel", name_en: "Straight-Arm Pulldown", primary_muscle: "lats", equipment: "cable", category: "isolation" }),
  ex({ id: "shrug", name: "Shrugs (Kurzhantel)", name_en: "Dumbbell Shrug", primary_muscle: "traps", equipment: "dumbbell", category: "isolation" }),
  ex({ id: "back-extension", name: "Hyperextensions", name_en: "Back Extension", primary_muscle: "lower_back", secondary_muscles: ["glutes", "hamstrings"], equipment: "bodyweight", default_rep_min: 10, default_rep_max: 15 }),
  // Shoulders
  ex({ id: "overhead-press", name: "Schulterdr\xFCcken (Langhantel, stehend)", name_en: "Overhead Press", primary_muscle: "shoulders", secondary_muscles: ["triceps"], equipment: "barbell", default_rep_min: 5, default_rep_max: 8 }),
  ex({ id: "db-shoulder-press", name: "Kurzhantel-Schulterdr\xFCcken", name_en: "Dumbbell Shoulder Press", primary_muscle: "shoulders", secondary_muscles: ["triceps"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "machine-shoulder-press", name: "Schulterpresse (Maschine)", name_en: "Machine Shoulder Press", primary_muscle: "shoulders", secondary_muscles: ["triceps"], equipment: "machine", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "lateral-raise", name: "Seitheben (Kurzhantel)", name_en: "Lateral Raise", primary_muscle: "shoulders", equipment: "dumbbell", category: "isolation", increment_kg: 1 }),
  ex({ id: "cable-lateral-raise", name: "Seitheben am Kabel", name_en: "Cable Lateral Raise", primary_muscle: "shoulders", equipment: "cable", category: "isolation", increment_kg: 2.5 }),
  ex({ id: "reverse-fly", name: "Reverse Butterfly", name_en: "Reverse Pec Deck", primary_muscle: "rear_delts", secondary_muscles: ["back"], equipment: "machine", category: "isolation" }),
  ex({ id: "face-pull", name: "Face Pulls", name_en: "Face Pull", primary_muscle: "rear_delts", secondary_muscles: ["traps"], equipment: "cable", category: "isolation", increment_kg: 2.5 }),
  // Arms
  ex({ id: "barbell-curl", name: "Langhantel-Curls", name_en: "Barbell Curl", primary_muscle: "biceps", secondary_muscles: ["forearms"], equipment: "barbell", category: "isolation", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "db-curl", name: "Kurzhantel-Curls", name_en: "Dumbbell Curl", primary_muscle: "biceps", secondary_muscles: ["forearms"], equipment: "dumbbell", category: "isolation", increment_kg: 1 }),
  ex({ id: "hammer-curl", name: "Hammercurls", name_en: "Hammer Curl", primary_muscle: "biceps", secondary_muscles: ["forearms"], equipment: "dumbbell", category: "isolation", increment_kg: 1 }),
  ex({ id: "cable-curl", name: "Bizepscurls am Kabel", name_en: "Cable Curl", primary_muscle: "biceps", equipment: "cable", category: "isolation", increment_kg: 2.5 }),
  ex({ id: "preacher-curl", name: "Scottcurls (Maschine)", name_en: "Preacher Curl Machine", primary_muscle: "biceps", equipment: "machine", category: "isolation" }),
  ex({ id: "triceps-pushdown", name: "Trizepsdr\xFCcken am Kabel", name_en: "Triceps Pushdown", primary_muscle: "triceps", equipment: "cable", category: "isolation", increment_kg: 2.5 }),
  ex({ id: "overhead-triceps-extension", name: "\xDCberkopf-Trizepsstrecken (Kabel)", name_en: "Overhead Cable Triceps Extension", primary_muscle: "triceps", equipment: "cable", category: "isolation", increment_kg: 2.5 }),
  ex({ id: "db-triceps-extension", name: "Trizepsstrecken \xFCber Kopf (Kurzhantel)", name_en: "Dumbbell Overhead Triceps Extension", primary_muscle: "triceps", equipment: "dumbbell", category: "isolation", increment_kg: 2 }),
  ex({ id: "skull-crusher", name: "French Press (SZ-Stange)", name_en: "Skull Crusher", primary_muscle: "triceps", equipment: "barbell", category: "isolation", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "close-grip-bench", name: "Enges Bankdr\xFCcken", name_en: "Close-Grip Bench Press", primary_muscle: "triceps", secondary_muscles: ["chest", "shoulders"], equipment: "barbell" }),
  ex({ id: "wrist-curl", name: "Unterarmcurls", name_en: "Wrist Curl", primary_muscle: "forearms", equipment: "dumbbell", category: "isolation", increment_kg: 1 }),
  // Legs
  ex({ id: "squat", name: "Kniebeuge (Langhantel)", name_en: "Back Squat", primary_muscle: "quads", secondary_muscles: ["glutes", "adductors", "lower_back"], equipment: "barbell", default_rep_min: 5, default_rep_max: 8 }),
  ex({ id: "front-squat", name: "Frontkniebeuge", name_en: "Front Squat", primary_muscle: "quads", secondary_muscles: ["glutes", "abs"], equipment: "barbell", default_rep_min: 5, default_rep_max: 8 }),
  ex({ id: "hack-squat", name: "Hackenschmidt-Kniebeuge", name_en: "Hack Squat", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "machine", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "leg-press", name: "Beinpresse", name_en: "Leg Press", primary_muscle: "quads", secondary_muscles: ["glutes", "adductors"], equipment: "machine", default_rep_min: 8, default_rep_max: 12, increment_kg: 10 }),
  ex({ id: "bulgarian-split-squat", name: "Bulgarian Split Squats", name_en: "Bulgarian Split Squat", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "lunge", name: "Ausfallschritte (Kurzhantel)", name_en: "Dumbbell Lunge", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "leg-extension", name: "Beinstrecker", name_en: "Leg Extension", primary_muscle: "quads", equipment: "machine", category: "isolation" }),
  ex({ id: "romanian-deadlift", name: "Rum\xE4nisches Kreuzheben", name_en: "Romanian Deadlift", primary_muscle: "hamstrings", secondary_muscles: ["glutes", "lower_back"], equipment: "barbell", default_rep_min: 6, default_rep_max: 10 }),
  ex({ id: "db-romanian-deadlift", name: "Rum\xE4nisches Kreuzheben (Kurzhantel)", name_en: "Dumbbell Romanian Deadlift", primary_muscle: "hamstrings", secondary_muscles: ["glutes", "lower_back"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 12 }),
  ex({ id: "lying-leg-curl", name: "Beinbeuger liegend", name_en: "Lying Leg Curl", primary_muscle: "hamstrings", equipment: "machine", category: "isolation" }),
  ex({ id: "seated-leg-curl", name: "Beinbeuger sitzend", name_en: "Seated Leg Curl", primary_muscle: "hamstrings", equipment: "machine", category: "isolation" }),
  ex({ id: "hip-thrust", name: "Hip Thrust (Langhantel)", name_en: "Barbell Hip Thrust", primary_muscle: "glutes", secondary_muscles: ["hamstrings"], equipment: "barbell", default_rep_min: 8, default_rep_max: 12, increment_kg: 5 }),
  ex({ id: "hip-abduction", name: "Abduktoren-Maschine", name_en: "Hip Abduction", primary_muscle: "glutes", equipment: "machine", category: "isolation" }),
  ex({ id: "hip-adduction", name: "Adduktoren-Maschine", name_en: "Hip Adduction", primary_muscle: "adductors", equipment: "machine", category: "isolation" }),
  ex({ id: "standing-calf-raise", name: "Wadenheben stehend", name_en: "Standing Calf Raise", primary_muscle: "calves", equipment: "machine", category: "isolation" }),
  ex({ id: "seated-calf-raise", name: "Wadenheben sitzend", name_en: "Seated Calf Raise", primary_muscle: "calves", equipment: "machine", category: "isolation" }),
  ex({ id: "goblet-squat", name: "Goblet Squat", name_en: "Goblet Squat", primary_muscle: "quads", secondary_muscles: ["glutes"], equipment: "dumbbell", default_rep_min: 8, default_rep_max: 15 }),
  ex({ id: "kb-swing", name: "Kettlebell Swings", name_en: "Kettlebell Swing", primary_muscle: "glutes", secondary_muscles: ["hamstrings", "lower_back"], equipment: "kettlebell", default_rep_min: 12, default_rep_max: 20 }),
  // Core
  ex({ id: "plank", name: "Unterarmst\xFCtz (Sek.)", name_en: "Plank (seconds)", primary_muscle: "abs", equipment: "bodyweight", category: "isolation", default_rep_min: 30, default_rep_max: 90 }),
  ex({ id: "cable-crunch", name: "Kabel-Crunches", name_en: "Cable Crunch", primary_muscle: "abs", equipment: "cable", category: "isolation" }),
  ex({ id: "hanging-leg-raise", name: "Beinheben h\xE4ngend", name_en: "Hanging Leg Raise", primary_muscle: "abs", equipment: "bodyweight", category: "isolation", default_rep_min: 8, default_rep_max: 15 }),
  ex({ id: "ab-wheel", name: "Ab Wheel Rollouts", name_en: "Ab Wheel Rollout", primary_muscle: "abs", equipment: "bodyweight", category: "isolation", default_rep_min: 8, default_rep_max: 15 }),
  ex({ id: "band-pull-apart", name: "Band Pull-Aparts", name_en: "Band Pull-Apart", primary_muscle: "rear_delts", equipment: "bands", category: "isolation", default_rep_min: 15, default_rep_max: 25 })
];
var EXERCISE_MAP = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));
var MUSCLE_LABELS_DE = {
  chest: "Brust",
  back: "Oberer R\xFCcken",
  lats: "Latissimus",
  traps: "Trapez",
  shoulders: "Schultern",
  rear_delts: "Hintere Schulter",
  biceps: "Bizeps",
  triceps: "Trizeps",
  forearms: "Unterarme",
  quads: "Quadrizeps",
  hamstrings: "Beinbeuger",
  glutes: "Ges\xE4\xDF",
  calves: "Waden",
  abs: "Bauch",
  lower_back: "Unterer R\xFCcken",
  adductors: "Adduktoren",
  full_body: "Ganzk\xF6rper",
  cardio: "Cardio"
};
var EQUIPMENT_LABELS_DE = {
  barbell: "Langhantel",
  dumbbell: "Kurzhantel",
  machine: "Maschine",
  cable: "Kabelzug",
  bodyweight: "K\xF6rpergewicht",
  kettlebell: "Kettlebell",
  bands: "Widerstandsb\xE4nder",
  smith: "Multipresse"
};
var MUSCLE_GROUP_BUCKETS = {
  Brust: ["chest"],
  R\u00FCcken: ["back", "lats", "traps", "lower_back"],
  Schultern: ["shoulders", "rear_delts"],
  Arme: ["biceps", "triceps", "forearms"],
  Beine: ["quads", "hamstrings", "glutes", "calves", "adductors"],
  Core: ["abs"]
};
function searchExercises(list, query, filter) {
  const q = normalize(query);
  return list.filter((e) => filter?.muscle ? e.primary_muscle === filter.muscle || e.secondary_muscles.includes(filter.muscle) : true).filter((e) => filter?.equipment && filter.equipment.length ? filter.equipment.includes(e.equipment) : true).map((e) => {
    const hay = normalize(`${e.name} ${e.name_en ?? ""} ${MUSCLE_LABELS_DE[e.primary_muscle]}`);
    if (!q) return { e, score: 1 };
    if (normalize(e.name).startsWith(q)) return { e, score: 3 };
    if (hay.includes(q)) return { e, score: 2 };
    const words = q.split(" ").filter(Boolean);
    return { e, score: words.every((w) => hay.includes(w)) ? 1.5 : 0 };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name, "de")).map((x) => x.e);
}
function normalize(s) {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

// src/nutrition/foods.ts
var ROWS = [
  // Milchprodukte & Eier
  ["ei", "H\xFChnerei", "Eier & Milchprodukte", 143, 12.6, 0.7, 9.5, 0, "1 Ei (M):55|2 Eier (M):110|3 Eier (M):165", "vegetarian egg"],
  ["eiklar", "Eiklar", "Eier & Milchprodukte", 48, 10.9, 0.7, 0.2, 0, "1 Eiklar:33", "vegetarian egg"],
  ["ruehrei", "R\xFChrei (mit Milch & Butter)", "Eier & Milchprodukte", 170, 11, 1.5, 13.5, 0, "Portion aus 2 Eiern:130|Portion aus 3 Eiern:190", "vegetarian egg milk estimate"],
  ["magerquark", "Magerquark", "Eier & Milchprodukte", 67, 12, 4, 0.3, 0, "1 Becher:250|1 EL:30", "vegetarian milk"],
  ["quark-20", "Speisequark 20 %", "Eier & Milchprodukte", 109, 12.5, 3.5, 5.1, 0, "1 Becher:250", "vegetarian milk"],
  ["skyr", "Skyr natur", "Eier & Milchprodukte", 63, 11, 4, 0.2, 0, "1 Becher:450|1 Portion:150", "vegetarian milk"],
  ["griech-joghurt", "Griechischer Joghurt 10 %", "Eier & Milchprodukte", 125, 5, 4, 10, 0, "1 Portion:150", "vegetarian milk"],
  ["joghurt-35", "Naturjoghurt 3,5 %", "Eier & Milchprodukte", 64, 3.8, 4.5, 3.5, 0, "1 Becher:150|1 Portion:200", "vegetarian milk"],
  ["joghurt-15", "Naturjoghurt 1,5 %", "Eier & Milchprodukte", 48, 4, 4.8, 1.5, 0, "1 Becher:150|1 Portion:200", "vegetarian milk"],
  ["joghurt-01", "Magerjoghurt 0,1 %", "Eier & Milchprodukte", 35, 4.5, 4, 0.1, 0, "1 Becher:150", "vegetarian milk"],
  ["milch-15", "Milch 1,5 %", "Eier & Milchprodukte", 47, 3.4, 4.9, 1.5, 0, "1 Glas (200 ml):206|Schuss f\xFCr Kaffee:30", "vegetarian milk"],
  ["milch-35", "Vollmilch 3,5 %", "Eier & Milchprodukte", 64, 3.3, 4.8, 3.5, 0, "1 Glas (200 ml):206", "vegetarian milk"],
  ["buttermilch", "Buttermilch", "Eier & Milchprodukte", 36, 3.3, 4, 0.5, 0, "1 Glas (250 ml):255", "vegetarian milk"],
  ["kefir", "Kefir 1,5 %", "Eier & Milchprodukte", 45, 3.4, 4.2, 1.5, 0, "1 Becher (500 ml):510", "vegetarian milk"],
  ["huettenkaese", "K\xF6rniger Frischk\xE4se (H\xFCttenk\xE4se)", "Eier & Milchprodukte", 98, 12.3, 2.7, 4.3, 0, "1 Becher:200", "vegetarian milk"],
  ["gouda", "Gouda (45 % Fett i. Tr.)", "Eier & Milchprodukte", 350, 25, 0, 27.5, 0, "1 Scheibe:20|2 Scheiben:40", "vegetarian milk"],
  ["emmentaler", "Emmentaler", "Eier & Milchprodukte", 380, 28, 0, 29.5, 0, "1 Scheibe:20", "vegetarian milk"],
  ["mozzarella", "Mozzarella", "Eier & Milchprodukte", 247, 18, 1, 19, 0, "1 Kugel:125", "vegetarian milk"],
  ["mozzarella-light", "Mozzarella light", "Eier & Milchprodukte", 165, 19, 1, 9.5, 0, "1 Kugel:125", "vegetarian milk"],
  ["feta", "Feta", "Eier & Milchprodukte", 270, 16.7, 0.5, 22.5, 0, "1 Packung:200|Portion:50", "vegetarian milk"],
  ["harzer", "Harzer K\xE4se", "Eier & Milchprodukte", 112, 27, 0, 0.5, 0, "1 Rolle:200|Portion:50", "vegetarian milk"],
  ["frischkaese", "Frischk\xE4se Doppelrahmstufe", "Eier & Milchprodukte", 250, 5.5, 3, 24, 0, "1 EL:20|Portion f\xFCr 1 Br\xF6tchen:30", "vegetarian milk"],
  ["frischkaese-light", "Frischk\xE4se light (k\xF6rnig/leicht)", "Eier & Milchprodukte", 135, 11, 4, 8.3, 0, "1 EL:20", "vegetarian milk"],
  ["butter", "Butter", "Fette & \xD6le", 741, 0.7, 0.6, 83.2, 0, "1 TL:5|Portion f\xFCr 1 Brot:10", "vegetarian milk"],
  ["sahne", "Schlagsahne 30 %", "Eier & Milchprodukte", 300, 2.4, 3.2, 30.5, 0, "1 EL:15|1 Becher:200", "vegetarian milk"],
  ["protein-pudding", "Proteinpudding (Durchschnitt)", "Eier & Milchprodukte", 80, 10, 7, 1.5, 0, "1 Becher:200", "vegetarian milk"],
  // Fleisch, Wurst, Fisch
  ["haehnchenbrust", "H\xE4hnchenbrustfilet (roh)", "Fleisch & Fisch", 105, 23.5, 0, 1.1, 0, "1 Filet:150|Portion:200", "meat"],
  ["haehnchenbrust-gegart", "H\xE4hnchenbrust (gegart)", "Fleisch & Fisch", 155, 30, 0, 3.9, 0, "Portion:150", "meat"],
  ["putenbrust", "Putenbrust (roh)", "Fleisch & Fisch", 105, 24, 0, 1, 0, "Portion:150", "meat"],
  ["rinderhack", "Rinderhackfleisch (roh, ca. 17 % Fett)", "Fleisch & Fisch", 230, 19.5, 0, 17, 0, "Packung:500|Portion:125", "meat"],
  ["rinderhack-mager", "Rinderhackfleisch mager (5 % Fett)", "Fleisch & Fisch", 128, 21, 0, 5, 0, "Packung:400|Portion:125", "meat"],
  ["hack-gemischt", "Gemischtes Hackfleisch (roh)", "Fleisch & Fisch", 260, 18, 0, 21, 0, "Packung:500|Portion:125", "meat"],
  ["rindersteak", "Rindersteak H\xFCfte (roh)", "Fleisch & Fisch", 124, 22, 0, 4, 0, "1 Steak:200", "meat"],
  ["schweinefilet", "Schweinefilet (roh)", "Fleisch & Fisch", 108, 21.5, 0, 2, 0, "Portion:150", "meat"],
  ["schnitzel", "Schnitzel (Schwein, paniert, gebraten)", "Fleisch & Fisch", 230, 19, 9, 13, 0.5, "1 Schnitzel:180", "meat gluten egg"],
  ["kochschinken", "Kochschinken", "Wurst & Aufschnitt", 112, 19.5, 1, 3.3, 0, "1 Scheibe:20|Portion:50", "meat"],
  ["haehnchenaufschnitt", "H\xE4hnchenbrust-Aufschnitt", "Wurst & Aufschnitt", 104, 21, 1.5, 1.5, 0, "1 Scheibe:15|Packung:100", "meat"],
  ["salami", "Salami", "Wurst & Aufschnitt", 374, 21, 0.5, 32, 0, "1 Scheibe:8|Portion:30", "meat"],
  ["bratwurst", "Bratwurst", "Wurst & Aufschnitt", 299, 13.5, 0.5, 27, 0, "1 Wurst:100", "meat"],
  ["wiener", "Wiener W\xFCrstchen", "Wurst & Aufschnitt", 272, 12.5, 0.5, 24.5, 0, "1 W\xFCrstchen:50|Paar:100", "meat"],
  ["leberkaese", "Leberk\xE4se", "Wurst & Aufschnitt", 295, 12, 1, 27, 0, "1 Scheibe:120", "meat"],
  ["lachs", "Lachsfilet (roh)", "Fleisch & Fisch", 202, 20, 0, 13.5, 0, "1 Filet:125", "fish"],
  ["thunfisch-dose", "Thunfisch naturell (abgetropft)", "Fleisch & Fisch", 112, 25.5, 0, 1, 0, "1 Dose (abgetropft):150|halbe Dose:75", "fish"],
  ["seelachs", "Alaska-Seelachsfilet", "Fleisch & Fisch", 80, 18, 0, 0.9, 0, "1 Filet:100", "fish"],
  ["kabeljau", "Kabeljaufilet", "Fleisch & Fisch", 77, 17.7, 0, 0.6, 0, "1 Filet:150", "fish"],
  ["garnelen", "Garnelen (roh)", "Fleisch & Fisch", 85, 20, 0, 0.5, 0, "Portion:150", "fish crustaceans"],
  // Vegetarische Proteinquellen
  ["tofu", "Tofu natur", "Pflanzliches Protein", 125, 13, 1.5, 7.5, 1, "1 Block:200|Portion:100", "vegan soy"],
  ["tofu-raeuchertofu", "R\xE4uchertofu", "Pflanzliches Protein", 150, 16, 2, 8.5, 1, "1 Block:175", "vegan soy"],
  ["tempeh", "Tempeh", "Pflanzliches Protein", 200, 20, 7.6, 10.8, 5, "1 Packung:200|Portion:100", "vegan soy"],
  ["seitan", "Seitan", "Pflanzliches Protein", 120, 25, 4, 1.5, 0.5, "Portion:100", "vegan gluten"],
  ["linsen-rot", "Rote Linsen (roh)", "H\xFClsenfr\xFCchte", 340, 24, 50, 1.5, 11, "Portion (roh):70", "vegan"],
  ["kichererbsen", "Kichererbsen (Dose, abgetropft)", "H\xFClsenfr\xFCchte", 120, 7, 15, 2.5, 5, "1 Dose (abgetropft):240|Portion:120", "vegan"],
  ["kidneybohnen", "Kidneybohnen (Dose, abgetropft)", "H\xFClsenfr\xFCchte", 90, 6.5, 12, 0.5, 6, "1 Dose (abgetropft):250", "vegan"],
  ["erbsen", "Erbsen (TK)", "Gem\xFCse", 78, 5.4, 10, 0.4, 5, "Portion:150", "vegan"],
  ["edamame", "Edamame", "H\xFClsenfr\xFCchte", 125, 11, 7, 5, 5, "Portion:100", "vegan soy"],
  // Getreide & Beilagen
  ["haferflocken", "Haferflocken", "Getreide & Beilagen", 372, 13.5, 58.7, 7, 10, "Portion:50|Gro\xDFe Portion:80|1 EL:10", "vegan gluten"],
  ["reis", "Reis (roh)", "Getreide & Beilagen", 350, 7, 78, 0.6, 1.4, "Portion (roh):75|Kochbeutel:125", "vegan"],
  ["reis-gekocht", "Reis (gekocht)", "Getreide & Beilagen", 130, 2.7, 28, 0.3, 0.4, "Portion:200", "vegan"],
  ["basmati", "Basmatireis (roh)", "Getreide & Beilagen", 355, 8.5, 78, 0.8, 1, "Portion (roh):75", "vegan"],
  ["nudeln", "Nudeln Hartweizen (roh)", "Getreide & Beilagen", 355, 12.5, 71, 1.5, 3, "Portion (roh):100|Kleine Portion (roh):75", "vegan gluten"],
  ["nudeln-gekocht", "Nudeln (gekocht)", "Getreide & Beilagen", 150, 5, 30, 0.9, 1.5, "Portion:250", "vegan gluten"],
  ["vollkornnudeln", "Vollkornnudeln (roh)", "Getreide & Beilagen", 348, 13.5, 64, 2.5, 8, "Portion (roh):100", "vegan gluten"],
  ["kartoffeln", "Kartoffeln (gekocht)", "Getreide & Beilagen", 72, 2, 15.6, 0.1, 2, "1 mittelgro\xDFe:100|Portion:250", "vegan"],
  ["suesskartoffel", "S\xFC\xDFkartoffel", "Getreide & Beilagen", 86, 1.6, 20, 0.1, 3, "1 St\xFCck:250", "vegan"],
  ["pommes", "Pommes frites (zubereitet)", "Getreide & Beilagen", 290, 3.4, 36, 14.5, 3.5, "Kleine Portion:120|Gro\xDFe Portion:200", "vegan estimate"],
  ["couscous", "Couscous (roh)", "Getreide & Beilagen", 354, 12.5, 72, 1.8, 5, "Portion (roh):70", "vegan gluten"],
  ["bulgur", "Bulgur (roh)", "Getreide & Beilagen", 350, 12, 70, 1.5, 8, "Portion (roh):70", "vegan gluten"],
  ["quinoa", "Quinoa (roh)", "Getreide & Beilagen", 360, 14, 60, 6, 7, "Portion (roh):70", "vegan"],
  ["vollkornbrot", "Vollkornbrot", "Brot & Backwaren", 210, 7, 38, 1.5, 8, "1 Scheibe:50|2 Scheiben:100", "vegan gluten"],
  ["mischbrot", "Weizenmischbrot", "Brot & Backwaren", 240, 7.5, 47, 1.6, 4, "1 Scheibe:45", "vegan gluten"],
  ["broetchen", "Br\xF6tchen (Weizen)", "Brot & Backwaren", 268, 8.5, 54, 1.5, 3, "1 Br\xF6tchen:60", "vegan gluten"],
  ["vollkornbroetchen", "Vollkornbr\xF6tchen", "Brot & Backwaren", 240, 9, 42, 3, 7, "1 Br\xF6tchen:75", "vegan gluten"],
  ["brezel", "Laugenbrezel", "Brot & Backwaren", 262, 8, 53, 1.5, 2.5, "1 Brezel:85", "vegan gluten"],
  ["toast", "Toastbrot", "Brot & Backwaren", 260, 8, 48, 4, 3, "1 Scheibe:25", "vegetarian gluten"],
  ["knaeckebrot", "Kn\xE4ckebrot (Roggen)", "Brot & Backwaren", 330, 9.5, 60, 1.8, 16, "1 Scheibe:10", "vegan gluten"],
  ["reiswaffeln", "Reiswaffeln", "Brot & Backwaren", 385, 8, 80, 2.8, 3, "1 Waffel:8", "vegan"],
  ["wrap", "Weizentortilla (Wrap)", "Brot & Backwaren", 305, 8.5, 52, 7, 3, "1 Wrap:62", "vegan gluten"],
  ["cornflakes", "Cornflakes", "Fr\xFChst\xFCck", 380, 7, 84, 0.9, 3, "Portion:40", "vegan"],
  ["muesli", "M\xFCsli ohne Zuckerzusatz", "Fr\xFChst\xFCck", 360, 10, 60, 7, 8, "Portion:60", "vegan gluten nuts"],
  ["muesliriegel", "M\xFCsliriegel", "Snacks & S\xFC\xDFes", 400, 6, 65, 12, 5, "1 Riegel:25", "vegetarian gluten"],
  // Gemüse
  ["brokkoli", "Brokkoli", "Gem\xFCse", 34, 3.3, 2.7, 0.2, 3, "Portion:200", "vegan"],
  ["tomate", "Tomate", "Gem\xFCse", 18, 0.9, 2.6, 0.2, 1.2, "1 Tomate:80|Portion:150", "vegan"],
  ["gurke", "Salatgurke", "Gem\xFCse", 12, 0.6, 1.8, 0.2, 0.5, "halbe Gurke:200|Portion:100", "vegan"],
  ["paprika", "Paprika rot", "Gem\xFCse", 33, 1, 5.3, 0.3, 3.5, "1 Paprika:150", "vegan"],
  ["karotte", "Karotte", "Gem\xFCse", 38, 0.9, 6.7, 0.2, 3.6, "1 Karotte:80", "vegan"],
  ["spinat", "Blattspinat", "Gem\xFCse", 24, 2.9, 1.6, 0.4, 2.6, "Portion:150", "vegan"],
  ["salat", "Blattsalat (Eisberg)", "Gem\xFCse", 14, 0.9, 2, 0.2, 1.2, "Portion:80", "vegan"],
  ["zucchini", "Zucchini", "Gem\xFCse", 19, 1.6, 2.2, 0.4, 1.1, "1 Zucchini:250", "vegan"],
  ["zwiebel", "Zwiebel", "Gem\xFCse", 36, 1.2, 7, 0.2, 1.8, "1 Zwiebel:70", "vegan"],
  ["champignons", "Champignons", "Gem\xFCse", 22, 3.1, 0.6, 0.3, 2, "Portion:150", "vegan"],
  ["blumenkohl", "Blumenkohl", "Gem\xFCse", 27, 2.4, 2.5, 0.3, 2.4, "Portion:200", "vegan"],
  ["mais", "Mais (Dose, abgetropft)", "Gem\xFCse", 80, 2.9, 13, 1.2, 3, "1 kleine Dose:140", "vegan"],
  ["avocado", "Avocado", "Gem\xFCse", 160, 2, 1.8, 14.7, 6.7, "halbe Avocado:70|1 Avocado:140", "vegan"],
  ["gemuesemischung", "Gem\xFCsemischung (TK)", "Gem\xFCse", 40, 2.3, 5.5, 0.4, 3, "Portion:200", "vegan"],
  // Obst
  ["apfel", "Apfel", "Obst", 54, 0.3, 12, 0.2, 2.4, "1 Apfel:150", "vegan"],
  ["banane", "Banane", "Obst", 90, 1.1, 20, 0.2, 2, "1 Banane (ohne Schale):120", "vegan"],
  ["heidelbeeren", "Heidelbeeren", "Obst", 45, 0.7, 7.4, 0.6, 4.9, "Portion:125", "vegan"],
  ["erdbeeren", "Erdbeeren", "Obst", 33, 0.8, 5.5, 0.4, 2, "Portion:200", "vegan"],
  ["beeren-tk", "Beerenmischung (TK)", "Obst", 41, 0.9, 6.5, 0.4, 4, "Portion:100", "vegan"],
  ["orange", "Orange", "Obst", 44, 1, 8.3, 0.2, 2.2, "1 Orange:180", "vegan"],
  ["weintrauben", "Weintrauben", "Obst", 70, 0.7, 15.6, 0.3, 1.5, "Portion:125", "vegan"],
  ["kiwi", "Kiwi", "Obst", 52, 1, 9, 0.6, 3, "1 Kiwi:75", "vegan"],
  ["mango", "Mango", "Obst", 62, 0.6, 13, 0.4, 1.7, "halbe Mango:150", "vegan"],
  ["rosinen", "Rosinen", "Obst", 295, 2.5, 68, 0.6, 4, "1 EL:15", "vegan"],
  ["datteln", "Datteln (getrocknet)", "Obst", 288, 2, 65, 0.4, 8, "1 Dattel:8", "vegan"],
  // Nüsse & Fette
  ["mandeln", "Mandeln", "N\xFCsse & Samen", 600, 21, 5.7, 52, 12.5, "Handvoll:30", "vegan nuts"],
  ["walnuesse", "Waln\xFCsse", "N\xFCsse & Samen", 680, 15, 6.3, 66, 6, "Handvoll:30", "vegan nuts"],
  ["cashews", "Cashewkerne", "N\xFCsse & Samen", 585, 18, 30, 44, 3, "Handvoll:30", "vegan nuts"],
  ["erdnuesse", "Erdn\xFCsse (ger\xF6stet)", "N\xFCsse & Samen", 590, 25, 8, 49, 8, "Handvoll:30", "vegan peanuts"],
  ["erdnussbutter", "Erdnussbutter (100 % Erdnuss)", "N\xFCsse & Samen", 615, 25, 12, 50, 6.5, "1 EL:15|1 TL:7", "vegan peanuts"],
  ["chiasamen", "Chiasamen", "N\xFCsse & Samen", 450, 17, 8, 31, 34, "1 EL:12", "vegan"],
  ["leinsamen", "Leinsamen (geschrotet)", "N\xFCsse & Samen", 530, 24, 2, 42, 27, "1 EL:10", "vegan"],
  ["olivenoel", "Oliven\xF6l", "Fette & \xD6le", 900, 0, 0, 100, 0, "1 EL:10|1 TL:4", "vegan"],
  ["rapsoel", "Raps\xF6l", "Fette & \xD6le", 900, 0, 0, 100, 0, "1 EL:10|1 TL:4", "vegan"],
  ["kokosoel", "Kokos\xF6l", "Fette & \xD6le", 900, 0, 0, 100, 0, "1 EL:10", "vegan"],
  // Supplements & Snacks
  ["whey", "Whey Proteinpulver (Durchschnitt)", "Supplements", 377, 75, 8, 5, 0, "1 Messl\xF6ffel:30", "vegetarian milk"],
  ["protein-vegan", "Veganes Proteinpulver (Erbse/Reis)", "Supplements", 375, 72, 6, 7, 3, "1 Messl\xF6ffel:30", "vegan"],
  ["proteinriegel", "Proteinriegel (Durchschnitt)", "Supplements", 372, 32, 30, 12, 8, "1 Riegel:60|1 Riegel (45 g):45", "vegetarian milk estimate"],
  ["zartbitter", "Zartbitterschokolade 70 %", "Snacks & S\xFC\xDFes", 568, 9, 33, 42, 11, "1 Rippe:10|Halbe Tafel:50", "vegetarian"],
  ["vollmilchschokolade", "Vollmilchschokolade", "Snacks & S\xFC\xDFes", 535, 6.5, 56, 31, 2, "1 Rippe:12|Halbe Tafel:50", "vegetarian milk"],
  ["gummibaerchen", "Fruchtgummi", "Snacks & S\xFC\xDFes", 343, 6.9, 77, 0.1, 0, "Handvoll:25|T\xFCte:200", ""],
  ["chips", "Kartoffelchips", "Snacks & S\xFC\xDFes", 538, 6, 50, 34, 4, "Portion:30|T\xFCte:175", "vegan"],
  ["nussnougatcreme", "Nuss-Nougat-Creme", "Snacks & S\xFC\xDFes", 533, 6.3, 57.5, 30.9, 3, "1 TL:10|Portion f\xFCr 1 Brot:15", "vegetarian milk nuts"],
  ["honig", "Honig", "Aufstriche & Saucen", 302, 0.4, 75, 0, 0, "1 TL:8|1 EL:20", "vegetarian"],
  ["marmelade", "Konfit\xFCre", "Aufstriche & Saucen", 243, 0.4, 60, 0.1, 1, "1 TL:10|Portion f\xFCr 1 Br\xF6tchen:20", "vegan"],
  ["zucker", "Zucker", "Aufstriche & Saucen", 400, 0, 100, 0, 0, "1 TL:5", "vegan"],
  ["ketchup", "Ketchup", "Aufstriche & Saucen", 105, 1.2, 24, 0.3, 0.5, "1 EL:15", "vegan"],
  ["mayonnaise", "Mayonnaise 80 %", "Aufstriche & Saucen", 735, 1, 2, 80, 0, "1 EL:15", "vegetarian egg"],
  ["pesto", "Pesto Genovese", "Aufstriche & Saucen", 500, 5, 6, 50, 2, "1 EL:15|Portion:50", "vegetarian milk nuts"],
  ["hummus", "Hummus", "Aufstriche & Saucen", 280, 7, 12, 21.5, 5, "1 EL:20|Portion:50", "vegan sesame"],
  // Getränke
  ["kaffee", "Kaffee schwarz", "Getr\xE4nke", 2, 0.2, 0.3, 0, 0, "1 Tasse:200", "vegan"],
  ["latte", "Latte Macchiato (Vollmilch, unges\xFC\xDFt)", "Getr\xE4nke", 42, 2.3, 3.3, 2.2, 0, "1 Glas:300", "vegetarian milk estimate"],
  ["hafermilch", "Haferdrink natur", "Getr\xE4nke", 42, 0.3, 6.7, 1.5, 0.8, "1 Glas (200 ml):200|Schuss f\xFCr Kaffee:30", "vegan gluten"],
  ["sojadrink", "Sojadrink unges\xFC\xDFt", "Getr\xE4nke", 33, 3.3, 0.2, 1.8, 0.6, "1 Glas (200 ml):200", "vegan soy"],
  ["orangensaft", "Orangensaft", "Getr\xE4nke", 43, 0.7, 9.5, 0.2, 0.2, "1 Glas (200 ml):200", "vegan"],
  ["apfelsaft", "Apfelsaft", "Getr\xE4nke", 44, 0.1, 10.5, 0.1, 0, "1 Glas (200 ml):200", "vegan"],
  ["apfelschorle", "Apfelschorle", "Getr\xE4nke", 24, 0, 5.7, 0, 0, "1 Flasche (0,5 l):500|1 Glas:250", "vegan"],
  ["cola", "Cola", "Getr\xE4nke", 42, 0, 10.6, 0, 0, "1 Dose (0,33 l):330|1 Flasche (0,5 l):500", "vegan"],
  ["cola-zero", "Cola Zero", "Getr\xE4nke", 0.3, 0, 0, 0, 0, "1 Dose (0,33 l):330|1 Flasche (0,5 l):500", "vegan"],
  ["bier", "Bier (Pils)", "Getr\xE4nke", 42, 0.5, 3, 0, 0, "1 Flasche (0,5 l):500|1 Glas (0,3 l):300", "vegan gluten alcohol"],
  ["rotwein", "Rotwein", "Getr\xE4nke", 83, 0.1, 2.6, 0, 0, "1 Glas (0,2 l):200", "vegan alcohol"],
  // Gerichte (Schätzwerte)
  ["doener", "D\xF6ner Kebab (Brot, Fleisch, Salat, So\xDFe)", "Gerichte", 215, 11, 20, 10, 1.5, "1 D\xF6ner:400", "meat gluten milk estimate"],
  ["pizza-margherita", "Pizza Margherita", "Gerichte", 235, 9.5, 31, 8, 2, "1 Pizza:350|halbe Pizza:175", "vegetarian gluten milk estimate"],
  ["currywurst", "Currywurst mit So\xDFe", "Gerichte", 235, 10, 8, 18, 0.5, "1 Portion:200", "meat estimate"],
  ["spaghetti-bolo", "Spaghetti Bolognese", "Gerichte", 150, 7.5, 18, 5, 1.5, "1 Teller:400", "meat gluten estimate"],
  ["kartoffelsalat", "Kartoffelsalat (mit Mayonnaise)", "Gerichte", 150, 1.8, 13, 10, 1.5, "Portion:200", "vegetarian egg estimate"],
  ["chili-con-carne", "Chili con Carne", "Gerichte", 110, 8, 9, 4.5, 3, "1 Teller:350", "meat estimate"],
  ["gemuese-curry", "Gem\xFCsecurry mit Kokosmilch", "Gerichte", 95, 2.5, 7, 6.5, 2.5, "1 Teller:350", "vegan estimate"]
];
function toFood(r) {
  const [slug, name, category, kcal, protein, carbs, fat, fiber, servings, tags] = r;
  const tagList = tags.split(" ").filter(Boolean);
  return {
    ref: `builtin:${slug}`,
    name,
    brand: null,
    barcode: null,
    category,
    kcal_100: kcal,
    protein_100: protein,
    carbs_100: carbs,
    fat_100: fat,
    fiber_100: fiber,
    sugar_100: null,
    salt_100: null,
    servings: servings.split("|").filter(Boolean).map((s) => {
      const idx = s.lastIndexOf(":");
      return { label: s.slice(0, idx), grams: Number(s.slice(idx + 1)) };
    }),
    source: "builtin",
    is_estimate: tagList.includes("estimate"),
    tags: tagList.filter((t) => t !== "estimate")
  };
}
var FOODS = ROWS.map(toFood);
var FOOD_MAP = Object.fromEntries(FOODS.map((f) => [f.ref, f]));
var ALLERGEN_LABELS_DE = {
  gluten: "Gluten",
  milk: "Milch/Laktose",
  egg: "Ei",
  nuts: "Schalenfr\xFCchte (N\xFCsse)",
  peanuts: "Erdn\xFCsse",
  soy: "Soja",
  fish: "Fisch",
  crustaceans: "Krebstiere",
  sesame: "Sesam"
};
function foodWarnings(food, profile) {
  const tags = food.tags ?? [];
  const out = [];
  for (const a of [...profile.allergies, ...profile.intolerances]) {
    const key = a === "lactose" ? "milk" : a;
    if (tags.includes(key)) out.push(`Enth\xE4lt ${ALLERGEN_LABELS_DE[key] ?? a}`);
  }
  if (profile.diet_type === "vegan" && !tags.includes("vegan") && tags.length) out.push("Nicht vegan");
  if (profile.diet_type === "vegetarian" && (tags.includes("meat") || tags.includes("fish"))) out.push("Nicht vegetarisch");
  if (profile.diet_type === "pescetarian" && tags.includes("meat")) out.push("Enth\xE4lt Fleisch");
  return out;
}
function searchFoods(list, query, limit = 30) {
  const q = normalize(query);
  if (!q) return list.slice(0, limit);
  const words = q.split(" ").filter(Boolean);
  return list.map((f) => {
    const n = normalize(f.name);
    const hay = `${n} ${normalize(f.brand ?? "")} ${normalize(f.category ?? "")}`;
    let score = 0;
    if (n === q) score = 5;
    else if (n.startsWith(q)) score = 4;
    else if (n.split(" ").some((w) => w.startsWith(q))) score = 3;
    else if (hay.includes(q)) score = 2;
    else if (words.every((w) => hay.includes(w))) score = 1;
    return { f, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.f.name.length - b.f.name.length).slice(0, limit).map((x) => x.f);
}

// src/nutrition/openFoodFacts.ts
var FIELDS = [
  "code",
  "product_name",
  "product_name_de",
  "generic_name_de",
  "brands",
  "nutriments",
  "serving_size",
  "serving_quantity",
  "allergens_tags",
  "labels_tags",
  "quantity"
].join(",");
var OFF_BASE = "https://world.openfoodfacts.org";
var OFF_USER_AGENT = "Gymolingo/0.1 (https://github.com/tobiaszimmermannai-debug/gymolingo)";
var num = (v) => {
  const n = typeof v === "string" ? parseFloat(v.replace(",", ".")) : typeof v === "number" ? v : NaN;
  return Number.isFinite(n) ? n : null;
};
var ALLERGEN_MAP = {
  "en:gluten": "gluten",
  "en:milk": "milk",
  "en:eggs": "egg",
  "en:nuts": "nuts",
  "en:peanuts": "peanuts",
  "en:soybeans": "soy",
  "en:fish": "fish",
  "en:crustaceans": "crustaceans",
  "en:sesame-seeds": "sesame"
};
function parseOffProduct(p) {
  if (!p) return null;
  const n = p.nutriments ?? {};
  let kcal = num(n["energy-kcal_100g"]);
  const kj = num(n["energy-kj_100g"]) ?? num(n["energy_100g"]);
  if (kcal === null && kj !== null) kcal = Math.round(kj / 4.184);
  const protein = num(n["proteins_100g"]);
  const carbs = num(n["carbohydrates_100g"]);
  const fat = num(n["fat_100g"]);
  const name = (p.product_name_de || p.product_name || p.generic_name_de || "").trim();
  if (!name || kcal === null) return null;
  const incomplete = protein === null || carbs === null || fat === null;
  const servingQty = num(p.serving_quantity);
  const tags = [];
  for (const a of p.allergens_tags ?? []) if (ALLERGEN_MAP[a]) tags.push(ALLERGEN_MAP[a]);
  const labels = p.labels_tags ?? [];
  if (labels.includes("en:vegan")) tags.push("vegan");
  if (labels.includes("en:vegetarian")) tags.push("vegetarian");
  return {
    ref: `off:${p.code}`,
    name,
    brand: p.brands ? String(p.brands).split(",")[0].trim() : null,
    barcode: p.code ?? null,
    category: "Markenprodukt",
    kcal_100: Math.round(kcal),
    protein_100: protein ?? 0,
    carbs_100: carbs ?? 0,
    fat_100: fat ?? 0,
    fiber_100: num(n["fiber_100g"]),
    sugar_100: num(n["sugars_100g"]),
    salt_100: num(n["salt_100g"]),
    servings: servingQty && servingQty > 0 ? [{ label: `Portion (${p.serving_size ?? `${servingQty} g`})`, grams: servingQty }] : [],
    source: "off",
    // community-maintained data: flag incomplete entries as estimates
    is_estimate: incomplete,
    tags
  };
}
async function fetchOffProduct(barcode, fetchImpl) {
  const code = barcode.replace(/\D/g, "");
  if (code.length < 8) return null;
  const res = await fetchImpl(`${OFF_BASE}/api/v2/product/${code}.json?fields=${FIELDS}`, {
    headers: { "User-Agent": OFF_USER_AGENT }
  });
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Open Food Facts: HTTP ${res.status}`);
  }
  const json = await res.json();
  if (json.status !== 1 && json.status !== "success") return null;
  return parseOffProduct(json.product);
}
async function searchOff(query, fetchImpl, pageSize = 20) {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `${OFF_BASE}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=${pageSize}&lc=de&cc=de&fields=${FIELDS}`;
  const res = await fetchImpl(url, { headers: { "User-Agent": OFF_USER_AGENT } });
  if (!res.ok) throw new Error(`Open Food Facts: HTTP ${res.status}`);
  const json = await res.json();
  return (json.products ?? []).map(parseOffProduct).filter((x) => x !== null);
}
function isValidBarcode(code) {
  const digits = code.replace(/\D/g, "");
  if (![8, 12, 13, 14].includes(digits.length)) return false;
  const arr = digits.split("").map(Number);
  const check = arr.pop();
  const sum = arr.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - sum % 10) % 10 === check;
}

// src/training/oneRm.ts
var MAX_REPS_FOR_ESTIMATE = 15;
function effectiveRir(rir, rpe) {
  if (rir !== null && rir !== void 0 && !Number.isNaN(rir)) return Math.max(0, rir);
  if (rpe !== null && rpe !== void 0 && !Number.isNaN(rpe)) return Math.max(0, 10 - rpe);
  return null;
}
function estimate1RM(weight, reps, rir = 0) {
  if (weight <= 0 || reps <= 0) return 0;
  const r = Math.min(MAX_REPS_FOR_ESTIMATE, reps + Math.max(0, rir ?? 0));
  if (r <= 1) return weight;
  return weight * (1 + r / 30);
}
function weightForReps(oneRm, reps, rir = 0) {
  const r = Math.min(MAX_REPS_FOR_ESTIMATE, reps + Math.max(0, rir));
  if (r <= 1) return oneRm;
  return oneRm / (1 + r / 30);
}
function repsAtWeight(oneRm, weight, rir = 0) {
  if (weight <= 0) return MAX_REPS_FOR_ESTIMATE;
  if (weight >= oneRm) return weight > oneRm ? 0 : 1;
  const total = 30 * (oneRm / weight - 1);
  return Math.max(0, Math.floor(total + 1e-9) - Math.max(0, rir));
}
function roundToIncrement(weight, increment) {
  if (increment <= 0) return Math.round(weight * 10) / 10;
  const v = Math.round(weight / increment) * increment;
  return Math.round(v * 100) / 100;
}
function floorToIncrement(weight, increment) {
  if (increment <= 0) return Math.floor(weight * 10) / 10;
  const v = Math.floor(weight / increment + 1e-9) * increment;
  return Math.round(v * 100) / 100;
}

// src/training/progression.ts
var fmtKg = formatKg;
var repsStr = (r) => r.join("/");
function workingSets(sets) {
  return sets.filter((s) => s.set_type !== "warmup" && s.reps > 0);
}
function sessionE1RM(session) {
  return workingSets(session.sets).reduce(
    (best, s) => Math.max(best, estimate1RM(s.weight_kg, s.reps, effectiveRir(s.rir, s.rpe) ?? 0)),
    0
  );
}
function sessionPerformanceE1RM(session) {
  return workingSets(session.sets).reduce((best, s) => Math.max(best, estimate1RM(s.weight_kg, s.reps, 0)), 0);
}
function topSets(session) {
  const ws = workingSets(session.sets);
  const weight = ws.reduce((m, s) => Math.max(m, s.weight_kg), 0);
  return { weight, sets: ws.filter((s) => s.weight_kg === weight) };
}
function avg(values) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}
function detectPlateau(history) {
  if (history.length < 4) return false;
  const recent = history.slice(0, 3).map(sessionPerformanceE1RM);
  const before = history.slice(3, 8).map(sessionPerformanceE1RM);
  const bestBefore = Math.max(...before);
  const bestRecent = Math.max(...recent);
  if (bestBefore <= 0) return false;
  return bestRecent <= bestBefore * 1.01;
}
function suggestProgression(history, cfg) {
  const repMin = Math.max(1, Math.min(cfg.rep_min, cfg.rep_max));
  const repMax = Math.max(cfg.rep_min, cfg.rep_max);
  const nSets = Math.max(1, cfg.target_sets);
  const inc = cfg.increment_kg > 0 ? cfg.increment_kg : 2.5;
  const valid = history.filter((h) => workingSets(h.sets).length > 0);
  if (valid.length === 0) {
    return {
      kind: "first_time",
      weight_kg: 0,
      reps: Array(nSets).fill(repMin),
      rationale: cfg.is_bodyweight ? `Erstes Training: Mach so viele saubere Wiederholungen wie m\xF6glich (Ziel ${repMin}\u2013${repMax}) und lass ca. ${cfg.target_rir} Wdh. im Tank.` : `Erstes Training: W\xE4hle ein Gewicht, mit dem du ${repMin}\u2013${repMax} saubere Wiederholungen mit ca. ${cfg.target_rir} Wdh. Reserve schaffst. Die App lernt ab dem n\xE4chsten Training mit.`,
      plateau: false,
      last: null,
      e1rm: null
    };
  }
  const last = valid[0];
  const { weight, sets } = topSets(last);
  const reps = sets.map((s) => s.reps);
  const rirs = sets.map((s) => effectiveRir(s.rir, s.rpe)).filter((v) => v !== null);
  const avgRir = avg(rirs);
  const minReps = Math.min(...reps);
  const avgReps = avg(reps) ?? 0;
  const e1rm = sessionE1RM(last);
  const plateau = detectPlateau(valid);
  const lastInfo = { date: last.date, weight_kg: weight, reps, avgRir: avgRir === null ? null : Math.round(avgRir * 10) / 10 };
  const lastStr = `${fmtKg(weight)} \xD7 ${repsStr(reps)}${avgRir !== null ? ` (\xD8 RIR ${lastInfo.avgRir})` : ""}`;
  const enoughSets = sets.length >= nSets;
  const allAtTop = reps.every((r) => r >= repMax) && enoughSets;
  const padSets = (arr) => {
    const out = arr.slice(0, nSets);
    while (out.length < nSets) out.push(out.length ? out[out.length - 1] : repMin);
    return out;
  };
  if (cfg.is_bodyweight && weight === 0) {
    if (allAtTop && (avgRir === null || avgRir >= cfg.target_rir - 1)) {
      return {
        kind: "increase_weight",
        weight_kg: inc,
        reps: Array(nSets).fill(repMin),
        rationale: `Letztes Mal: ${repsStr(reps)} Wdh., obere Grenze (${repMax}) in allen S\xE4tzen erreicht. Zeit f\xFCr Zusatzgewicht (+${fmtKg(inc)}) oder eine schwerere Variante.`,
        plateau,
        last: lastInfo,
        e1rm: null
      };
    }
    const target = progressReps(padSets(reps), repMax, avgRir, cfg.target_rir);
    return {
      kind: "increase_reps",
      weight_kg: 0,
      reps: target,
      rationale: `Letztes Mal: ${repsStr(reps)} Wdh. Ziel heute: ${repsStr(target)}, eine Wiederholung mehr in den schw\xE4cheren S\xE4tzen.`,
      plateau,
      last: lastInfo,
      e1rm: null
    };
  }
  if (plateau && valid.length >= 4) {
    const prev2 = valid.slice(1, 3).map(sessionPerformanceE1RM);
    const lastPerf = sessionPerformanceE1RM(last);
    const declining = prev2.every((p) => lastPerf < p * 0.995);
    if (declining) {
      const deloadWeight = floorToIncrement(weight * 0.9, inc);
      return {
        kind: "deload",
        weight_kg: deloadWeight,
        reps: Array(Math.max(1, nSets - 1)).fill(repMin),
        rationale: `Deine Leistung stagniert seit mehreren Einheiten und war zuletzt r\xFCckl\xE4ufig (${lastStr}). Empfehlung: eine leichtere Einheit mit ${fmtKg(deloadWeight)} (\u2248 \u221210 %) und einem Satz weniger. Pr\xFCfe auch Schlaf, Kalorien und Protein.`,
        plateau,
        last: lastInfo,
        e1rm: round1(e1rm)
      };
    }
  }
  if (allAtTop) {
    const effortOk = avgRir === null || avgRir >= cfg.target_rir - 1;
    const prevSame = valid[1] ? topSets(valid[1]) : null;
    const confirmedBefore = prevSame !== null && prevSame.weight === weight && prevSame.sets.length >= nSets && prevSame.sets.every((s) => s.reps >= repMax);
    if (effortOk || confirmedBefore) {
      const avgExtra = (avgRir ?? cfg.target_rir) - cfg.target_rir + (avgReps - repMax);
      let steps = avgExtra >= 3 ? 2 : 1;
      if (steps === 2 && weight + 2 * inc > weight * 1.1) steps = 1;
      const newWeight = round2(weight + steps * inc);
      const predicted = repsAtWeight(e1rm, newWeight, cfg.target_rir);
      const firstSet = clamp(predicted, repMin, repMax);
      const target = Array(nSets).fill(0).map((_, i) => clamp(firstSet - (i === nSets - 1 && nSets > 2 ? 1 : 0), repMin, repMax));
      return {
        kind: "increase_weight",
        weight_kg: newWeight,
        reps: target,
        rationale: `Letztes Mal: ${lastStr}. Alle S\xE4tze am oberen Ende des Bereichs (${repMin}\u2013${repMax}). Gewicht um ${fmtKg(round2(newWeight - weight))} erh\xF6hen, Ziel ${repsStr(target)} Wdh.`,
        plateau,
        last: lastInfo,
        e1rm: round1(e1rm)
      };
    }
    return {
      kind: "hold",
      weight_kg: weight,
      reps: Array(nSets).fill(repMax),
      rationale: `Letztes Mal: ${lastStr}. Oberes Ende erreicht, aber sehr nah am Muskelversagen. Best\xE4tige ${fmtKg(weight)} \xD7 ${repMax} mit etwas mehr Reserve, dann wird gesteigert.`,
      plateau,
      last: lastInfo,
      e1rm: round1(e1rm)
    };
  }
  if (minReps >= repMin) {
    const target = progressReps(padSets(reps), repMax, avgRir, cfg.target_rir);
    return {
      kind: "increase_reps",
      weight_kg: weight,
      reps: target,
      rationale: `Letztes Mal: ${lastStr}. Gewicht halten und Wiederholungen steigern: Ziel ${repsStr(target)}. Sobald alle S\xE4tze ${repMax} Wdh. erreichen, erh\xF6hst du das Gewicht.${plateau ? " Hinweis: Dein gesch\xE4tztes 1RM stagniert seit 3 Einheiten." : ""}`,
      plateau,
      last: lastInfo,
      e1rm: round1(e1rm)
    };
  }
  const prev = valid[1] ? topSets(valid[1]) : null;
  const prevAlsoBelow = prev !== null && prev.weight === weight && Math.min(...prev.sets.map((s) => s.reps)) < repMin;
  const farBelow = avgReps < repMin - 2;
  if (prevAlsoBelow && avgReps < repMin || farBelow) {
    let newWeight = floorToIncrement(
      Math.min(weight - inc, e1rm / (1 + Math.min(15, repMin + cfg.target_rir) / 30)),
      inc
    );
    newWeight = Math.max(inc, newWeight);
    if (newWeight >= weight) newWeight = Math.max(0, weight - inc);
    return {
      kind: "reduce_weight",
      weight_kg: newWeight,
      reps: Array(nSets).fill(repMin),
      rationale: `Letztes Mal: ${lastStr}. Unter dem Zielbereich (${repMin}\u2013${repMax})${prevAlsoBelow ? " bereits zum zweiten Mal" : ""}. Mit ${fmtKg(newWeight)} schaffst du voraussichtlich ${repMin} saubere Wdh. und baust von dort wieder auf.`,
      plateau,
      last: lastInfo,
      e1rm: round1(e1rm)
    };
  }
  return {
    kind: "hold",
    weight_kg: weight,
    reps: Array(nSets).fill(repMin),
    rationale: `Letztes Mal: ${lastStr}. Knapp unter dem Zielbereich. Gewicht halten und ${repMin} Wdh. in allen S\xE4tzen anpeilen. Ein einzelner schw\xE4cherer Tag ist normal.`,
    plateau,
    last: lastInfo,
    e1rm: round1(e1rm)
  };
}
function progressReps(reps, repMax, avgRir, targetRir) {
  const out = reps.map((r) => Math.min(r, repMax));
  if (out.length === 0) return out;
  const effortAllows = avgRir === null || avgRir >= targetRir;
  const allEqual = out.every((r) => r === out[0]);
  if (allEqual) {
    if (out[0] < repMax) out[0] += 1;
    if (effortAllows && avgRir !== null && avgRir >= targetRir + 1 && out.length > 1 && out[1] < repMax) out[1] += 1;
    return out;
  }
  const weakest = out.lastIndexOf(Math.min(...out));
  if (out[weakest] < repMax) out[weakest] += 1;
  if (effortAllows && weakest !== 0 && out[0] < repMax) out[0] += 1;
  return out;
}
var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
var round1 = (n) => Math.round(n * 10) / 10;
var round2 = (n) => Math.round(n * 100) / 100;

// src/training/stats.ts
var isWorkingSet = (s) => !s.deleted && s.completed && s.set_type !== "warmup" && s.reps > 0;
function completedSessions(sessions) {
  return sessions.filter((s) => !s.deleted && s.status === "completed").sort((a, b) => a.started_at < b.started_at ? 1 : -1);
}
function exerciseHistory(exerciseId, sessions, sets, opts = {}) {
  const bySession = /* @__PURE__ */ new Map();
  for (const s of sets) {
    if (s.exercise_id !== exerciseId || !isWorkingSet(s)) continue;
    const arr = bySession.get(s.session_id) ?? [];
    arr.push(s);
    bySession.set(s.session_id, arr);
  }
  const out = [];
  for (const session of completedSessions(sessions)) {
    if (session.id === opts.excludeSessionId) continue;
    const ss = bySession.get(session.id);
    if (!ss?.length) continue;
    out.push({
      date: session.date,
      sets: ss.sort((a, b) => a.set_index - b.set_index).map((s) => ({ weight_kg: s.weight_kg, reps: s.reps, rir: s.rir, rpe: s.rpe, set_type: s.set_type }))
    });
    if (opts.limit && out.length >= opts.limit) break;
  }
  return out;
}
function lastPerformedSets(exerciseId, sessions, sets, excludeSessionId) {
  for (const session of completedSessions(sessions)) {
    if (session.id === excludeSessionId) continue;
    const ss = sets.filter((s) => s.session_id === session.id && s.exercise_id === exerciseId && !s.deleted && s.completed);
    if (ss.length) return ss.sort((a, b) => a.set_index - b.set_index);
  }
  return [];
}
function computePersonalRecords(sessions, sets) {
  const sessionMap = new Map(sessions.filter((s) => !s.deleted && s.status === "completed").map((s) => [s.id, s]));
  const chronological = sets.filter((s) => isWorkingSet(s) && sessionMap.has(s.session_id)).sort((a, b) => {
    const sa = sessionMap.get(a.session_id);
    const sb = sessionMap.get(b.session_id);
    if (sa.started_at !== sb.started_at) return sa.started_at < sb.started_at ? -1 : 1;
    return a.exercise_order - b.exercise_order || a.set_index - b.set_index;
  });
  const records = {};
  const events = [];
  const firstSession = /* @__PURE__ */ new Map();
  for (const s of chronological) {
    const session = sessionMap.get(s.session_id);
    const rec = records[s.exercise_id] ??= { exercise_id: s.exercise_id, maxWeight: null, bestE1RM: null, repsAtWeight: {} };
    if (!firstSession.has(s.exercise_id)) firstSession.set(s.exercise_id, s.session_id);
    const isFirstSession = firstSession.get(s.exercise_id) === s.session_id;
    const base = { exercise_id: s.exercise_id, weight_kg: s.weight_kg, reps: s.reps, date: session.date, session_id: s.session_id, set_id: s.id };
    const e1 = Math.round(estimate1RM(s.weight_kg, s.reps, 0) * 10) / 10;
    if (s.weight_kg > 0 && (!rec.maxWeight || s.weight_kg > rec.maxWeight.value)) {
      const r = { ...base, type: "weight", value: s.weight_kg };
      if (rec.maxWeight && !isFirstSession) events.push(r);
      rec.maxWeight = r;
    }
    if (e1 > 0 && (!rec.bestE1RM || e1 > rec.bestE1RM.value)) {
      const r = { ...base, type: "e1rm", value: e1 };
      if (rec.bestE1RM && !isFirstSession) events.push(r);
      rec.bestE1RM = r;
    }
    const key = String(s.weight_kg);
    const prev = rec.repsAtWeight[key];
    if (!prev || s.reps > prev.value) {
      const r = { ...base, type: "reps", value: s.reps };
      if (prev && !isFirstSession) events.push(r);
      rec.repsAtWeight[key] = r;
    }
  }
  return { records, events };
}
function sessionPRs(sessionId, sessions, sets) {
  const { events } = computePersonalRecords(sessions, sets);
  const best = /* @__PURE__ */ new Map();
  for (const e of events) {
    if (e.session_id !== sessionId) continue;
    const k = `${e.exercise_id}:${e.type}`;
    const cur = best.get(k);
    if (!cur || e.value > cur.value) best.set(k, e);
  }
  return [...best.values()];
}
function setVolume(s) {
  return Math.max(0, s.weight_kg) * Math.max(0, s.reps);
}
function sessionDurationSec(session, now = /* @__PURE__ */ new Date()) {
  const start = new Date(session.started_at).getTime();
  const end2 = session.ended_at ? new Date(session.ended_at).getTime() : now.getTime();
  let paused = session.paused_seconds || 0;
  if (session.status === "paused" && session.paused_at) paused += (now.getTime() - new Date(session.paused_at).getTime()) / 1e3;
  return Math.max(0, Math.round((end2 - start) / 1e3 - paused));
}
function summarizeSession(session, sets, prCount = 0) {
  const ss = sets.filter((s) => s.session_id === session.id && isWorkingSet(s));
  return {
    session_id: session.id,
    date: session.date,
    name: session.name,
    durationSec: sessionDurationSec(session),
    volumeKg: Math.round(ss.reduce((a, s) => a + setVolume(s), 0)),
    workingSets: ss.length,
    exercises: new Set(ss.map((s) => s.exercise_id)).size,
    prs: prCount
  };
}
function setsPerMuscle(sets, sessions, exerciseLookup, from, to) {
  const sessionDates = new Map(
    sessions.filter((s) => !s.deleted && s.status === "completed").map((s) => [s.id, s.date])
  );
  const out = {};
  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const d = sessionDates.get(s.session_id);
    if (!d || d < from || d > to) continue;
    const ex2 = exerciseLookup(s.exercise_id);
    if (!ex2) continue;
    out[ex2.primary_muscle] = (out[ex2.primary_muscle] ?? 0) + 1;
    for (const m of ex2.secondary_muscles) out[m] = (out[m] ?? 0) + 0.5;
  }
  return out;
}
function volumeSeries(sessions, sets, from, to, bucket) {
  const done = completedSessions(sessions).filter((s) => s.date >= from && s.date <= to);
  const map = /* @__PURE__ */ new Map();
  const keyOf2 = (d) => bucket === "week" ? startOfWeek(d) : d;
  let cur = keyOf2(from);
  while (cur <= to) {
    map.set(cur, { date: cur, volumeKg: 0, sets: 0, sessions: 0 });
    cur = addDays(cur, bucket === "week" ? 7 : 1);
  }
  const setsBySession = /* @__PURE__ */ new Map();
  for (const s of sets) {
    if (!isWorkingSet(s)) continue;
    const arr = setsBySession.get(s.session_id) ?? [];
    arr.push(s);
    setsBySession.set(s.session_id, arr);
  }
  for (const session of done) {
    const k = keyOf2(session.date);
    const p = map.get(k) ?? { date: k, volumeKg: 0, sets: 0, sessions: 0 };
    const ss = setsBySession.get(session.id) ?? [];
    p.volumeKg += ss.reduce((a, s) => a + setVolume(s), 0);
    p.sets += ss.length;
    p.sessions += 1;
    map.set(k, p);
  }
  return [...map.values()].sort((a, b) => a.date < b.date ? -1 : 1).map((p) => ({ ...p, volumeKg: Math.round(p.volumeKg) }));
}
function e1rmSeries(exerciseId, sessions, sets) {
  const hist = exerciseHistory(exerciseId, sessions, sets);
  return hist.map((h) => ({
    date: h.date,
    e1rm: Math.round(h.sets.reduce((m, s) => Math.max(m, estimate1RM(s.weight_kg, s.reps, 0)), 0) * 10) / 10,
    topWeight: h.sets.reduce((m, s) => Math.max(m, s.weight_kg), 0)
  })).reverse();
}
function mostTrainedExercises(sets, limit = 5) {
  const count = /* @__PURE__ */ new Map();
  for (const s of sets) if (isWorkingSet(s)) count.set(s.exercise_id, (count.get(s.exercise_id) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
}
function strengthChange(sessions, sets, cur, prev) {
  const sessionDates = new Map(sessions.filter((s) => !s.deleted && s.status === "completed").map((s) => [s.id, s.date]));
  const medianOfSessionBests = (from, to) => {
    const perSession = /* @__PURE__ */ new Map();
    for (const s of sets) {
      if (!isWorkingSet(s)) continue;
      const d = sessionDates.get(s.session_id);
      if (!d || d < from || d > to) continue;
      const v = estimate1RM(s.weight_kg, s.reps, 0);
      const m = perSession.get(s.exercise_id) ?? /* @__PURE__ */ new Map();
      if (v > (m.get(s.session_id) ?? 0)) m.set(s.session_id, v);
      perSession.set(s.exercise_id, m);
    }
    const out = /* @__PURE__ */ new Map();
    for (const [id, m] of perSession) {
      const vals = [...m.values()].sort((a2, b2) => a2 - b2);
      const mid = Math.floor(vals.length / 2);
      out.set(id, vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2);
    }
    return out;
  };
  const a = medianOfSessionBests(prev.from, prev.to);
  const b = medianOfSessionBests(cur.from, cur.to);
  const exercises = [];
  for (const [id, p] of a) {
    const c = b.get(id);
    if (c && p > 0) exercises.push({ exercise_id: id, prev: Math.round(p * 10) / 10, cur: Math.round(c * 10) / 10, pct: Math.round((c - p) / p * 1e3) / 10 });
  }
  if (!exercises.length) return { pct: null, exercises };
  const pct = Math.round(exercises.reduce((s, e) => s + e.pct, 0) / exercises.length * 10) / 10;
  return { pct, exercises: exercises.sort((x, y) => y.pct - x.pct) };
}

// src/body/trend.ts
function dailyWeights(entries) {
  const byDate = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.deleted || !(e.weight_kg > 0)) continue;
    const cur = byDate.get(e.date);
    if (!cur || cur.updated_at < e.updated_at) byDate.set(e.date, e);
  }
  return [...byDate.values()].sort((a, b) => a.date < b.date ? -1 : 1).map((e) => ({ date: e.date, weight: e.weight_kg }));
}
function dailyBodyFat(entries) {
  const byDate = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.deleted || e.body_fat_pct === null || e.body_fat_pct === void 0) continue;
    const cur = byDate.get(e.date);
    if (!cur || cur.updated_at < e.updated_at) byDate.set(e.date, e);
  }
  return [...byDate.values()].sort((a, b) => a.date < b.date ? -1 : 1).map((e) => ({ date: e.date, value: e.body_fat_pct }));
}
function movingAverage(points, windowDays = 7) {
  if (!points.length) return [];
  const out = [];
  const first = points[0].date;
  const last = points[points.length - 1].date;
  const map = new Map(points.map((p) => [p.date, p.weight]));
  for (const d of dateRange(first, last)) {
    const window = dateRange(addDays(d, -(windowDays - 1)), d).map((x) => map.get(x)).filter((x) => x !== void 0);
    if (window.length && map.has(d)) {
      out.push({ date: d, weight: Math.round(window.reduce((a, b) => a + b, 0) / window.length * 100) / 100 });
    }
  }
  return out;
}
function smoothedTrend(points, alpha = 0.1) {
  const out = [];
  let trend = null;
  let lastDate = null;
  for (const p of points) {
    if (trend === null || lastDate === null) {
      trend = p.weight;
    } else {
      const gap = Math.max(1, diffDays(lastDate, p.date));
      const a = 1 - Math.pow(1 - alpha, gap);
      trend = trend + a * (p.weight - trend);
    }
    lastDate = p.date;
    out.push({ date: p.date, weight: Math.round(trend * 100) / 100 });
  }
  return out;
}
function linearSlope(points) {
  if (points.length < 2) return null;
  const x0 = points[0].date;
  const xs = points.map((p) => diffDays(x0, p.date));
  const ys = points.map((p) => p.weight);
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num3 = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num3 += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return null;
  return num3 / den;
}
function weightSummary(entries, today) {
  const pts = dailyWeights(entries);
  const inRange = (from, to) => pts.filter((p) => p.date >= from && p.date <= to);
  const mean = (arr) => arr.length ? Math.round(arr.reduce((a, p) => a + p.weight, 0) / arr.length * 100) / 100 : null;
  const last7 = inRange(addDays(today, -6), today);
  const prev7 = inRange(addDays(today, -13), addDays(today, -7));
  const last30 = inRange(addDays(today, -29), today);
  const span = last30.length >= 2 ? diffDays(last30[0].date, last30[last30.length - 1].date) : 0;
  const slope = span >= 13 && last30.length >= 4 ? linearSlope(last30) : null;
  return {
    latest: pts.length ? pts[pts.length - 1] : null,
    avg7: mean(last7),
    avg7Prev: mean(prev7),
    weeklyRate30: slope === null ? null : Math.round(slope * 7 * 100) / 100,
    change30: last30.length >= 2 ? Math.round((last30[last30.length - 1].weight - last30[0].weight) * 100) / 100 : null,
    daysLogged30: last30.length,
    trend: smoothedTrend(pts)
  };
}
function bmi(weightKg, heightCm) {
  return Math.round(weightKg / Math.pow(heightCm / 100, 2) * 10) / 10;
}

// src/body/bodyFat.ts
function navyBodyFat(i) {
  const { sex, height_cm: h, waist_cm: w, neck_cm: n } = i;
  if (!h || !w || !n || h < 120 || h > 230) return null;
  let pct;
  if (sex === "male") {
    if (w - n <= 0) return null;
    pct = 495 / (1.0324 - 0.19077 * Math.log10(w - n) + 0.15456 * Math.log10(h)) - 450;
  } else if (sex === "female") {
    const hip = i.hips_cm;
    if (!hip || w + hip - n <= 0) return null;
    pct = 495 / (1.29579 - 0.35004 * Math.log10(w + hip - n) + 0.221 * Math.log10(h)) - 450;
  } else return null;
  if (!Number.isFinite(pct)) return null;
  return Math.round(Math.min(60, Math.max(2, pct)) * 10) / 10;
}
function navyRequiredFields(sex) {
  return sex === "female" ? ["waist_cm", "neck_cm", "hips_cm"] : ["waist_cm", "neck_cm"];
}
function latestNavyBodyFat(measurements, sex, heightCm) {
  const need = navyRequiredFields(sex);
  const m = [...measurements].filter((x) => !x.deleted && need.every((f) => x[f] != null)).sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!m) return null;
  const pct = navyBodyFat({ sex, height_cm: heightCm, waist_cm: m.waist_cm, neck_cm: m.neck_cm, hips_cm: m.hips_cm });
  return pct === null ? null : { date: m.date, pct };
}

// src/streaks/streaks.ts
var STREAK_LABELS_DE = {
  training: "Trainingstreue",
  nutrition: "Ern\xE4hrungstracking",
  protein: "Proteinziel",
  steps: "Schrittziel",
  checkin: "T\xE4glicher Check-in",
  weight: "Gewichtstracking"
};
function isPaused(date, pauses) {
  return pauses.some((p) => date >= p.start_date && date <= p.end_date);
}
function computeDailyStreak(kind, doneDates, input) {
  const { today, since, pauses, jokersPerMonth } = input;
  let run = 0;
  let best = 0;
  const jokersUsed = /* @__PURE__ */ new Map();
  const jokerDates = [];
  let first = since;
  for (const d of doneDates) if (d < first) first = d;
  for (const d of dateRange(first, today)) {
    if (isPaused(d, pauses)) continue;
    if (doneDates.has(d)) {
      run += 1;
      best = Math.max(best, run);
      continue;
    }
    if (d === today) break;
    const month = d.slice(0, 7);
    const used = jokersUsed.get(month) ?? 0;
    if (run > 0 && used < jokersPerMonth) {
      jokersUsed.set(month, used + 1);
      jokerDates.push(d);
      continue;
    }
    run = 0;
  }
  const todayDone = doneDates.has(today);
  const paused = isPaused(today, pauses);
  return {
    kind,
    current: run,
    best,
    todayDone,
    atRisk: run > 0 && !todayDone && !paused,
    jokersLeftThisMonth: Math.max(0, jokersPerMonth - (jokersUsed.get(today.slice(0, 7)) ?? 0)),
    paused,
    jokerDates
  };
}
function weeklyQuota(schedule, activeDays) {
  if (schedule.type === "fixed_days") {
    return activeDays.filter((d) => schedule.weekdays.includes(weekdayIndex(d))).length;
  }
  return Math.round(Math.max(0, schedule.perWeek) * activeDays.length / 7);
}
function computeTrainingStreak(input) {
  const { today, since, pauses, schedule, trainedDates: trainedDates2 } = input;
  let run = 0;
  let best = 0;
  let weekDone = 0;
  let weekQuota = 0;
  let trainingNeededToday = false;
  let first = since;
  for (const d of trainedDates2) if (d < first) first = d;
  let weekStart = startOfWeek(first);
  while (weekStart <= today) {
    const days = dateRange(weekStart, addDays(weekStart, 6));
    const active = days.filter((d) => d >= first && !isPaused(d, pauses));
    const quota = weeklyQuota(schedule, active);
    let done = 0;
    for (const d of days) {
      if (d > today) break;
      if (d < first || isPaused(d, pauses)) continue;
      const trained = trainedDates2.has(d);
      if (trained) done += 1;
      const remainingAfter = active.filter((x) => x > d).length;
      const feasible = done + remainingAfter >= quota;
      if (d === today) {
        weekDone = done;
        weekQuota = quota;
        if (trained || feasible) {
          run += 1;
        } else if (done + remainingAfter + 1 >= quota) {
          trainingNeededToday = true;
        } else {
          run = 0;
        }
        best = Math.max(best, run);
        break;
      }
      if (trained || feasible) {
        run += 1;
      } else {
        run = 0;
      }
      best = Math.max(best, run);
    }
    weekStart = addDays(weekStart, 7);
  }
  const paused = isPaused(today, pauses);
  return {
    kind: "training",
    current: run,
    best,
    todayDone: trainedDates2.has(today),
    atRisk: run > 0 && trainingNeededToday && !paused,
    jokersLeftThisMonth: 0,
    paused,
    jokerDates: [],
    weekDone,
    weekQuota,
    trainingNeededToday
  };
}
function computeAllStreaks(input) {
  const common = { today: input.today, since: input.since, pauses: input.pauses, jokersPerMonth: input.jokersPerMonth };
  const training = computeTrainingStreak(input);
  const res = {
    training,
    nutrition: computeDailyStreak("nutrition", input.nutritionDates, common),
    protein: computeDailyStreak("protein", input.proteinDates, common),
    steps: computeDailyStreak("steps", input.stepsDates, common),
    checkin: computeDailyStreak("checkin", input.checkinDates, common),
    weight: input.weightTrackingEnabled ? computeDailyStreak("weight", input.weightDates, common) : { kind: "weight", current: 0, best: 0, todayDone: false, atRisk: false, jokersLeftThisMonth: 0, paused: false, jokerDates: [] }
  };
  return res;
}
function isPlannedTrainingDay(schedule, date) {
  if (schedule.type === "fixed_days") return schedule.weekdays.includes(weekdayIndex(date));
  const n = Math.max(0, Math.min(7, schedule.perWeek));
  const suggested = suggestedWeekdays(n);
  return suggested.includes(weekdayIndex(date));
}
function suggestedWeekdays(n) {
  const presets = {
    0: [],
    1: [2],
    2: [0, 3],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 2, 3, 4],
    6: [0, 1, 2, 3, 4, 5],
    7: [0, 1, 2, 3, 4, 5, 6]
  };
  return presets[Math.max(0, Math.min(7, Math.round(n)))];
}
var STREAK_MILESTONES = [7, 30, 60, 100, 180, 365];
function nextMilestone(current) {
  return STREAK_MILESTONES.find((m) => m > current) ?? null;
}

// src/gamification/xp.ts
var XP_RULES = {
  workout: 50,
  cardio: 30,
  perSet: 2,
  maxSetXp: 40,
  pr: 25,
  maxPrXpPerDay: 100,
  mealEntry: 5,
  maxMealXp: 20,
  nutritionDay: 15,
  proteinHit: 20,
  caloriesOnTarget: 10,
  stepsHit: 15,
  checkin: 10,
  weighed: 5,
  challenge: 100
};
function xpForDay(a) {
  let xp = 0;
  xp += Math.min(a.workouts, 2) * XP_RULES.workout;
  xp += Math.min(a.cardio ?? 0, 2) * XP_RULES.cardio;
  xp += Math.min(a.workingSets * XP_RULES.perSet, XP_RULES.maxSetXp);
  xp += Math.min(a.prs * XP_RULES.pr, XP_RULES.maxPrXpPerDay);
  xp += Math.min(a.mealEntries * XP_RULES.mealEntry, XP_RULES.maxMealXp);
  if (a.nutritionLogged) xp += XP_RULES.nutritionDay;
  if (a.proteinHit) xp += XP_RULES.proteinHit;
  if (a.caloriesOnTarget) xp += XP_RULES.caloriesOnTarget;
  if (a.stepsHit) xp += XP_RULES.stepsHit;
  if (a.checkin) xp += XP_RULES.checkin;
  if (a.weighed) xp += XP_RULES.weighed;
  return xp;
}
function xpForLevel(level) {
  if (level <= 1) return 0;
  return Math.round(150 * Math.pow(level - 1, 1.6));
}
var LEVEL_TITLES = [
  [1, "Neuling"],
  [5, "Einsteiger"],
  [10, "Stammgast"],
  [15, "Athlet"],
  [20, "Fortgeschritten"],
  [30, "Eisenherz"],
  [40, "Profi"],
  [50, "Legende"]
];
function levelFromXp(xp) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const cur = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const title = [...LEVEL_TITLES].reverse().find(([l]) => level >= l)?.[1] ?? "Neuling";
  return { level, xp, currentLevelXp: cur, nextLevelXp: next, progress: (xp - cur) / (next - cur), title };
}
var streakBadges = ["training", "nutrition", "protein", "steps", "checkin", "weight"].flatMap(
  (kind) => [7, 30, 60, 100].map((m) => ({
    id: `streak-${kind}-${m}`,
    title: `${m} Tage ${STREAK_LABELS_DE[kind]}`,
    description: `Erreiche eine Serie von ${m} Tagen: ${STREAK_LABELS_DE[kind]}.`,
    icon: m >= 100 ? "\u{1F48E}" : m >= 60 ? "\u{1F3C6}" : m >= 30 ? "\u{1F525}" : "\u26A1",
    category: "streak",
    check: (s) => (s.bestStreaks[kind] ?? 0) >= m
  }))
);
var BADGES = [
  { id: "first-workout", title: "Erster Schritt", description: "Dein erstes Training abgeschlossen.", icon: "\u{1F3CB}\uFE0F", category: "training", check: (s) => s.totalWorkouts >= 1 },
  { id: "workouts-10", title: "Dranbleiber", description: "10 Trainings abgeschlossen.", icon: "\u{1F4AA}", category: "training", check: (s) => s.totalWorkouts >= 10 },
  { id: "workouts-50", title: "Gewohnheitstier", description: "50 Trainings abgeschlossen.", icon: "\u{1F9BE}", category: "training", check: (s) => s.totalWorkouts >= 50 },
  { id: "workouts-100", title: "Hundertschaft", description: "100 Trainings abgeschlossen.", icon: "\u{1F3C5}", category: "training", check: (s) => s.totalWorkouts >= 100 },
  { id: "first-pr", title: "Rekordj\xE4ger", description: "Deinen ersten pers\xF6nlichen Rekord aufgestellt.", icon: "\u{1F3AF}", category: "training", check: (s) => s.totalPRs >= 1 },
  { id: "prs-25", title: "Rekordmaschine", description: "25 pers\xF6nliche Rekorde.", icon: "\u{1F680}", category: "training", check: (s) => s.totalPRs >= 25 },
  { id: "volume-100t", title: "100 Tonnen", description: "Insgesamt 100.000 kg bewegt.", icon: "\u{1F3D7}\uFE0F", category: "training", check: (s) => s.totalVolumeKg >= 1e5 },
  { id: "volume-1000t", title: "Tausend Tonnen", description: "Insgesamt 1.000.000 kg bewegt.", icon: "\u{1F30B}", category: "training", check: (s) => s.totalVolumeKg >= 1e6 },
  { id: "early-bird", title: "Fr\xFChaufsteher", description: "5 Trainings vor 8 Uhr gestartet.", icon: "\u{1F305}", category: "training", check: (s) => s.earlyWorkouts >= 5 },
  { id: "nutrition-7", title: "Buchhalter", description: "7 Tage Ern\xE4hrung vollst\xE4ndig getrackt.", icon: "\u{1F4D2}", category: "nutrition", check: (s) => s.nutritionDays >= 7 },
  { id: "nutrition-50", title: "Makro-Meister", description: "50 Tage Ern\xE4hrung getrackt.", icon: "\u{1F957}", category: "nutrition", check: (s) => s.nutritionDays >= 50 },
  { id: "protein-10", title: "Proteinprofi", description: "An 10 Tagen das Proteinziel erreicht.", icon: "\u{1F969}", category: "nutrition", check: (s) => s.proteinDays >= 10 },
  { id: "protein-50", title: "Protein-Legende", description: "An 50 Tagen das Proteinziel erreicht.", icon: "\u{1F357}", category: "nutrition", check: (s) => s.proteinDays >= 50 },
  { id: "steps-10", title: "Spazierg\xE4nger", description: "An 10 Tagen das Schrittziel erreicht.", icon: "\u{1F45F}", category: "steps", check: (s) => s.stepGoalDays >= 10 },
  { id: "steps-20k", title: "Marathon-Tag", description: "Mehr als 20.000 Schritte an einem Tag.", icon: "\u{1F3C3}", category: "steps", check: (s) => s.maxStepsDay >= 2e4 },
  { id: "checkin-30", title: "Reflektiert", description: "30 t\xE4gliche Check-ins.", icon: "\u{1F9D8}", category: "body", check: (s) => s.checkins >= 30 },
  { id: "weighin-30", title: "Datenfreund", description: "30 Mal gewogen.", icon: "\u2696\uFE0F", category: "body", check: (s) => s.weighIns >= 30 },
  { id: "level-10", title: "Level 10", description: "Level 10 erreicht.", icon: "\u2B50", category: "level", check: (s) => s.level >= 10 },
  { id: "level-25", title: "Level 25", description: "Level 25 erreicht.", icon: "\u{1F31F}", category: "level", check: (s) => s.level >= 25 },
  { id: "challenge-1", title: "Herausforderer", description: "Erste Wochen-Challenge geschafft.", icon: "\u{1F396}\uFE0F", category: "level", check: (s) => s.challengesCompleted >= 1 },
  { id: "challenge-10", title: "Challenge-Champion", description: "10 Wochen-Challenges geschafft.", icon: "\u{1F451}", category: "level", check: (s) => s.challengesCompleted >= 10 },
  { id: "friend-1", title: "Trainingspartner", description: "Ersten Freund hinzugef\xFCgt.", icon: "\u{1F91D}", category: "community", check: (s) => s.friends >= 1 },
  ...streakBadges
];
var BADGE_MAP = Object.fromEntries(BADGES.map(({ check: _c, ...b }) => [b.id, b]));
function earnedBadgeIds(stats) {
  return BADGES.filter((b) => b.check(stats)).map((b) => b.id);
}
var CHALLENGE_TEMPLATES = {
  workouts: (t) => ({ title: "Plan erf\xFCllt", description: `Absolviere ${Math.max(1, t.plannedWorkouts)} Trainings diese Woche.`, target: Math.max(1, t.plannedWorkouts) }),
  protein_days: () => ({ title: "Protein-Woche", description: "Erreiche an 5 Tagen dein Proteinziel.", target: 5 }),
  nutrition_days: () => ({ title: "Tracking-Profi", description: "Tracke an 6 Tagen deine Ern\xE4hrung.", target: 6 }),
  steps_total: (t) => ({ title: "Schritt f\xFCr Schritt", description: `Sammle ${Math.round(t.stepTarget * 6 / 1e3) * 1e3} Schritte diese Woche.`, target: Math.round(t.stepTarget * 6 / 1e3) * 1e3 }),
  step_goal_days: () => ({ title: "Aktiv-Woche", description: "Erreiche an 5 Tagen dein Schrittziel.", target: 5 }),
  checkins: () => ({ title: "Achtsam", description: "Mache an 6 Tagen deinen Abend-Check-in.", target: 6 }),
  sets: (t) => ({ title: "Volumen-Woche", description: `Absolviere ${Math.max(20, t.plannedWorkouts * 15)} Arbeitss\xE4tze.`, target: Math.max(20, t.plannedWorkouts * 15) })
};
function weeklyChallenges(weekStartDate, activities, targets) {
  const ws = startOfWeek(weekStartDate);
  const we = endOfWeek(ws);
  const { week, year } = isoWeekNumber(ws);
  const pool = ["protein_days", "nutrition_days", "steps_total", "step_goal_days", "checkins", "sets"];
  const seed = (year * 53 + week) % pool.length;
  const picks = ["workouts", pool[seed], pool[(seed + 3) % pool.length]];
  const inWeek = activities.filter((a) => a.date >= ws && a.date <= we);
  const progressOf = (m) => {
    switch (m) {
      case "workouts":
        return inWeek.reduce((s, a) => s + a.workouts, 0);
      case "protein_days":
        return inWeek.filter((a) => a.proteinHit).length;
      case "nutrition_days":
        return inWeek.filter((a) => a.nutritionLogged).length;
      case "steps_total":
        return inWeek.reduce((s, a) => s + a.steps, 0);
      case "step_goal_days":
        return inWeek.filter((a) => a.stepsHit).length;
      case "checkins":
        return inWeek.filter((a) => a.checkin).length;
      case "sets":
        return inWeek.reduce((s, a) => s + a.workingSets, 0);
    }
  };
  return picks.map((metric) => {
    const tpl = CHALLENGE_TEMPLATES[metric](targets);
    const progress = progressOf(metric);
    return {
      id: `${ws}:${metric}`,
      weekStart: ws,
      metric,
      ...tpl,
      progress,
      completed: progress >= tpl.target,
      xp: XP_RULES.challenge
    };
  });
}
function summarizeGamification(activities, today, targets, firstDate) {
  let totalXp = 0;
  let xpToday = 0;
  let xpThisWeek = 0;
  const ws = startOfWeek(today);
  for (const a of activities) {
    const xp = xpForDay(a);
    totalXp += xp;
    if (a.date === today) xpToday = xp;
    if (a.date >= ws && a.date <= today) xpThisWeek += xp;
  }
  let challengesCompleted = 0;
  const start = firstDate ?? (activities.length ? activities.reduce((m, a) => a.date < m ? a.date : m, today) : today);
  let week = startOfWeek(start);
  let current = [];
  while (week <= ws) {
    const ch = weeklyChallenges(week, activities, targets);
    const done = ch.filter((c) => c.completed).length;
    challengesCompleted += done;
    totalXp += done * XP_RULES.challenge;
    if (week === ws) {
      current = ch;
      xpThisWeek += done * XP_RULES.challenge;
    }
    week = addDays(week, 7);
  }
  return { totalXp, level: levelFromXp(totalXp), xpToday, xpThisWeek, challengesCompleted, currentChallenges: current };
}
function emptyActivity(date) {
  return {
    date,
    workouts: 0,
    workingSets: 0,
    prs: 0,
    mealEntries: 0,
    nutritionLogged: false,
    proteinHit: false,
    caloriesOnTarget: false,
    steps: 0,
    stepsHit: false,
    checkin: false,
    weighed: false,
    cardio: 0,
    cardioKcal: 0
  };
}
function bestStreaksFrom(results) {
  return Object.fromEntries(Object.entries(results).map(([k, v]) => [k, v.best]));
}

// src/reminders/engine.ts
var DEFAULT_REMINDER_SETTINGS = {
  enabled: true,
  morning_enabled: true,
  morning_time: "07:30",
  pre_workout_enabled: true,
  pre_workout_minutes: 60,
  post_workout_enabled: true,
  evening_enabled: true,
  evening_time: "20:30",
  weight_enabled: true,
  weight_time: "07:00",
  nutrition_enabled: true,
  streak_enabled: true,
  weekly_report_enabled: true,
  quiet_start: "22:00",
  quiet_end: "07:00",
  max_per_day: 5,
  intensity: "normal"
};
function isQuiet(min, quietStart, quietEnd) {
  const s = timeToMinutes(quietStart);
  const e = timeToMinutes(quietEnd);
  if (s === e) return false;
  return s < e ? min >= s && min < e : min >= s || min < e;
}
function planRemindersForDay(settings, st, nowMin) {
  if (!settings.enabled) return [];
  const out = [];
  const add = (r) => {
    const { minutes, ...rest } = r;
    out.push({ ...rest, time: minutesToTime(minutes), id: `${st.date}:${r.category}:${r.tier}`, date: st.date });
  };
  const name = st.displayName ? `, ${st.displayName}` : "";
  const kcal = formatNumberDE(st.calorieTarget, 0);
  const protein = formatNumberDE(st.proteinTarget, 0);
  if (settings.morning_enabled && !st.paused) {
    const training = st.isTrainingDay && !st.workoutDone ? `Heute: ${st.plannedWorkoutName ?? "Training"}.` : "Heute ist Ruhetag. Regeneration geh\xF6rt zum Plan.";
    const challenges = st.openChallenges.length ? ` Wochenziel: ${st.openChallenges[0]}.` : "";
    add({
      category: "morning",
      tier: 1,
      minutes: timeToMinutes(settings.morning_time),
      title: `Guten Morgen${name}`,
      body: `${training} Ziel: ${kcal} kcal, ${protein} g Protein.${challenges}`.trim(),
      route: "/",
      priority: 6
    });
  }
  if (settings.weight_enabled && st.weightTrackingEnabled && !st.weighed && !st.paused) {
    add({
      category: "weight",
      tier: 1,
      minutes: timeToMinutes(settings.weight_time),
      title: "Kurz auf die Waage?",
      body: "Morgens nach dem Aufstehen ist dein Gewicht am besten vergleichbar. Einzelwerte schwanken, der Trend z\xE4hlt.",
      route: "/body/weight",
      priority: 3
    });
  }
  if (settings.nutrition_enabled && st.mealsLogged === 0 && !st.paused) {
    add({
      category: "nutrition",
      tier: 1,
      minutes: 14 * 60,
      title: "Schon etwas gegessen?",
      body: "Trag deine ersten Mahlzeiten ein, dann siehst du, was an Protein und Kalorien offen ist.",
      route: "/nutrition",
      priority: 4
    });
  }
  if (settings.pre_workout_enabled && st.isTrainingDay && !st.workoutDone && st.activeWorkoutStartedMin === null && !st.paused) {
    const t = timeToMinutes(st.preferredWorkoutTime) - Math.max(0, settings.pre_workout_minutes);
    add({
      category: "pre_workout",
      tier: 1,
      minutes: Math.max(0, t),
      title: `Gleich geht's los: ${st.plannedWorkoutName ?? "Training"}`,
      body: st.workoutHint ?? "Deine Zielgewichte sind vorbereitet.",
      route: "/training",
      priority: 7
    });
  }
  if (settings.post_workout_enabled && st.activeWorkoutStartedMin !== null) {
    add({
      category: "post_workout",
      tier: 1,
      minutes: st.activeWorkoutStartedMin + 120,
      title: "Training noch offen",
      body: "Schlie\xDFe dein Training ab, damit Leistung und neue Rekorde gespeichert werden.",
      route: "/workout/active",
      priority: 8
    });
  }
  if (settings.nutrition_enabled && st.mealsLogged > 0 && st.proteinRemaining >= 25 && !st.paused) {
    add({
      category: "protein",
      tier: 1,
      minutes: Math.max(timeToMinutes(settings.evening_time) - 120, 17 * 60),
      title: `Noch ${formatNumberDE(st.proteinRemaining, 0)} g Protein offen`,
      body: proteinIdea(st.proteinRemaining),
      route: "/nutrition",
      priority: 5
    });
  }
  const eveningOpen = !st.checkinDone || !st.stepsLogged;
  if (settings.evening_enabled && eveningOpen && !st.paused) {
    const base = timeToMinutes(settings.evening_time);
    const tiers = settings.intensity === "gentle" ? 1 : settings.intensity === "normal" ? 2 : 3;
    const offsets = [0, 60, 105];
    const quietStart = timeToMinutes(settings.quiet_start);
    const streakTxt = settings.streak_enabled && st.streakAtRisk && st.streakAtRisk.days >= 2 ? ` Deine ${st.streakAtRisk.days}-Tage-Serie (${st.streakAtRisk.label}) l\xE4uft weiter, wenn du heute abschlie\xDFt.` : "";
    const mealsTxt = settings.nutrition_enabled && st.mealsLogged < 2 ? " Falls noch Mahlzeiten fehlen, kannst du sie dabei nachtragen." : "";
    const bodies = [
      `Wie viele Schritte hattest du heute? Dein Tagesabschluss dauert nur 30 Sekunden.${mealsTxt}${streakTxt}`,
      `Kurzer Check-in? Schritte eintragen, Tag abschlie\xDFen.${streakTxt}`,
      `Letzte Erinnerung f\xFCr heute: kurz den Tag abschlie\xDFen, danach ist Ruhe.`
    ];
    const titles = ["Tagesabschluss", "Noch eine Minute?", "Letzte Erinnerung heute"];
    let lastMin = -Infinity;
    for (let i = 0; i < tiers; i++) {
      const latest = quietStart > base ? quietStart - 10 : 1439;
      const m = Math.min(base + offsets[i], latest);
      if (m - lastMin < 20) continue;
      lastMin = m;
      add({
        category: "evening",
        tier: i + 1,
        minutes: m,
        title: titles[i],
        body: bodies[i],
        route: "/checkin",
        priority: i === 0 ? 9 : 5 - i
      });
    }
  }
  if (settings.weekly_report_enabled && st.isWeeklyReportDay) {
    add({
      category: "weekly_report",
      tier: 1,
      minutes: Math.max(0, timeToMinutes(settings.evening_time) - 150),
      title: "Dein Wochenbericht ist da",
      body: "Kraft, Ern\xE4hrung, Gewichtstrend und 3 konkrete Empfehlungen f\xFCr n\xE4chste Woche.",
      route: "/coach/report",
      priority: 4
    });
  }
  let result = out.filter((r) => !isQuiet(timeToMinutes(r.time), settings.quiet_start, settings.quiet_end));
  if (nowMin !== null) result = result.filter((r) => timeToMinutes(r.time) > nowMin);
  const max = Math.max(0, settings.max_per_day);
  result = result.sort((a, b) => b.priority - a.priority).slice(0, max);
  return result.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
}
function proteinIdea(grams) {
  if (grams >= 60) return "Idee: H\xE4hnchenbrust (200 g \u2248 46 g) plus ein Skyr (250 g \u2248 28 g) schlie\xDFen die L\xFCcke.";
  if (grams >= 40) return "Idee: 250 g Magerquark (\u2248 30 g) mit Beeren oder eine Dose Thunfisch (\u2248 25 g).";
  return "Idee: ein Skyr (\u2248 28 g) oder ein Proteinshake (\u2248 25 g).";
}
function openTasks(st) {
  const tasks = [];
  if (st.isTrainingDay || st.workoutDone) {
    tasks.push({
      id: "workout",
      title: st.workoutDone ? "Training erledigt" : `Training: ${st.plannedWorkoutName ?? "geplant"}`,
      subtitle: st.workoutDone ? "Erledigt" : st.workoutHint ?? "Starte dein geplantes Training",
      route: "/training",
      done: st.workoutDone,
      icon: "\u{1F3CB}\uFE0F"
    });
  }
  tasks.push({
    id: "nutrition",
    title: st.mealsLogged ? `${st.mealsLogged} Eintr\xE4ge heute` : "Mahlzeiten eintragen",
    subtitle: st.proteinRemaining > 0 ? `Noch ${formatNumberDE(Math.max(0, st.caloriesRemaining), 0)} kcal \xB7 ${formatNumberDE(st.proteinRemaining, 0)} g Protein` : "Proteinziel erreicht",
    route: "/nutrition",
    done: st.mealsLogged >= 3 && st.proteinRemaining <= 0,
    icon: "\u{1F37D}\uFE0F"
  });
  if (st.weightTrackingEnabled) {
    tasks.push({ id: "weight", title: st.weighed ? "Gewicht eingetragen" : "Gewicht eintragen", subtitle: "Der 7-Tage-Schnitt z\xE4hlt", route: "/body/weight", done: st.weighed, icon: "\u2696\uFE0F" });
  }
  tasks.push({
    id: "checkin",
    title: st.checkinDone ? "Tag abgeschlossen" : "Abend-Check-in",
    subtitle: st.stepsLogged ? "Schritte eingetragen" : `Schritte eintragen (Ziel ${formatNumberDE(st.stepTarget, 0)})`,
    route: "/checkin",
    done: st.checkinDone && st.stepsLogged,
    icon: "\u{1F319}"
  });
  return tasks;
}

// src/cardio/catalog.ts
var CATEGORY_LABELS_DE = {
  endurance: "Ausdauer",
  fitness: "Fitness & Kurse",
  ball: "Ballsport & Schl\xE4ger",
  outdoor: "Outdoor, Wasser & Winter",
  household: "Haushalt",
  garden: "Garten",
  everyday: "Alltag & Freizeit"
};
var NET_CATEGORIES = /* @__PURE__ */ new Set(["household", "garden", "everyday"]);
var ACTIVITIES = [
  // Ausdauer
  { id: "walk", label: "Spazieren", icon: "\u{1F6B6}", category: "endurance", met: [3, 3.5, 4.3], levels: ["Gem\xFCtlich", "Normal", "Z\xFCgig"], training: false, duration: 30, distance: true, keywords: "gehen laufen spaziergang" },
  { id: "jog", label: "Joggen", icon: "\u{1F3C3}", category: "endurance", met: [7, 8.3, 9], levels: ["Locker", "Normal", "Z\xFCgig"], training: true, duration: 30, distance: true, keywords: "laufen rennen" },
  { id: "run", label: "Laufen", icon: "\u{1F3C3}\u200D\u2642\uFE0F", category: "endurance", met: [9.8, 11, 12.3], levels: ["Normal", "Schnell", "Sehr schnell"], training: true, duration: 30, distance: true, keywords: "rennen joggen sprint" },
  { id: "hike", label: "Wandern", icon: "\u{1F97E}", category: "endurance", met: [4.5, 6, 7.8], levels: ["Flach", "H\xFCgelig", "Steil / mit Gep\xE4ck"], training: true, duration: 120, distance: true, keywords: "bergwandern trekking" },
  { id: "nordic_walking", label: "Nordic Walking", icon: "\u{1F962}", category: "endurance", met: 4.8, training: true, duration: 45, distance: true, keywords: "st\xF6cke" },
  { id: "bike", label: "Radfahren", icon: "\u{1F6B4}", category: "endurance", met: [4, 6.8, 8], levels: ["Gem\xFCtlich (< 16 km/h)", "Z\xFCgig (16\u201319 km/h)", "Schnell (19\u201322 km/h)"], training: true, duration: 45, distance: true, keywords: "fahrrad rennrad pendeln" },
  { id: "ebike", label: "E-Bike", icon: "\u{1F6B2}", category: "endurance", met: [3, 4, 5], training: true, duration: 45, distance: true, keywords: "pedelec fahrrad" },
  { id: "mtb", label: "Mountainbike", icon: "\u{1F6B5}", category: "endurance", met: [6.8, 8.5, 14], levels: ["Gem\xFCtlich", "Normal", "Bergauf / hart"], training: true, duration: 60, distance: true, keywords: "mtb gravel" },
  { id: "spinning", label: "Indoor-Cycling / Spinning", icon: "\u{1F6B4}\u200D\u2640\uFE0F", category: "endurance", met: [4.8, 8.5, 11], levels: ["Locker", "Kurs", "Hart"], training: true, duration: 45, keywords: "ergometer heimtrainer" },
  { id: "swim", label: "Schwimmen", icon: "\u{1F3CA}", category: "endurance", met: [5.8, 8.3, 9.8], levels: ["Gem\xFCtlich", "Z\xFCgig", "Schnell"], training: true, duration: 45, distance: true, keywords: "kraulen brust bahnen" },
  { id: "aqua", label: "Aquafitness", icon: "\u{1F30A}", category: "endurance", met: 5.5, training: true, duration: 45, keywords: "aqua jogging wassergymnastik" },
  { id: "rowing", label: "Rudern / Ruderger\xE4t", icon: "\u{1F6A3}", category: "endurance", met: [4.8, 7, 8.5], training: true, duration: 30, keywords: "ergometer" },
  { id: "crosstrainer", label: "Crosstrainer", icon: "\u{1F3C3}\u200D\u2640\uFE0F", category: "endurance", met: [4, 5, 6.5], training: true, duration: 30, keywords: "ellipsentrainer" },
  { id: "stepper", label: "Stepper / Stairmaster", icon: "\u{1FA9C}", category: "endurance", met: 9, training: true, duration: 20 },
  { id: "jump_rope", label: "Seilspringen", icon: "\u{1FAA2}", category: "endurance", met: [8.8, 11.8, 12.3], levels: ["Langsam", "Mittel", "Schnell"], training: true, duration: 15 },
  { id: "inline", label: "Inline-Skaten", icon: "\u{1F6FC}", category: "endurance", met: 7.5, training: true, duration: 45, distance: true, keywords: "rollschuh skaten" },
  { id: "xc_ski", label: "Skilanglauf", icon: "\u26F7\uFE0F", category: "endurance", met: [6.8, 9, 12.5], training: true, duration: 60, distance: true, keywords: "langlauf loipe" },
  // Fitness & Kurse
  { id: "ems", label: "EMS-Training", icon: "\u26A1", category: "fitness", met: [3.5, 4.5, 5.5], levels: ["Leicht", "Mittel", "Intensiv"], training: true, duration: 20, keywords: "strom bodystreet" },
  { id: "hiit", label: "HIIT / Zirkel / CrossFit", icon: "\u{1F525}", category: "fitness", met: [4.3, 6, 8], training: true, duration: 30, keywords: "functional bootcamp kettlebell tabata" },
  { id: "yoga", label: "Yoga", icon: "\u{1F9D8}", category: "fitness", met: [2.5, 3.3, 4], levels: ["Hatha / Yin", "Flow", "Power"], training: true, duration: 60 },
  { id: "pilates", label: "Pilates", icon: "\u{1F938}\u200D\u2640\uFE0F", category: "fitness", met: 3, training: true, duration: 45 },
  { id: "gymnastics", label: "Gymnastik / R\xFCckenkurs", icon: "\u{1F646}", category: "fitness", met: 3.8, training: true, duration: 45, keywords: "reha funktionsgymnastik" },
  { id: "stretching", label: "Stretching / Mobility", icon: "\u{1F938}", category: "fitness", met: 2.3, training: false, duration: 20, keywords: "dehnen faszien" },
  { id: "aerobic", label: "Aerobic / Step", icon: "\u{1F45F}", category: "fitness", met: [5, 7.3, 9.5], training: true, duration: 45 },
  { id: "zumba", label: "Zumba / Dance-Fitness", icon: "\u{1F483}", category: "fitness", met: 6.5, training: true, duration: 60 },
  { id: "martial_arts", label: "Kampfsport", icon: "\u{1F94B}", category: "fitness", met: [5.3, 7.8, 10.3], training: true, duration: 60, keywords: "karate judo kickboxen taekwondo mma jiu jitsu" },
  { id: "boxing", label: "Boxen", icon: "\u{1F94A}", category: "fitness", met: [5.5, 7.8, 12.8], levels: ["Sandsack", "Sparring", "Kampf"], training: true, duration: 45 },
  { id: "climbing", label: "Klettern / Bouldern", icon: "\u{1F9D7}", category: "fitness", met: [5, 5.8, 7.5], training: true, duration: 90, keywords: "boulder kletterhalle" },
  { id: "dance", label: "Tanzen", icon: "\u{1F57A}", category: "fitness", met: [3, 5.5, 7.8], levels: ["Langsam", "Tanzkurs / schnell", "Party / Disco"], training: true, duration: 60, keywords: "salsa standard disco club" },
  { id: "trampoline", label: "Trampolin", icon: "\u{1F998}", category: "fitness", met: [3.5, 4.5, 6], training: true, duration: 30 },
  // Ballsport & Schläger
  { id: "soccer", label: "Fu\xDFball", icon: "\u26BD", category: "ball", met: [7, 8.5, 10], levels: ["Freizeit", "Training", "Spiel"], training: true, duration: 90, keywords: "kicken futsal" },
  { id: "basketball", label: "Basketball", icon: "\u{1F3C0}", category: "ball", met: [4.5, 6.5, 8], levels: ["K\xF6rbe werfen", "Training", "Spiel"], training: true, duration: 60 },
  { id: "volleyball", label: "Volleyball", icon: "\u{1F3D0}", category: "ball", met: [3, 4, 8], levels: ["Freizeit", "Verein", "Beach"], training: true, duration: 60 },
  { id: "handball", label: "Handball", icon: "\u{1F93E}", category: "ball", met: [8, 10, 12], levels: ["Training", "Spiel", "Wettkampf"], training: true, duration: 60 },
  { id: "tennis", label: "Tennis", icon: "\u{1F3BE}", category: "ball", met: [6, 7.3, 8], levels: ["Doppel", "Allgemein", "Einzel"], training: true, duration: 60 },
  { id: "padel", label: "Padel", icon: "\u{1F3D3}", category: "ball", met: [5, 6, 7.3], training: true, duration: 60 },
  { id: "badminton", label: "Badminton", icon: "\u{1F3F8}", category: "ball", met: [4.5, 5.5, 7], levels: ["Locker", "Freizeit", "Wettkampf"], training: true, duration: 60, keywords: "federball" },
  { id: "table_tennis", label: "Tischtennis", icon: "\u{1F3D3}", category: "ball", met: [3, 4, 5.5], training: true, duration: 60, keywords: "ping pong" },
  { id: "squash", label: "Squash", icon: "\u{1F7E1}", category: "ball", met: [7.3, 9, 12], training: true, duration: 45 },
  { id: "golf", label: "Golf", icon: "\u26F3", category: "ball", met: [3.5, 4.3, 4.8], levels: ["Mit Cart", "Zu Fu\xDF mit Trolley", "Zu Fu\xDF mit Tasche"], training: true, duration: 180 },
  { id: "ice_hockey", label: "Eishockey", icon: "\u{1F3D2}", category: "ball", met: 8, training: true, duration: 60 },
  { id: "hockey", label: "Hockey", icon: "\u{1F3D1}", category: "ball", met: 7.8, training: true, duration: 60 },
  { id: "rugby", label: "Rugby", icon: "\u{1F3C9}", category: "ball", met: 8.3, training: true, duration: 80 },
  { id: "american_football", label: "American Football", icon: "\u{1F3C8}", category: "ball", met: 8, training: true, duration: 90 },
  { id: "frisbee", label: "Frisbee", icon: "\u{1F94F}", category: "ball", met: [3, 5, 8], levels: ["Werfen", "Spiel", "Ultimate"], training: false, duration: 45 },
  { id: "bowling", label: "Bowling / Kegeln", icon: "\u{1F3B3}", category: "ball", met: 3.8, training: false, duration: 90 },
  { id: "darts", label: "Darts", icon: "\u{1F3AF}", category: "ball", met: 2.5, training: false, duration: 60 },
  { id: "billiards", label: "Billard", icon: "\u{1F3B1}", category: "ball", met: 2.5, training: false, duration: 60 },
  // Outdoor, Wasser & Winter
  { id: "sup", label: "Stand-Up-Paddling", icon: "\u{1F3C4}\u200D\u2640\uFE0F", category: "outdoor", met: [4, 6, 8], training: true, duration: 60, keywords: "sup paddeln" },
  { id: "kayak", label: "Kanu / Kajak", icon: "\u{1F6F6}", category: "outdoor", met: [3.5, 5, 8], training: true, duration: 60, keywords: "paddeln" },
  { id: "surf", label: "Surfen", icon: "\u{1F3C4}", category: "outdoor", met: [3, 5, 7], training: true, duration: 90, keywords: "wellenreiten kitesurfen windsurfen" },
  { id: "sailing", label: "Segeln", icon: "\u26F5", category: "outdoor", met: 3, training: false, duration: 120 },
  { id: "ski", label: "Ski alpin", icon: "\u26F7\uFE0F", category: "outdoor", met: [4.3, 5.3, 8], training: true, duration: 180, keywords: "skifahren piste" },
  { id: "snowboard", label: "Snowboard", icon: "\u{1F3C2}", category: "outdoor", met: [4.3, 5.3, 8], training: true, duration: 180 },
  { id: "ice_skating", label: "Eislaufen", icon: "\u26F8\uFE0F", category: "outdoor", met: [5.5, 7, 9], training: true, duration: 60, keywords: "schlittschuh" },
  { id: "sledding", label: "Rodeln", icon: "\u{1F6F7}", category: "outdoor", met: 7, training: false, duration: 60, keywords: "schlitten" },
  { id: "snowshoe", label: "Schneeschuhwandern", icon: "\u{1F3D4}\uFE0F", category: "outdoor", met: [5.3, 6.5, 8], training: true, duration: 120 },
  { id: "riding", label: "Reiten", icon: "\u{1F3C7}", category: "outdoor", met: [3.8, 5.5, 7.3], levels: ["Schritt", "Trab", "Galopp"], training: true, duration: 60, keywords: "pferd" },
  { id: "fishing", label: "Angeln", icon: "\u{1F3A3}", category: "outdoor", met: [2, 3.5, 4], training: false, duration: 180 },
  // Haushalt
  { id: "vacuuming", label: "Staubsaugen", icon: "\u{1F9F9}", category: "household", met: 3.3, training: false, duration: 20, keywords: "saugen" },
  { id: "cleaning", label: "Putzen", icon: "\u{1F9FD}", category: "household", met: [2.3, 3.3, 3.8], levels: ["Abstauben", "Normal", "Grundputz / B\xF6den schrubben"], training: false, duration: 30, keywords: "bad k\xFCche wischen" },
  { id: "windows", label: "Fenster putzen", icon: "\u{1FA9F}", category: "household", met: 3.2, training: false, duration: 45 },
  { id: "ironing", label: "B\xFCgeln", icon: "\u{1F454}", category: "household", met: 1.8, training: false, duration: 30 },
  { id: "laundry", label: "W\xE4sche waschen / aufh\xE4ngen", icon: "\u{1F9FA}", category: "household", met: 2, training: false, duration: 20, keywords: "w\xE4sche falten" },
  { id: "cooking", label: "Kochen", icon: "\u{1F373}", category: "household", met: [2, 2.5, 3.5], levels: ["Aufw\xE4rmen", "Kochen", "Gro\xDFes Essen / Meal Prep"], training: false, duration: 45, keywords: "backen meal prep" },
  { id: "dishes", label: "Abwasch / K\xFCche aufr\xE4umen", icon: "\u{1F37D}\uFE0F", category: "household", met: [1.8, 2.3, 3.3], training: false, duration: 20, keywords: "sp\xFClen sp\xFClmaschine" },
  { id: "tidying", label: "Aufr\xE4umen", icon: "\u{1F9F8}", category: "household", met: [2, 2.5, 3.3], training: false, duration: 30 },
  { id: "bed_making", label: "Betten machen / beziehen", icon: "\u{1F6CF}\uFE0F", category: "household", met: 3.3, training: false, duration: 15 },
  { id: "shopping", label: "Einkaufen", icon: "\u{1F6D2}", category: "household", met: [2.3, 2.3, 3], levels: ["Mit Wagen", "Normal", "Shoppingbummel"], training: false, duration: 45, keywords: "supermarkt shopping bummeln" },
  { id: "carrying", label: "Tragen / Umzug", icon: "\u{1F4E6}", category: "household", met: [3.5, 5.8, 7.5], levels: ["Eink\xE4ufe tragen", "Kisten tragen", "M\xF6bel / Treppen"], training: false, duration: 60, keywords: "umziehen schleppen m\xF6bel" },
  { id: "diy", label: "Heimwerken / Renovieren", icon: "\u{1F528}", category: "household", met: [2.3, 3.3, 4.5], levels: ["Kleinkram", "Streichen / Bohren", "Schwere Arbeiten"], training: false, duration: 60, keywords: "streichen tapezieren bohren renovieren" },
  { id: "car_wash", label: "Auto waschen / putzen", icon: "\u{1F697}", category: "household", met: 3.5, training: false, duration: 45 },
  // Garten
  { id: "gardening", label: "Gartenarbeit", icon: "\u{1F331}", category: "garden", met: [2.3, 3.8, 4.5], training: false, duration: 60, keywords: "pflanzen umgraben beet" },
  { id: "mowing", label: "Rasen m\xE4hen", icon: "\u{1F69C}", category: "garden", met: [2.5, 5, 6], levels: ["Aufsitzm\xE4her", "Motorm\xE4her", "Handm\xE4her"], training: false, duration: 45 },
  { id: "weeding", label: "Unkraut j\xE4ten", icon: "\u{1F33F}", category: "garden", met: 3.5, training: false, duration: 30 },
  { id: "raking", label: "Laub rechen", icon: "\u{1F342}", category: "garden", met: 3.8, training: false, duration: 30, keywords: "laub harken" },
  { id: "hedge", label: "Hecke / Str\xE4ucher schneiden", icon: "\u2702\uFE0F", category: "garden", met: [3.5, 4, 4.5], training: false, duration: 45 },
  { id: "snow_shoveling", label: "Schnee schippen", icon: "\u2744\uFE0F", category: "garden", met: [3.5, 5.3, 7.5], training: false, duration: 30, keywords: "schnee r\xE4umen" },
  { id: "wood", label: "Holz hacken / stapeln", icon: "\u{1FA93}", category: "garden", met: [3, 4.5, 6.3], training: false, duration: 45, keywords: "brennholz" },
  // Alltag & Freizeit
  { id: "stairs", label: "Treppensteigen", icon: "\u{1FA9C}", category: "everyday", met: [4, 6, 8.8], levels: ["Langsam", "Normal", "Schnell"], training: false, duration: 10, keywords: "treppe stufen" },
  { id: "dog_walk", label: "Gassi gehen", icon: "\u{1F415}", category: "everyday", met: 3, training: false, duration: 30, keywords: "hund" },
  { id: "stroller", label: "Kinderwagen schieben", icon: "\u{1F476}", category: "everyday", met: [2.5, 3.5, 4], training: false, duration: 30, keywords: "buggy baby" },
  { id: "kids_play", label: "Mit Kindern spielen", icon: "\u{1F9D2}", category: "everyday", met: [2.2, 3.5, 5.8], levels: ["Ruhig", "Aktiv", "Toben / Fangen"], training: false, duration: 30, keywords: "spielplatz" },
  { id: "sex", label: "Sex", icon: "\u2764\uFE0F", category: "everyday", met: [1.8, 2.8, 3.5], levels: ["Entspannt", "Normal", "Leidenschaftlich"], training: false, duration: 25, keywords: "liebe intim schlafzimmer" },
  { id: "standing_work", label: "Arbeiten im Stehen", icon: "\u{1F9CD}", category: "everyday", met: [1.8, 2.3, 3], training: false, duration: 120, keywords: "stehschreibtisch verkauf kasse" },
  { id: "manual_work", label: "K\xF6rperliche Arbeit", icon: "\u{1F477}", category: "everyday", met: [3, 4, 6], levels: ["Leicht (Lager, Pflege)", "Mittel (Handwerk)", "Schwer (Bau)"], training: false, duration: 240, keywords: "job bau handwerk pflege lager" },
  { id: "music", label: "Musizieren", icon: "\u{1F941}", category: "everyday", met: [2, 2.8, 3.8], levels: ["Gitarre / Klavier", "Im Stehen", "Schlagzeug"], training: false, duration: 60, keywords: "instrument band" },
  { id: "active_gaming", label: "Active Gaming / VR", icon: "\u{1F3AE}", category: "everyday", met: [2.3, 3.8, 6], training: false, duration: 30, keywords: "wii switch vr beat saber" },
  { id: "other", label: "Sonstige Aktivit\xE4t", icon: "\u{1F3C5}", category: "everyday", met: [2.5, 4, 6], training: false, duration: 30, keywords: "eigene andere" }
];
var ACTIVITY_MAP = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a]));
var UNKNOWN = { id: "unknown", label: "Aktivit\xE4t", icon: "\u{1F3C5}", category: "fitness", met: 4, training: false, duration: 30 };
var activityDef = (id) => ACTIVITY_MAP[id] ?? UNKNOWN;
var activityLabel = (id) => activityDef(id).label;
var activityIcon = (id) => activityDef(id).icon;
var countsAsTraining = (id) => activityDef(id).training;
var hasLevels = (id) => Array.isArray(activityDef(id).met);
var DEFAULT_LEVELS = ["Leicht", "Mittel", "Intensiv"];
var LEVEL_INDEX = { light: 0, medium: 1, intense: 2 };
function levelLabel(id, intensity) {
  return (activityDef(id).levels ?? DEFAULT_LEVELS)[LEVEL_INDEX[intensity]];
}
function catalogMet(id, intensity) {
  const m = activityDef(id).met;
  return Array.isArray(m) ? m[LEVEL_INDEX[intensity]] : m;
}
var isNetActivity = (id) => NET_CATEGORIES.has(activityDef(id).category);
var fold = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
function searchActivities(query) {
  const q = fold(query.trim());
  if (!q) return ACTIVITIES;
  return ACTIVITIES.filter((a) => fold(`${a.label} ${a.keywords ?? ""}`).includes(q));
}

// src/data/aggregate.ts
function stepsByDate(entries) {
  const out = /* @__PURE__ */ new Map();
  for (const e of entries) {
    if (e.deleted) continue;
    const cur = out.get(e.date);
    if (!cur) {
      out.set(e.date, e);
      continue;
    }
    const curManual = cur.source === "manual";
    const eManual = e.source === "manual";
    if (eManual && !curManual) out.set(e.date, e);
    else if (eManual && curManual && e.updated_at > cur.updated_at) out.set(e.date, e);
    else if (!eManual && !curManual && e.steps > cur.steps) out.set(e.date, e);
  }
  return out;
}
function trainedDates(sessions, cardio = []) {
  const out = new Set(sessions.filter((s) => !s.deleted && s.status === "completed").map((s) => s.date));
  for (const c of cardio) if (!c.deleted && countsAsTraining(c.activity)) out.add(c.date);
  return out;
}
function buildDailyActivities(data, from, to) {
  const { profile } = data;
  const map = /* @__PURE__ */ new Map();
  const get = (d) => {
    let a = map.get(d);
    if (!a) {
      a = emptyActivity(d);
      map.set(d, a);
    }
    return a;
  };
  const inRange = (d) => d >= from && d <= to;
  const completed = data.sessions.filter((s) => !s.deleted && s.status === "completed");
  const sessionDate = new Map(completed.map((s) => [s.id, s.date]));
  for (const s of completed) if (inRange(s.date)) get(s.date).workouts += 1;
  for (const set of data.sets) {
    if (!isWorkingSet(set)) continue;
    const d = sessionDate.get(set.session_id);
    if (d && inRange(d)) get(d).workingSets += 1;
  }
  const { events } = computePersonalRecords(data.sessions, data.sets);
  const prKeys = /* @__PURE__ */ new Set();
  for (const e of events) {
    const k = `${e.session_id}:${e.exercise_id}`;
    if (prKeys.has(k) || !inRange(e.date)) continue;
    prKeys.add(k);
    get(e.date).prs += 1;
  }
  const mealDates = new Set(data.meals.filter((m) => !m.deleted && inRange(m.date)).map((m) => m.date));
  for (const d of mealDates) {
    const day = dayNutrition(d, data.meals);
    const a = get(d);
    a.mealEntries = day.entries;
    a.nutritionLogged = isDayLogged(day, profile.calorie_target);
    a.proteinHit = isProteinHit(day, profile.protein_target_g);
    a.caloriesOnTarget = isCaloriesOnTarget(day, profile.calorie_target);
  }
  for (const [d, e] of stepsByDate(data.steps)) {
    if (!inRange(d)) continue;
    const a = get(d);
    a.steps = e.steps;
    a.stepsHit = profile.step_target > 0 && e.steps >= profile.step_target;
  }
  for (const c of data.cardio ?? []) {
    if (c.deleted || !inRange(c.date)) continue;
    const a = get(c.date);
    if (countsAsTraining(c.activity)) a.cardio += 1;
    a.cardioKcal += c.kcal;
  }
  for (const c of data.checkins) if (!c.deleted && c.day_closed !== false && inRange(c.date)) get(c.date).checkin = true;
  for (const w of data.weights) if (!w.deleted && inRange(w.date)) get(w.date).weighed = true;
  return [...map.values()].sort((a, b) => a.date < b.date ? -1 : 1);
}
function firstDataDate(data) {
  const dates = [];
  const push = (d) => d && dates.push(d);
  data.sessions.forEach((s) => !s.deleted && push(s.date));
  data.meals.forEach((m) => !m.deleted && push(m.date));
  data.weights.forEach((w) => !w.deleted && push(w.date));
  data.steps.forEach((s) => !s.deleted && push(s.date));
  data.checkins.forEach((c) => !c.deleted && push(c.date));
  (data.cardio ?? []).forEach((c) => !c.deleted && push(c.date));
  if (!dates.length) return null;
  return dates.reduce((m, d) => d < m ? d : m);
}
function buildStreakInput(data, today, since, jokersPerMonth = 2) {
  const acts = buildDailyActivities(data, "0000-01-01", today);
  const p = data.profile;
  return {
    today,
    since,
    schedule: {
      type: p.schedule_type,
      weekdays: p.schedule_type === "fixed_days" && p.training_weekdays.length ? p.training_weekdays : suggestedWeekdays(p.training_days_per_week),
      perWeek: p.training_days_per_week
    },
    pauses: data.pauses.filter((x) => !x.deleted),
    jokersPerMonth,
    trainedDates: trainedDates(data.sessions, data.cardio),
    nutritionDates: new Set(acts.filter((a) => a.nutritionLogged).map((a) => a.date)),
    proteinDates: new Set(acts.filter((a) => a.proteinHit).map((a) => a.date)),
    stepsDates: new Set(acts.filter((a) => a.stepsHit).map((a) => a.date)),
    checkinDates: new Set(acts.filter((a) => a.checkin).map((a) => a.date)),
    weightDates: new Set(acts.filter((a) => a.weighed).map((a) => a.date)),
    weightTrackingEnabled: p.weight_tracking_enabled
  };
}
function daysBetween(from, to) {
  return dateRange(from, to);
}

// src/cardio/energy.ts
var INTENSITY_LABELS_DE = { light: "Leicht", medium: "Mittel", intense: "Intensiv" };
var EMS_MET = { light: 3.5, medium: 4.5, intense: 5.5 };
var WALK_TABLE = [
  [3.2, 2.8],
  [4, 3],
  [4.8, 3.5],
  [5.6, 4.3],
  [6.4, 5],
  [7.2, 7],
  [8, 8.3]
];
var RUN_TABLE = [
  [6.4, 6],
  [8, 8.3],
  [8.4, 9],
  [9.7, 9.8],
  [10.8, 10.5],
  [11.3, 11],
  [12.1, 11.5],
  [12.9, 11.8],
  [13.8, 12.3],
  [14.5, 12.8],
  [16.1, 14.5],
  [17.7, 16],
  [19.3, 19]
];
var BIKE_STEPS = [
  [16, 4],
  [19.3, 6.8],
  [22.5, 8],
  [25.7, 10],
  [30.6, 12]
];
var SPEED_BASED = ["walk", "jog", "run"];
var isSpeedBased = (a) => SPEED_BASED.includes(a);
var DEFAULT_SPEED = {
  walk: { light: 4, medium: 5, intense: 6 },
  jog: { light: 7, medium: 8, intense: 9 },
  run: { light: 9.5, medium: 11, intense: 13 }
};
function interpolate(table, x) {
  if (x <= table[0][0]) return table[0][1] * (x / table[0][0]) ** 0.5;
  for (let i = 1; i < table.length; i++) {
    const [x1, y1] = table[i];
    if (x <= x1) {
      const [x0, y0] = table[i - 1];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
  }
  const [xa, ya] = table[table.length - 2];
  const [xb, yb] = table[table.length - 1];
  return Math.min(23, yb + (yb - ya) / (xb - xa) * (x - xb));
}
function speedKmh(durationMin, distanceKm) {
  if (!distanceKm || distanceKm <= 0 || !durationMin || durationMin <= 0) return null;
  return distanceKm / (durationMin / 60);
}
function formatPace(durationMin, distanceKm) {
  if (!distanceKm || distanceKm <= 0 || !durationMin) return null;
  const pace = durationMin / distanceKm;
  const m = Math.floor(pace);
  const s = Math.round((pace - m) * 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, "0")}`;
}
function cardioMet(activity, intensity, durationMin, distanceKm) {
  if (activity === "ems") return EMS_MET[intensity];
  if (activity === "bike") {
    const v = speedKmh(durationMin, distanceKm);
    return v === null ? catalogMet("bike", intensity) : BIKE_STEPS.find(([max]) => v < max)?.[1] ?? 15.8;
  }
  if (!isSpeedBased(activity)) return catalogMet(activity, intensity);
  const speed = speedKmh(durationMin, distanceKm) ?? DEFAULT_SPEED[activity][intensity];
  return speed >= 7.5 && activity === "walk" ? interpolate(RUN_TABLE, speed) : activity !== "walk" && speed < 6.4 ? interpolate(WALK_TABLE, speed) : interpolate(activity === "walk" ? WALK_TABLE : RUN_TABLE, speed);
}
function countedMet(activity, intensity, durationMin, distanceKm) {
  const met = cardioMet(activity, intensity, durationMin, distanceKm);
  return isNetActivity(activity) ? Math.max(0, met - 1) : met;
}
function cardioKcal(s, weightKg) {
  if (!(s.duration_min > 0) || !(weightKg > 0)) return 0;
  return Math.round(countedMet(s.activity, s.intensity, s.duration_min, s.distance_km) * weightKg * (s.duration_min / 60));
}
var kcalPer30Min = (activity, weightKg) => cardioKcal({ activity, intensity: "medium", duration_min: 30, distance_km: null }, weightKg);
function cardioSummary(sessions, from, to) {
  const out = { sessions: 0, minutes: 0, km: 0, kcal: 0, byActivity: {} };
  for (const s of sessions) {
    if (s.deleted || s.date < from || s.date > to) continue;
    out.sessions++;
    out.minutes += s.duration_min;
    out.km += s.distance_km ?? 0;
    out.kcal += s.kcal;
    out.byActivity[s.activity] = (out.byActivity[s.activity] ?? 0) + 1;
  }
  out.km = Math.round(out.km * 10) / 10;
  return out;
}
function burnedOn(date, sessions) {
  return sessions.reduce((a, s) => !s.deleted && s.date === date ? a + s.kcal : a, 0);
}
function withExerciseCalories(profile, burnedKcal) {
  if (!profile.add_exercise_calories || burnedKcal <= 0) return profile;
  return { ...profile, calorie_target: profile.calorie_target + burnedKcal, carbs_target_g: Math.round(profile.carbs_target_g + burnedKcal / 4) };
}

// src/coach/report.ts
var avg2 = (xs) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
var r0 = (n) => n === null ? null : Math.round(n);
var r12 = (n) => n === null ? null : Math.round(n * 10) / 10;
function exerciseName(id, custom) {
  return EXERCISE_MAP[id]?.name ?? custom?.(id)?.name ?? "\xDCbung";
}
function buildWeeklyReport(data, weekStartDate, opts = {}) {
  const p = data.profile;
  const ws = startOfWeek(weekStartDate);
  const we = endOfWeek(ws);
  const prevWs = addDays(ws, -7);
  const prevWe = addDays(ws, -1);
  const lookup = (id) => EXERCISE_MAP[id] ?? opts.lookup?.(id);
  const name = (id) => exerciseName(id, opts.lookup);
  const sc = strengthChange(data.sessions, data.sets, { from: ws, to: we }, { from: addDays(ws, -28), to: prevWe });
  const { events } = computePersonalRecords(data.sessions, data.sets);
  const prsThisWeek = events.filter((e) => e.date >= ws && e.date <= we);
  const bestPr = /* @__PURE__ */ new Map();
  for (const e of prsThisWeek) {
    const k = `${e.exercise_id}:${e.type}`;
    if (!bestPr.has(k) || bestPr.get(k).value < e.value) bestPr.set(k, e);
  }
  const weekSessionIds = new Set(data.sessions.filter((x) => x.status === "completed" && !x.deleted && x.date >= ws && x.date <= we).map((x) => x.id));
  const trainedThisWeek = new Set(data.sets.filter((s) => isWorkingSet(s) && weekSessionIds.has(s.session_id)).map((s) => s.exercise_id));
  const plateaus = [...trainedThisWeek].filter((id) => detectPlateau(exerciseHistory(id, data.sessions, data.sets).filter((h) => h.date <= we))).map(name);
  const done = data.sessions.filter((s) => !s.deleted && s.status === "completed" && s.date >= ws && s.date <= we);
  const cardioWeek = (data.cardio ?? []).filter((c) => !c.deleted && c.date >= ws && c.date <= we);
  const cardioTrainings = cardioWeek.filter((c) => countsAsTraining(c.activity)).length;
  const cs = cardioSummary(cardioWeek, ws, we);
  const schedule = {
    type: p.schedule_type,
    weekdays: p.training_weekdays,
    perWeek: p.training_days_per_week
  };
  const activeDays = dateRange(ws, we).filter((d) => !data.pauses.some((x) => !x.deleted && d >= x.start_date && d <= x.end_date));
  const planned = weeklyQuota(schedule, activeDays);
  const acts = buildDailyActivities(data, prevWs, we);
  const cur = acts.filter((a) => a.date >= ws);
  const volume = (from, to) => {
    const ids = new Set(data.sessions.filter((s) => !s.deleted && s.status === "completed" && s.date >= from && s.date <= to).map((s) => s.id));
    return Math.round(data.sets.filter((s) => isWorkingSet(s) && ids.has(s.session_id)).reduce((a, s) => a + s.weight_kg * s.reps, 0));
  };
  const spm = setsPerMuscle(data.sets, data.sessions, lookup, ws, we);
  const spmLabeled = {};
  for (const [m, v] of Object.entries(spm)) spmLabeled[MUSCLE_LABELS_DE[m]] = Math.round((v ?? 0) * 10) / 10;
  const days = dateRange(ws, we).map((d) => dayNutrition(d, data.meals));
  const logged = days.filter((d) => isDayLogged(d, p.calorie_target));
  const entriesWeek = data.meals.filter((m) => !m.deleted && m.date >= ws && m.date <= we);
  const wsum = weightSummary(data.weights, we);
  const stepMap = stepsByDate(data.steps);
  const stepVals = dateRange(ws, we).map((d) => stepMap.get(d)?.steps).filter((x) => typeof x === "number");
  const checks = data.checkins.filter((c) => !c.deleted && c.date >= ws && c.date <= we);
  const stats = {
    weekStart: ws,
    weekEnd: we,
    strength: {
      avgE1rmChangePct: sc.pct,
      improvements: sc.exercises.slice(0, 5).map((e) => ({ exercise: name(e.exercise_id), prev: e.prev, cur: e.cur, pct: e.pct })),
      prs: [...bestPr.values()].map((e) => ({ exercise: name(e.exercise_id), type: e.type, value: e.value, weight_kg: e.weight_kg, reps: e.reps })),
      plateaus
    },
    consistency: {
      workoutsDone: done.length + cardioTrainings,
      workoutsPlanned: planned,
      adherencePct: planned > 0 ? Math.round(Math.min(done.length + cardioTrainings, planned) / planned * 100) : null,
      workingSets: cur.reduce((a, x) => a + x.workingSets, 0),
      volumeKg: volume(ws, we),
      volumePrevKg: volume(prevWs, prevWe),
      setsPerMuscle: spmLabeled,
      cardio: cs.sessions ? { sessions: cs.sessions, minutes: cs.minutes, km: cs.km, kcal: cs.kcal, byActivity: Object.fromEntries(Object.entries(cs.byActivity).map(([k, v]) => [activityLabel(k), v])) } : void 0
    },
    nutrition: {
      daysLogged: logged.length,
      avgKcal: r0(avg2(logged.map((d) => d.totals.kcal))),
      avgProtein: r0(avg2(logged.map((d) => d.totals.protein_g))),
      avgCarbs: r0(avg2(logged.map((d) => d.totals.carbs_g))),
      avgFat: r0(avg2(logged.map((d) => d.totals.fat_g))),
      calorieTarget: p.calorie_target,
      proteinTarget: p.protein_target_g,
      proteinDaysHit: logged.filter((d) => d.totals.protein_g >= p.protein_target_g * 0.95).length,
      avgBalanceKcal: r0(avg2(logged.map((d) => d.totals.kcal - p.calorie_target))),
      estimatedShare: entriesWeek.length ? Math.round(entriesWeek.filter((e) => e.is_estimate).length / entriesWeek.length * 100) / 100 : 0
    },
    weight: {
      avg7: wsum.avg7,
      avgPrev7: wsum.avg7Prev,
      change: wsum.avg7 !== null && wsum.avg7Prev !== null ? Math.round((wsum.avg7 - wsum.avg7Prev) * 100) / 100 : null,
      weeklyRate30: wsum.weeklyRate30,
      plannedWeeklyRate: p.weekly_rate_kg,
      daysLogged: data.weights.filter((w) => !w.deleted && w.date >= ws && w.date <= we).length,
      goalWeight: p.goal_weight_kg
    },
    steps: {
      avg: r0(avg2(stepVals)),
      total: stepVals.reduce((a, b) => a + b, 0),
      daysHit: stepVals.filter((s) => s >= p.step_target).length,
      daysLogged: stepVals.length,
      target: p.step_target
    },
    recovery: {
      avgSleep: r12(avg2(checks.map((c) => c.sleep_hours).filter((x) => typeof x === "number"))),
      avgEnergy: r12(avg2(checks.map((c) => c.energy).filter((x) => typeof x === "number"))),
      checkins: checks.filter((c) => c.day_closed !== false).length
    },
    achievements: [],
    recommendations: []
  };
  const ach = [];
  if (stats.strength.prs.length) ach.push(`${stats.strength.prs.length} neue pers\xF6nliche Rekorde`);
  if (planned > 0 && done.length >= planned) ach.push(`Trainingsplan zu 100 % erf\xFCllt (${done.length}/${planned})`);
  if (stats.nutrition.proteinDaysHit >= 5) ach.push(`Proteinziel an ${stats.nutrition.proteinDaysHit} Tagen erreicht`);
  if (stats.steps.daysHit >= 5) ach.push(`Schrittziel an ${stats.steps.daysHit} Tagen erreicht`);
  if (stats.nutrition.daysLogged >= 6) ach.push(`Ern\xE4hrung an ${stats.nutrition.daysLogged} Tagen getrackt`);
  for (const b of opts.newBadges ?? []) ach.push(`Abzeichen: ${b}`);
  for (const c of opts.challengesCompleted ?? []) ach.push(`Challenge geschafft: ${c}`);
  stats.achievements = ach;
  stats.recommendations = buildRecommendations(stats, data);
  return stats;
}
function buildRecommendations(s, data) {
  const p = data.profile;
  const recs = [];
  if (s.nutrition.daysLogged < 4) {
    recs.push({
      id: "log-more",
      area: "nutrition",
      title: "Ern\xE4hrung an mehr Tagen tracken",
      text: `Diese Woche waren ${s.nutrition.daysLogged} von 7 Tagen vollst\xE4ndig getrackt. Ab 5 Tagen werden Kalorien- und Proteinempfehlungen deutlich genauer. Tipp: Nutze \u201EMahlzeit wiederholen" f\xFCr Standard-Fr\xFChst\xFCcke.`,
      priority: 70 - s.nutrition.daysLogged * 5
    });
  }
  if (s.nutrition.avgProtein !== null && s.nutrition.daysLogged >= 3 && s.nutrition.avgProtein < p.protein_target_g * 0.9) {
    const gap = p.protein_target_g - s.nutrition.avgProtein;
    recs.push({
      id: "protein",
      area: "nutrition",
      title: `Protein um ca. ${Math.round(gap)} g pro Tag erh\xF6hen`,
      text: `\xD8 ${s.nutrition.avgProtein} g statt ${p.protein_target_g} g Protein. Verteile 30\u201340 g auf 3\u20134 Mahlzeiten, z. B. Skyr/Magerquark zum Fr\xFChst\xFCck, eine Portion H\xE4hnchen, Tofu oder Fisch mittags und abends.`,
      priority: 60 + Math.min(30, gap / 2)
    });
  }
  if (s.consistency.adherencePct !== null && s.consistency.adherencePct < 100) {
    recs.push({
      id: "adherence",
      area: "consistency",
      title: "Trainingstermine fest einplanen",
      text: `${s.consistency.workoutsDone} von ${s.consistency.workoutsPlanned} geplanten Einheiten absolviert. Leg f\xFCr n\xE4chste Woche feste Tage und Uhrzeiten fest. Lieber eine k\xFCrzere Einheit als keine.`,
      priority: 55 + (100 - s.consistency.adherencePct) / 4
    });
  }
  const completeness = s.nutrition.daysLogged / 7;
  const adj = adaptiveCalorieAdjustment({
    plannedWeeklyRateKg: p.weekly_rate_kg,
    observedWeeklyRateKg: s.weight.weeklyRate30,
    daysOfData: data.weights.filter((w) => !w.deleted).length >= 10 ? 21 : 0,
    avgLoggedCalories: s.nutrition.avgKcal,
    loggingCompleteness: completeness,
    currentTarget: p.calorie_target
  });
  if (adj) {
    recs.push({
      id: "calories-adjust",
      area: "weight",
      title: `Kalorienziel ${adj.adjustKcal > 0 ? "erh\xF6hen" : "senken"}: ${formatSigned(adj.adjustKcal, 0, "kcal")}`,
      text: adj.reason,
      priority: 58
    });
  } else if (s.weight.daysLogged < 3 && p.weight_tracking_enabled) {
    recs.push({
      id: "weigh-more",
      area: "weight",
      title: "3\u20134\xD7 pro Woche wiegen",
      text: `Diese Woche ${s.weight.daysLogged} Messungen. T\xE4gliche Schwankungen von 0,5\u20131,5 kg sind normal (Wasser, Salz, Kohlenhydrate). Erst mehrere Messungen ergeben einen verl\xE4sslichen 7-Tage-Schnitt.`,
      priority: 35
    });
  }
  for (const ex2 of s.strength.plateaus.slice(0, 1)) {
    recs.push({
      id: `plateau-${ex2}`,
      area: "training",
      title: `Plateau bei ${ex2} l\xF6sen`,
      text: `Dein gesch\xE4tztes 1RM bei ${ex2} stagniert seit mindestens 3 Einheiten. Optionen: eine leichtere Woche (\u221210 %), den Wiederholungsbereich wechseln (z. B. 8\u201312 statt 5\u20138) oder eine Variante einbauen. Pr\xFCfe au\xDFerdem Schlaf und Kalorien.`,
      priority: 50
    });
  }
  if (p.goal === "muscle_gain" || p.goal === "recomposition") {
    const spm = s.consistency.setsPerMuscle;
    const major = [
      ["Brust", spm["Brust"] ?? 0],
      ["R\xFCcken", (spm["Oberer R\xFCcken"] ?? 0) + (spm["Latissimus"] ?? 0)],
      ["Quadrizeps", spm["Quadrizeps"] ?? 0],
      ["Beinbeuger", spm["Beinbeuger"] ?? 0],
      ["Schultern", spm["Schultern"] ?? 0]
    ];
    const low = major.filter(([, v]) => v < 6).sort((a, b) => a[1] - b[1]);
    if (s.consistency.workoutsDone >= 2 && low.length) {
      const [m, v] = low[0];
      recs.push({
        id: `volume-${m}`,
        area: "training",
        title: `Mehr Volumen f\xFCr ${m}`,
        text: `${m}: nur ${formatNumberDE(v)} harte S\xE4tze diese Woche. F\xFCr Muskelaufbau sind ca. 10\u201320 S\xE4tze pro Muskelgruppe und Woche ein bew\xE4hrter Richtwert. Erg\xE4nze 2\u20134 S\xE4tze in deinem Plan.`,
        priority: 40 + (6 - v) * 2
      });
    }
  }
  if (s.steps.daysLogged >= 3 && s.steps.avg !== null && s.steps.avg < s.steps.target * 0.85) {
    recs.push({
      id: "steps",
      area: "steps",
      title: `Schritte: +${formatNumberDE(Math.round((s.steps.target - s.steps.avg) / 500) * 500, 0)} pro Tag`,
      text: `\xD8 ${formatNumberDE(s.steps.avg, 0)} Schritte bei einem Ziel von ${formatNumberDE(s.steps.target, 0)}. Ein 15-min\xFCtiger Spaziergang nach dem Essen bringt ca. 1.500\u20132.000 Schritte und hilft der Verdauung.`,
      priority: 38
    });
  }
  if (s.recovery.avgSleep !== null && s.recovery.avgSleep < 7) {
    recs.push({
      id: "sleep",
      area: "recovery",
      title: "Schlaf priorisieren",
      text: `\xD8 ${formatNumberDE(s.recovery.avgSleep)} h Schlaf laut Check-in. 7\u20139 h verbessern Regeneration, Kraftleistung und Hungerregulation. Ein fester Zeitpunkt f\xFCrs Zubettgehen hilft am meisten.`,
      priority: 45
    });
  }
  const main = mostTrainedExercises(data.sets, 1)[0];
  if (main) {
    recs.push({
      id: "keep-going",
      area: "training",
      title: `Weiter progressiv steigern: ${exerciseName(main)}`,
      text: `Halte dich an die Zielvorgaben im Training: erst Wiederholungen bis zum oberen Ende des Bereichs, dann Gewicht erh\xF6hen. Konstanz bringt am meisten.`,
      priority: 10
    });
  }
  if (!recs.length) {
    recs.push({
      id: "start",
      area: "consistency",
      title: "Starte mit deinem ersten Training",
      text: "Sobald du trainierst und Mahlzeiten trackst, erh\xE4ltst du hier individuelle Empfehlungen auf Basis deiner Daten.",
      priority: 1
    });
  }
  const sorted = recs.sort((a, b) => b.priority - a.priority);
  const out = [];
  const perArea = /* @__PURE__ */ new Map();
  for (const r of sorted) {
    const n = perArea.get(r.area) ?? 0;
    if (n >= 2) continue;
    out.push(r);
    perArea.set(r.area, n + 1);
    if (out.length === 3) break;
  }
  return out;
}
function renderWeeklyReportText(s) {
  const sections = [];
  const st = s.strength;
  sections.push({
    heading: "1. Kraftentwicklung",
    body: (st.avgE1rmChangePct !== null ? `Gesch\xE4tztes 1RM im Schnitt ${formatSigned(st.avgE1rmChangePct, 1, "%")} gegen\xFCber den 4 Wochen davor.` : "Noch nicht genug Vergleichsdaten f\xFCr einen Krafttrend.") + (st.prs.length ? ` Neue Rekorde: ${[...new Map(st.prs.map((p) => [p.exercise, p])).values()].slice(0, 4).map((p) => `${p.exercise} (${formatNumberDE(p.weight_kg)} kg \xD7 ${p.reps})`).join(", ")}.` : "") + (st.plateaus.length ? ` Stagnation bei: ${st.plateaus.slice(0, 3).join(", ")}${st.plateaus.length > 3 ? ` und ${st.plateaus.length - 3} weiteren \xDCbungen` : ""}.` : "")
  });
  const c = s.consistency;
  sections.push({
    heading: "2. Trainingskonsistenz",
    body: `${c.workoutsDone} von ${c.workoutsPlanned} geplanten Trainings${c.adherencePct !== null ? ` (${c.adherencePct} %)` : ""}. ${c.workingSets} Arbeitss\xE4tze, Volumen ${formatNumberDE(c.volumeKg, 0)} kg (Vorwoche ${formatNumberDE(c.volumePrevKg, 0)} kg).` + (c.cardio ? ` Aktivit\xE4ten: ${Object.entries(c.cardio.byActivity).map(([k, v]) => `${k} ${v}\xD7`).join(", ")}, ${c.cardio.minutes} min${c.cardio.km ? `, ${formatNumberDE(c.cardio.km)} km` : ""}, ca. ${formatNumberDE(c.cardio.kcal, 0)} kcal.` : "")
  });
  const n = s.nutrition;
  sections.push({
    heading: "3. Ern\xE4hrung & Kalorienbilanz",
    body: n.daysLogged === 0 ? "Diese Woche wurden keine vollst\xE4ndigen Ern\xE4hrungstage erfasst." : `${n.daysLogged} Tage getrackt. \xD8 ${formatNumberDE(n.avgKcal ?? 0, 0)} kcal (Ziel ${formatNumberDE(n.calorieTarget, 0)}, Bilanz ${formatSigned(n.avgBalanceKcal ?? 0, 0, "kcal")}/Tag), \xD8 ${n.avgProtein} g Protein (Ziel ${n.proteinTarget} g, an ${n.proteinDaysHit} Tagen erreicht).${n.estimatedShare > 0.2 ? ` ${Math.round(n.estimatedShare * 100)} % der Eintr\xE4ge sind Sch\xE4tzungen.` : ""}`
  });
  const w = s.weight;
  sections.push({
    heading: "4. Gewichtstrend",
    body: w.avg7 === null ? "Keine Gewichtsdaten in dieser Woche." : `7-Tage-Schnitt ${formatNumberDE(w.avg7, 1)} kg${w.change !== null ? ` (${formatSigned(w.change, 1, "kg")} zur Vorwoche)` : ""}.${w.weeklyRate30 !== null ? ` 30-Tage-Trend: ${formatSigned(w.weeklyRate30, 2, "kg")}/Woche (geplant ${formatSigned(w.plannedWeeklyRate, 2, "kg")}).` : ""}`
  });
  const stp = s.steps;
  sections.push({
    heading: "5. Schritte",
    body: stp.daysLogged === 0 ? "Keine Schrittzahlen eingetragen." : `\xD8 ${formatNumberDE(stp.avg ?? 0, 0)} Schritte/Tag (Ziel ${formatNumberDE(stp.target, 0)}), Ziel an ${stp.daysHit} von ${stp.daysLogged} Tagen erreicht. Gesamt: ${formatNumberDE(stp.total, 0)}.`
  });
  sections.push({
    heading: "6. Erfolge",
    body: s.achievements.length ? s.achievements.map((a) => `\u2022 ${a}`).join("\n") : "Noch keine Erfolge diese Woche."
  });
  sections.push({
    heading: "7. Empfehlungen f\xFCr n\xE4chste Woche",
    body: s.recommendations.map((r, i) => `${i + 1}. ${r.title}: ${r.text}`).join("\n")
  });
  return { title: `Wochenbericht ${s.weekStart.slice(8, 10)}.${s.weekStart.slice(5, 7)}. \u2013 ${s.weekEnd.slice(8, 10)}.${s.weekEnd.slice(5, 7)}.`, sections };
}

// src/coach/context.ts
function buildCoachContext(data, today, lookup, birthYear, todayPlan = null) {
  const p = data.profile;
  const from = addDays(today, -27);
  const acts = buildDailyActivities(data, from, today);
  const todayNut = dayNutrition(today, data.meals);
  const rem = remainingForDay(todayNut.totals, p);
  const logged = acts.filter((a) => a.nutritionLogged);
  const nutDays = logged.map((a) => dayNutrition(a.date, data.meals));
  const avgOf = (xs) => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  const stepsDays = acts.filter((a) => a.steps > 0);
  const ws = weightSummary(data.weights, today);
  const { records } = computePersonalRecords(data.sessions, data.sets);
  const keyIds = mostTrainedExercises(data.sets, 5);
  const key_lifts = keyIds.map((id) => {
    const def = EXERCISE_MAP[id] ?? lookup?.(id);
    const hist = exerciseHistory(id, data.sessions, data.sets, { limit: 8 });
    const sugg = suggestProgression(hist, {
      rep_min: def?.default_rep_min ?? 6,
      rep_max: def?.default_rep_max ?? 10,
      target_sets: Math.max(1, hist[0]?.sets.length ?? 3),
      target_rir: 2,
      increment_kg: def?.increment_kg ?? 2.5,
      is_bodyweight: def?.is_bodyweight ?? false
    });
    const last = hist[0];
    return {
      exercise: def?.name ?? id,
      last_date: last?.date ?? null,
      last_sets: last ? last.sets.map((s) => `${formatNumberDE(s.weight_kg)}\xD7${s.reps}${s.rir !== null ? `@RIR${s.rir}` : ""}`).join(", ") : "",
      best_e1rm: records[id]?.bestE1RM?.value ?? null,
      next_suggestion: `${formatNumberDE(sugg.weight_kg)} kg \xD7 ${sugg.reps.join("/")}`,
      plateau: sugg.plateau
    };
  });
  const gaps = [];
  if (logged.length < 7) gaps.push(`Ern\xE4hrung nur an ${logged.length} der letzten 28 Tage vollst\xE4ndig getrackt`);
  if (ws.daysLogged30 < 4) gaps.push("Zu wenige Gewichtsmessungen f\xFCr einen verl\xE4sslichen Trend");
  if (!data.sessions.some((s) => s.status === "completed" && !s.deleted)) gaps.push("Noch keine abgeschlossenen Trainings");
  if (stepsDays.length < 7) gaps.push("Schrittzahl selten eingetragen");
  const workouts = acts.reduce((a, x) => a + x.workouts, 0);
  return {
    today,
    profile: {
      goal: p.goal,
      experience: p.experience_level,
      sex: p.sex,
      age: birthYear ? Number(today.slice(0, 4)) - birthYear : p.birth_year ? Number(today.slice(0, 4)) - p.birth_year : null,
      height_cm: p.height_cm,
      training_days_per_week: p.training_days_per_week,
      targets: { kcal: p.calorie_target, protein_g: p.protein_target_g, carbs_g: p.carbs_target_g, fat_g: p.fat_target_g, steps: p.step_target },
      planned_weekly_rate_kg: p.weekly_rate_kg,
      goal_weight_kg: p.goal_weight_kg,
      diet_type: p.diet_type,
      allergies: [...p.allergies, ...p.intolerances]
    },
    today_status: {
      kcal_eaten: todayNut.totals.kcal,
      protein_eaten: todayNut.totals.protein_g,
      kcal_remaining: rem.kcal,
      protein_remaining: rem.protein_g,
      workout_done: acts.some((a) => a.date === today && a.workouts > 0),
      cardio_kcal_today: acts.find((a) => a.date === today)?.cardioKcal ?? 0,
      steps: acts.find((a) => a.date === today)?.steps || null
    },
    last_28_days: {
      workouts,
      avg_workouts_per_week: Math.round(workouts / 4 * 10) / 10,
      days_nutrition_logged: logged.length,
      avg_kcal_logged_days: avgOf(nutDays.map((d) => d.totals.kcal)),
      avg_protein_logged_days: avgOf(nutDays.map((d) => d.totals.protein_g)),
      avg_steps: avgOf(stepsDays.map((a) => a.steps)),
      checkins: acts.filter((a) => a.checkin).length
    },
    weight: {
      latest: ws.latest?.weight ?? null,
      latest_date: ws.latest?.date ?? null,
      avg_7d: ws.avg7,
      avg_prev_7d: ws.avg7Prev,
      weekly_rate_30d: ws.weeklyRate30,
      entries_30d: ws.daysLogged30
    },
    cardio_28_days: (() => {
      const c = cardioSummary(data.cardio ?? [], from, today);
      const last = [...data.cardio ?? []].filter((x) => !x.deleted).sort((a, b) => b.date.localeCompare(a.date))[0];
      return {
        sessions: c.sessions,
        minutes: c.minutes,
        km: c.km,
        kcal: c.kcal,
        by_activity: Object.fromEntries(Object.entries(c.byActivity).map(([k, v]) => [activityLabel(k), v])),
        last: last ? `${last.date}: ${activityLabel(last.activity)} ${last.duration_min} min${last.distance_km ? `, ${formatNumberDE(last.distance_km)} km` : ""}${hasLevels(last.activity) && !last.distance_km ? ` (${levelLabel(last.activity, last.intensity)})` : ""}, ${last.kcal} kcal` : null
      };
    })(),
    key_lifts,
    today_plan: todayPlan,
    data_gaps: gaps
  };
}
var COACH_SYSTEM_PROMPT = `Du bist \u201ECoach", der pers\xF6nliche KI-Fitnesscoach in der App Gymbuddy.
Regeln:
- Antworte auf Deutsch, kurz und konkret. Keine Schuldzuweisungen, kein Besch\xE4men.
- Schreibstil: einfache, sachliche S\xE4tze wie ein Trainer im Gespr\xE4ch. Keine Gedankenstriche (\u2013 oder \u2014), keine Emojis, keine Floskeln wie \u201EDu schaffst das!\u201C oder \u201ELass uns loslegen\u201C.
- Nutze AUSSCHLIESSLICH die Fakten aus dem JSON-Block <nutzerdaten>. Erfinde keine Zahlen, Trainings, Mahlzeiten oder Messwerte.
- Wenn Daten fehlen, sage das offen und erkl\xE4re, welche Eingabe helfen w\xFCrde (siehe data_gaps).
- Berechnungen (Durchschnitte, 1RM, Trends, Vorschl\xE4ge) liegen bereits vor. Interpretiere sie, statt neu zu rechnen.
- Gewichts- und Wiederholungsempfehlungen orientieren sich an key_lifts.next_suggestion; weiche nur mit Begr\xFCndung ab.
- Gib keine medizinischen Diagnosen. Bei Schmerzen, Verletzungen, Essst\xF6rungen oder gesundheitlichen Problemen empfiehl \xE4rztlichen Rat.
- Beachte Ern\xE4hrungsform und Allergien des Nutzers bei Lebensmittelvorschl\xE4gen.
- Formatiere mit kurzen Abs\xE4tzen oder Aufz\xE4hlungen, maximal ca. 180 W\xF6rter, au\xDFer der Nutzer fragt nach mehr Details.`;
var WEEKLY_REPORT_PROMPT = `Erstelle aus den Statistiken in <wochenstatistik> einen sachlichen Wochenbericht auf Deutsch.
Struktur (genau diese 7 \xDCberschriften):
1. Kraftentwicklung 2. Trainingskonsistenz 3. Ern\xE4hrung & Kalorienbilanz 4. Gewichtstrend 5. Schritte 6. Erfolge 7. Drei Empfehlungen f\xFCr n\xE4chste Woche
Regeln: Verwende nur die gelieferten Zahlen. Keine neuen Zahlen erfinden. Die drei Empfehlungen basieren auf dem Feld "recommendations" (du darfst sie umformulieren und konkretisieren, aber nicht durch erfundene Fakten ersetzen). Maximal ca. 350 W\xF6rter. Keine Gedankenstriche, keine Emojis, keine Floskeln. Antworte als JSON: {"sections":[{"heading":"...","body":"..."}]}`;
function buildCoachUserMessage(ctx, question) {
  return `<nutzerdaten>
${JSON.stringify(ctx)}
</nutzerdaten>

Frage des Nutzers: ${question}`;
}

// src/coach/offline.ts
function answerOffline(ctx, question) {
  const q = normalize(question);
  const has = (...words) => words.some((w) => q.includes(w));
  const lines = [];
  if (ctx.today_plan && has("heute", "trainier", "workout", "plan") && !has("protein", "kalorie", "gewicht", "schritt")) {
    const tp = ctx.today_plan;
    if (tp.done) return `Dein Training (${tp.name}) ist f\xFCr heute erledigt. Jetzt z\xE4hlen Regeneration, Protein und Schlaf.`;
    lines.push(tp.is_training_day ? `Heute steht **${tp.name}** an:` : `Heute ist laut Plan Ruhetag. Wenn du trotzdem trainieren m\xF6chtest, w\xE4re **${tp.name}** als N\xE4chstes dran:`);
    for (const e of tp.exercises) lines.push(`\u2022 ${e.exercise}: ${e.target}`);
    lines.push("Die Ziele basieren auf deinem letzten Training (Doppelprogression: erst Wiederholungen, dann Gewicht).");
    return lines.join("\n");
  }
  const lift = ctx.key_lifts.find((l) => q.includes(normalize(l.exercise).split(" ")[0]));
  if (lift) {
    lines.push(`**${lift.exercise}**`);
    if (lift.last_date) lines.push(`Zuletzt (${lift.last_date}): ${lift.last_sets}.`);
    if (lift.best_e1rm) lines.push(`Bestes gesch\xE4tztes 1RM: ${formatNumberDE(lift.best_e1rm)} kg.`);
    lines.push(`Vorschlag f\xFCrs n\xE4chste Training: ${lift.next_suggestion}.`);
    if (lift.plateau) lines.push("Seit einigen Einheiten stagniert die Leistung. Eine leichtere Woche oder ein anderer Wiederholungsbereich kann helfen.");
    return lines.join("\n");
  }
  if (has("lauf", "jogg", "renn", "ems", "cardio", "ausdauer", "spazier", "verbrannt", "verbrauch", "aktivit", "sport", "rad", "schwimm", "fussball", "fu\xDFball")) {
    const c = ctx.cardio_28_days;
    if (!c.sessions) return "In den letzten 4 Wochen ist noch keine Aktivit\xE4t eingetragen. Unter Training \u2192 \u201EAktivit\xE4ten & Sport\u201C findest du \xFCber 80 Sportarten und Alltagsaktivit\xE4ten. Den Verbrauch rechnet die App aus.";
    lines.push(`Letzte 4 Wochen: ${c.sessions} Einheiten, ${c.minutes} Minuten${c.km ? `, ${formatNumberDE(c.km)} km` : ""}, ca. ${formatNumberDE(c.kcal, 0)} kcal verbrannt.`);
    const parts = Object.entries(c.by_activity).map(([k, v]) => `${k} ${v}\xD7`);
    if (parts.length) lines.push(`Verteilung: ${parts.join(", ")}.`);
    if (c.last) lines.push(`Zuletzt: ${c.last}.`);
    if (ctx.today_status.cardio_kcal_today) lines.push(`Heute bisher: ${ctx.today_status.cardio_kcal_today} kcal durch Aktivit\xE4t.`);
    lines.push("Die Werte sind Sch\xE4tzungen (MET-Methode nach dem Compendium of Physical Activities, EMS nach Studienwerten). F\xFCr den Verlauf reicht das.");
    return lines.join("\n");
  }
  if (has("protein", "eiweiss")) {
    const t = ctx.today_status;
    lines.push(`Heute: ${formatNumberDE(t.protein_eaten, 0)} g von ${ctx.profile.targets.protein_g} g Protein.`);
    if (t.protein_remaining > 0) lines.push(`Es fehlen noch ${formatNumberDE(t.protein_remaining, 0)} g. ${proteinIdea(t.protein_remaining)}`);
    else lines.push("Ziel erreicht.");
    if (ctx.last_28_days.avg_protein_logged_days !== null)
      lines.push(`\xD8 der letzten 4 Wochen (getrackte Tage): ${ctx.last_28_days.avg_protein_logged_days} g.`);
    return lines.join("\n");
  }
  if (has("kalorie", "kcal", "essen", "ernaehrung", "hunger")) {
    const t = ctx.today_status;
    lines.push(`Heute gegessen: ${formatNumberDE(t.kcal_eaten, 0)} kcal, noch ${formatNumberDE(t.kcal_remaining, 0)} kcal bis zu deinem Ziel von ${formatNumberDE(ctx.profile.targets.kcal, 0)} kcal.`);
    if (ctx.last_28_days.avg_kcal_logged_days !== null)
      lines.push(`\xD8 der getrackten Tage (28 Tage): ${formatNumberDE(ctx.last_28_days.avg_kcal_logged_days, 0)} kcal an ${ctx.last_28_days.days_nutrition_logged} Tagen.`);
    if (has("hunger")) lines.push("Gegen Hunger helfen viel Protein, Gem\xFCse, Ballaststoffe und ausreichend Wasser. Volumenreiche Lebensmittel (Gem\xFCse, Beeren, Kartoffeln) s\xE4ttigen bei wenigen Kalorien.");
    return lines.join("\n");
  }
  if (has("gewicht", "abnehm", "zunehm", "waage", "trend")) {
    const w = ctx.weight;
    if (w.latest === null) return "Ich habe noch keine Gewichtsdaten. Trag dein Gewicht 3\u20134\xD7 pro Woche morgens ein, dann berechne ich deinen Trend.";
    lines.push(`Letzte Messung: ${formatNumberDE(w.latest)} kg (${w.latest_date}).`);
    if (w.avg_7d !== null) lines.push(`7-Tage-Schnitt: ${formatNumberDE(w.avg_7d)} kg${w.avg_prev_7d !== null ? ` (Vorwoche ${formatNumberDE(w.avg_prev_7d)} kg)` : ""}.`);
    if (w.weekly_rate_30d !== null)
      lines.push(`Trend (30 Tage): ${formatSigned(w.weekly_rate_30d, 2, "kg")}/Woche, geplant ${formatSigned(ctx.profile.planned_weekly_rate_kg, 2, "kg")}/Woche.`);
    else lines.push("F\xFCr einen 30-Tage-Trend brauche ich Messungen \xFCber mindestens 2 Wochen.");
    return lines.join("\n");
  }
  if (has("schritt", "laufen", "spazier")) {
    lines.push(`Dein Schrittziel: ${formatNumberDE(ctx.profile.targets.steps, 0)} pro Tag.`);
    if (ctx.last_28_days.avg_steps !== null) lines.push(`\xD8 der letzten 4 Wochen: ${formatNumberDE(ctx.last_28_days.avg_steps, 0)} Schritte.`);
    lines.push("Tipp: 10\u201315 Minuten Spaziergang nach den Mahlzeiten bringen schnell 1.500\u20132.000 Schritte.");
    return lines.join("\n");
  }
  if (has("plateau", "stagn", "fortschritt", "steiger", "training", "gewichte")) {
    if (!ctx.key_lifts.length) return "Sobald du ein paar Trainings geloggt hast, gebe ich dir konkrete Gewichts- und Wiederholungsziele.";
    lines.push("Deine n\xE4chsten Ziele:");
    for (const l of ctx.key_lifts) lines.push(`\u2022 ${l.exercise}: ${l.next_suggestion}${l.plateau ? " (Plateau: Variation oder Deload pr\xFCfen)" : ""}`);
    lines.push(`Trainings in den letzten 4 Wochen: ${ctx.last_28_days.workouts} (\xD8 ${formatNumberDE(ctx.last_28_days.avg_workouts_per_week)}/Woche bei Plan ${ctx.profile.training_days_per_week}).`);
    return lines.join("\n");
  }
  if (has("regeneration", "schlaf", "muede", "erholung", "pause")) {
    return "Regeneration: 7\u20139 h Schlaf, ausreichend Kalorien und Protein sowie 1\u20132 Ruhetage pro Woche. Wenn du dich mehrere Tage schlapp f\xFChlst, plane eine leichtere Woche mit ca. 10 % weniger Gewicht und einem Satz weniger pro \xDCbung.";
  }
  lines.push("Hier dein aktueller Stand:");
  lines.push(`\u2022 Heute: ${formatNumberDE(ctx.today_status.kcal_remaining, 0)} kcal und ${formatNumberDE(Math.max(0, ctx.today_status.protein_remaining), 0)} g Protein offen${ctx.today_status.workout_done ? ", Training erledigt" : ""}.`);
  lines.push(`\u2022 4 Wochen: ${ctx.last_28_days.workouts} Trainings, Ern\xE4hrung an ${ctx.last_28_days.days_nutrition_logged} Tagen getrackt.`);
  if (ctx.data_gaps.length) lines.push(`\u2022 Datenl\xFCcken: ${ctx.data_gaps.join("; ")}.`);
  lines.push('Frag mich z. B. nach Protein, Kalorien, Gewichtstrend, Schritten oder einer \xDCbung wie \u201EBankdr\xFCcken".');
  return lines.join("\n");
}

// src/sync/engine.ts
function shouldApplyRemote(local, remote, localDirty) {
  if (!local) return true;
  if (remote.updated_at > local.updated_at) return true;
  if (remote.updated_at < local.updated_at) return false;
  return !localDirty;
}
function mergeRemoteRows(local, table, rows) {
  const accepted = [];
  for (const r of rows) {
    if (shouldApplyRemote(local.getRow(table, r.id), r, local.isDirty(table, r.id))) accepted.push(r);
  }
  if (accepted.length) local.upsertFromRemote(table, accepted);
  return accepted;
}
var PUSH_BATCH = 200;
var PULL_LIMIT = 500;
async function syncAll(tables, local, remote, now = () => /* @__PURE__ */ new Date(), overlapMs = 3e4, isFatal = (m) => /failed to fetch|network|timeout|disconnected|offline/i.test(m)) {
  const report = { pushed: {}, pulled: {}, errors: [], startedAt: now().toISOString(), finishedAt: "" };
  const fatal = () => report.errors.some((e) => isFatal(e.message));
  for (const table of tables) {
    if (fatal()) break;
    const dirty = local.getDirty(table);
    if (!dirty.length) continue;
    try {
      for (let i = 0; i < dirty.length; i += PUSH_BATCH) {
        const batch = dirty.slice(i, i + PUSH_BATCH).map(stripLocalFields);
        await remote.push(table, batch);
        local.markClean(table, batch);
        report.pushed[table] = (report.pushed[table] ?? 0) + batch.length;
      }
    } catch (e) {
      report.errors.push({ table, phase: "push", message: errorMessage(e) });
    }
  }
  for (const table of tables) {
    if (fatal()) break;
    try {
      const stored = local.getCursor(table);
      let cursor = stored ? new Date(new Date(stored).getTime() - overlapMs).toISOString() : null;
      for (; ; ) {
        const rows = await remote.pull(table, cursor, PULL_LIMIT);
        if (!rows.length) break;
        const accepted = mergeRemoteRows(local, table, rows);
        report.pulled[table] = (report.pulled[table] ?? 0) + accepted.length;
        const last = rows[rows.length - 1].server_updated_at;
        if (last) {
          cursor = last;
          if (!stored || last > stored) local.setCursor(table, last);
        }
        if (rows.length < PULL_LIMIT || !last) break;
      }
    } catch (e) {
      report.errors.push({ table, phase: "pull", message: errorMessage(e) });
    }
  }
  report.finishedAt = now().toISOString();
  return report;
}
function stripLocalFields(row) {
  const out = { ...row };
  for (const k of Object.keys(out)) {
    if (k.startsWith("_") || k.startsWith("local_") || k === "server_updated_at") delete out[k];
  }
  return out;
}
function errorMessage(e) {
  if (e instanceof Error) return e.message;
  if (e && typeof e === "object" && "message" in e) return String(e.message);
  return String(e);
}

// src/training/templates.ts
var SUBSTITUTES = {
  "bench-press": ["db-bench-press", "machine-chest-press", "push-up"],
  "incline-bench-press": ["incline-db-press", "smith-incline-press", "push-up"],
  "incline-db-press": ["incline-bench-press", "push-up"],
  "db-bench-press": ["bench-press", "machine-chest-press", "push-up"],
  squat: ["hack-squat", "leg-press", "goblet-squat", "bulgarian-split-squat"],
  "leg-press": ["hack-squat", "goblet-squat", "bulgarian-split-squat"],
  "barbell-row": ["db-row", "machine-row", "seated-cable-row"],
  "seated-cable-row": ["machine-row", "db-row", "barbell-row"],
  "lat-pulldown": ["pull-up", "chin-up", "db-row"],
  "overhead-press": ["db-shoulder-press", "machine-shoulder-press", "push-up"],
  "db-shoulder-press": ["overhead-press", "machine-shoulder-press"],
  "romanian-deadlift": ["db-romanian-deadlift", "back-extension"],
  "lying-leg-curl": ["seated-leg-curl", "db-romanian-deadlift", "romanian-deadlift"],
  "leg-extension": ["bulgarian-split-squat", "lunge"],
  "cable-fly": ["pec-deck", "db-fly"],
  "lateral-raise": ["cable-lateral-raise", "band-pull-apart"],
  "face-pull": ["reverse-fly", "band-pull-apart"],
  "triceps-pushdown": ["db-triceps-extension", "overhead-triceps-extension", "dips"],
  "db-curl": ["cable-curl", "barbell-curl"],
  "hammer-curl": ["db-curl", "cable-curl"],
  "standing-calf-raise": ["seated-calf-raise"],
  "hip-thrust": ["kb-swing", "db-romanian-deadlift"],
  "cable-crunch": ["hanging-leg-raise", "plank"]
};
function available(id, equipment) {
  const e = EXERCISE_MAP[id];
  if (!e) return false;
  if (e.equipment === "bodyweight") return true;
  if (e.equipment === "smith") return equipment.includes("smith") || equipment.includes("machine");
  return equipment.includes(e.equipment);
}
function resolveExercise(id, equipment) {
  if (available(id, equipment)) return id;
  for (const alt of SUBSTITUTES[id] ?? []) if (available(alt, equipment)) return alt;
  return null;
}
var DAYS = {
  fullA: { name: "Ganzk\xF6rper A", slots: [["squat", 3], ["bench-press", 3], ["barbell-row", 3], ["romanian-deadlift", 2], ["lateral-raise", 2], ["db-curl", 2]] },
  fullB: { name: "Ganzk\xF6rper B", slots: [["leg-press", 3], ["overhead-press", 3], ["lat-pulldown", 3], ["lying-leg-curl", 2], ["incline-db-press", 2], ["triceps-pushdown", 2]] },
  fullC: { name: "Ganzk\xF6rper C", slots: [["romanian-deadlift", 3], ["incline-bench-press", 3], ["seated-cable-row", 3], ["bulgarian-split-squat", 2], ["face-pull", 2], ["hammer-curl", 2]] },
  upperA: { name: "Oberk\xF6rper A", slots: [["bench-press", 3], ["barbell-row", 3], ["overhead-press", 2], ["lat-pulldown", 3], ["lateral-raise", 3], ["triceps-pushdown", 2], ["db-curl", 2]] },
  lowerA: { name: "Unterk\xF6rper A", slots: [["squat", 3], ["romanian-deadlift", 3], ["leg-extension", 2], ["lying-leg-curl", 3], ["standing-calf-raise", 3], ["cable-crunch", 2]] },
  upperB: { name: "Oberk\xF6rper B", slots: [["incline-db-press", 3], ["seated-cable-row", 3], ["db-shoulder-press", 2], ["pull-up", 3], ["cable-fly", 2], ["face-pull", 2], ["hammer-curl", 2]] },
  lowerB: { name: "Unterk\xF6rper B", slots: [["leg-press", 3], ["hip-thrust", 3], ["bulgarian-split-squat", 2], ["seated-leg-curl", 3], ["seated-calf-raise", 3], ["hanging-leg-raise", 2]] },
  push: { name: "Push", slots: [["bench-press", 3], ["incline-db-press", 3], ["overhead-press", 2], ["lateral-raise", 3], ["cable-fly", 2], ["triceps-pushdown", 3]] },
  pull: { name: "Pull", slots: [["barbell-row", 3], ["lat-pulldown", 3], ["seated-cable-row", 2], ["face-pull", 3], ["db-curl", 3], ["hammer-curl", 2]] },
  legs: { name: "Beine", slots: [["squat", 3], ["romanian-deadlift", 3], ["leg-press", 2], ["lying-leg-curl", 3], ["standing-calf-raise", 3], ["cable-crunch", 2]] }
};
var SPLITS = {
  1: { name: "Ganzk\xF6rper 1\xD7", description: "Eine intensive Ganzk\xF6rpereinheit pro Woche.", days: ["fullA"] },
  2: { name: "Ganzk\xF6rper 2\xD7", description: "Zwei Ganzk\xF6rpereinheiten (A/B) pro Woche.", days: ["fullA", "fullB"] },
  3: { name: "Ganzk\xF6rper 3\xD7", description: "Drei Ganzk\xF6rpereinheiten (A/B/C) f\xFCr Einsteiger und Wiedereinsteiger.", days: ["fullA", "fullB", "fullC"] },
  4: { name: "Oberk\xF6rper/Unterk\xF6rper", description: "Klassischer 4er-Split mit hoher Frequenz pro Muskelgruppe.", days: ["upperA", "lowerA", "upperB", "lowerB"] },
  5: { name: "Push/Pull/Beine + OK/UK", description: "F\xFCnf Einheiten: Push, Pull, Beine, Oberk\xF6rper, Unterk\xF6rper.", days: ["push", "pull", "legs", "upperB", "lowerB"] },
  6: { name: "Push/Pull/Beine 2\xD7", description: "Sechs Einheiten f\xFCr Fortgeschrittene.", days: ["push", "pull", "legs", "push", "pull", "legs"] }
};
function generatePlanTemplate(params) {
  const n = Math.max(1, Math.min(6, Math.round(params.daysPerWeek || 3)));
  const split = SPLITS[params.experience === "beginner" && n > 4 ? 4 : n];
  const equipment = params.equipment.length ? params.equipment : ["bodyweight"];
  const counts = /* @__PURE__ */ new Map();
  const days = split.days.map((key) => {
    const d = DAYS[key];
    counts.set(key, (counts.get(key) ?? 0) + 1);
    const suffix = split.days.filter((k) => k === key).length > 1 ? ` ${counts.get(key) === 1 ? "A" : "B"}` : "";
    const used = /* @__PURE__ */ new Set();
    const exercises = [];
    for (const [id, sets] of d.slots) {
      const resolved = resolveExercise(id, equipment);
      if (!resolved || used.has(resolved)) continue;
      used.add(resolved);
      const def = EXERCISE_MAP[resolved];
      const strength = params.goal === "strength" && def.category === "compound";
      exercises.push({
        exercise_id: resolved,
        target_sets: params.experience === "beginner" ? Math.min(sets, 3) : sets,
        rep_min: strength ? 4 : def.default_rep_min,
        rep_max: strength ? 6 : def.default_rep_max,
        target_rir: params.experience === "beginner" ? 3 : 2,
        rest_seconds: def.category === "compound" ? strength ? 180 : 150 : 90
      });
    }
    return { name: `${d.name}${suffix}`, exercises };
  });
  return { name: split.name, description: split.description, days };
}

// src/nutrition/tips.ts
var PROTEIN_SOURCES = {
  omnivore: "Magerquark, Skyr, H\xE4hnchen, Thunfisch oder Eier",
  vegetarian: "Magerquark, Skyr, Eier, Harzer K\xE4se oder Linsen",
  vegan: "Tofu, Tempeh, Seitan, Linsen oder Sojadrink",
  pescetarian: "Skyr, Thunfisch, Lachs, Garnelen oder Eier",
  keto: "Eier, H\xE4hnchen, Lachs, Harzer K\xE4se oder Thunfisch",
  other: "Magerquark, Skyr, H\xFClsenfr\xFCchte oder mageres Fleisch"
};
function nutritionTips(profile, meals, today, nowHour = 12) {
  const tips = [];
  const days = dateRange(addDays(today, -7), addDays(today, -1)).map((d) => dayNutrition(d, meals));
  const logged = days.filter((d) => isDayLogged(d, profile.calorie_target));
  const todayN = dayNutrition(today, meals);
  const sources = PROTEIN_SOURCES[profile.diet_type] ?? PROTEIN_SOURCES.other;
  const avg3 = (xs) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
  if (logged.length < 4) {
    tips.push({
      id: "consistency",
      icon: "\u{1F4D2}",
      title: "Regelm\xE4\xDFig tracken",
      text: `In den letzten 7 Tagen waren ${logged.length} Tage vollst\xE4ndig erfasst. Ab 5 Tagen pro Woche werden deine Auswertungen und Kalorienempfehlungen verl\xE4sslich.`,
      priority: 40
    });
  }
  if (logged.length >= 3) {
    const p = avg3(logged.map((d) => d.totals.protein_g));
    if (p < profile.protein_target_g * 0.85) {
      tips.push({
        id: "protein-avg",
        icon: "\u{1F969}",
        title: `Protein: \xD8 ${formatNumberDE(p, 0)} g von ${profile.protein_target_g} g`,
        text: `Dir fehlen im Schnitt ${formatNumberDE(profile.protein_target_g - p, 0)} g pro Tag. Plane pro Mahlzeit eine Proteinquelle ein, z. B. ${sources}.`,
        priority: 60
      });
    }
    const kcal = avg3(logged.map((d) => d.totals.kcal));
    if (kcal > profile.calorie_target * 1.1) {
      tips.push({
        id: "kcal-high",
        icon: "\u2696\uFE0F",
        title: `\xD8 ${formatNumberDE(kcal, 0)} kcal, \xFCber deinem Ziel`,
        text: `Das sind ca. ${formatNumberDE(kcal - profile.calorie_target, 0)} kcal/Tag mehr als geplant. Kleine Hebel: Getr\xE4nke ohne Zucker, \xD6l abmessen, Snacks vorportionieren.`,
        priority: profile.goal === "fat_loss" ? 55 : 30
      });
    } else if (kcal < profile.calorie_target * 0.8 && profile.goal !== "fat_loss") {
      tips.push({
        id: "kcal-low",
        icon: "\u{1F35A}",
        title: `\xD8 ${formatNumberDE(kcal, 0)} kcal, deutlich unter deinem Ziel`,
        text: "F\xFCr Muskelaufbau und Leistung brauchst du genug Energie. Erg\xE4nze kalorienreiche, einfache Snacks wie Haferflocken mit Milch, N\xFCsse oder Bananen.",
        priority: 50
      });
    }
    const fiber = avg3(logged.map((d) => d.totals.fiber_g));
    if (fiber < 25) {
      tips.push({
        id: "fiber",
        icon: "\u{1F966}",
        title: `Ballaststoffe: \xD8 ${formatNumberDE(fiber, 0)} g`,
        text: "Empfohlen sind mindestens 30 g t\xE4glich. Gem\xFCse, Vollkornbrot, Haferflocken und H\xFClsenfr\xFCchte s\xE4ttigen gut und helfen der Verdauung.",
        priority: 25
      });
    }
    const breakfastProtein = avg3(logged.map((d) => d.byMeal.breakfast.protein_g));
    if (breakfastProtein < 20 && p < profile.protein_target_g * 0.95) {
      tips.push({
        id: "breakfast-protein",
        icon: "\u{1F963}",
        title: "Proteinreiches Fr\xFChst\xFCck",
        text: `Dein Fr\xFChst\xFCck liefert im Schnitt ${formatNumberDE(breakfastProtein, 0)} g Protein. Mit 25\u201330 g am Morgen (z. B. Skyr mit Haferflocken) wird das Tagesziel leichter.`,
        priority: 35
      });
    }
  }
  const estimated = meals.filter((m) => !m.deleted && m.date >= addDays(today, -7) && m.date <= today);
  const estShare = estimated.length ? estimated.filter((m) => m.is_estimate).length / estimated.length : 0;
  if (estimated.length >= 5 && estShare > 0.3) {
    tips.push({
      id: "estimates",
      icon: "\u{1F50D}",
      title: `${Math.round(estShare * 100)} % deiner Eintr\xE4ge sind Sch\xE4tzungen`,
      text: "Wo m\xF6glich: Barcode scannen oder abwiegen. F\xFCr Gerichte kannst du eigene Rezepte anlegen. Das macht die Werte genauer.",
      priority: 20
    });
  }
  const remainingProtein = profile.protein_target_g - todayN.totals.protein_g;
  if (nowHour >= 16 && todayN.entries > 0 && remainingProtein >= 30) {
    tips.push({
      id: "protein-today",
      icon: "\u23F1\uFE0F",
      title: `Heute noch ${formatNumberDE(remainingProtein, 0)} g Protein offen`,
      text: `F\xFCr den Rest des Tages: ${sources}.`,
      priority: 65
    });
  }
  return tips.sort((a, b) => b.priority - a.priority).slice(0, 3);
}

// src/dev/demo.ts
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let t = a;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var START_WEIGHTS = {
  "bench-press": 70,
  "barbell-row": 60,
  "overhead-press": 40,
  "lat-pulldown": 55,
  "lateral-raise": 8,
  "triceps-pushdown": 25,
  "db-curl": 12,
  squat: 85,
  "romanian-deadlift": 70,
  "leg-extension": 45,
  "lying-leg-curl": 35,
  "standing-calf-raise": 60,
  "cable-crunch": 30,
  "incline-db-press": 24,
  "seated-cable-row": 55,
  "db-shoulder-press": 20,
  "pull-up": 0,
  "cable-fly": 15,
  "face-pull": 20,
  "hammer-curl": 12,
  "leg-press": 140,
  "hip-thrust": 80,
  "bulgarian-split-squat": 14,
  "seated-leg-curl": 35,
  "seated-calf-raise": 40,
  "hanging-leg-raise": 0
};
var MEALS = {
  breakfast: [
    [["builtin:haferflocken", 70], ["builtin:milch-15", 250], ["builtin:banane", 120]],
    [["builtin:skyr", 250], ["builtin:beeren-tk", 100], ["builtin:haferflocken", 40]],
    [["builtin:vollkornbrot", 100], ["builtin:ei", 110], ["builtin:kochschinken", 40]]
  ],
  lunch: [
    [["builtin:reis-gekocht", 250], ["builtin:haehnchenbrust-gegart", 180], ["builtin:brokkoli", 200]],
    [["builtin:nudeln-gekocht", 300], ["builtin:rinderhack-mager", 150], ["builtin:tomate", 150]],
    [["builtin:kartoffeln", 300], ["builtin:lachs", 150], ["builtin:gemuesemischung", 200]]
  ],
  dinner: [
    [["builtin:vollkornbrot", 100], ["builtin:huettenkaese", 200], ["builtin:gurke", 150]],
    [["builtin:wrap", 124], ["builtin:putenbrust", 150], ["builtin:paprika", 150], ["builtin:mozzarella-light", 60]],
    [["builtin:magerquark", 250], ["builtin:whey", 30], ["builtin:heidelbeeren", 125]]
  ],
  snack: [[["builtin:whey", 30], ["builtin:apfel", 150]], [["builtin:proteinriegel", 60]], [["builtin:skyr", 450]], [["builtin:magerquark", 250], ["builtin:mandeln", 20]]]
};
function generateDemoData(opts) {
  const rnd = prng(opts.seed ?? 42);
  const weeks = opts.weeks ?? 12;
  const start = addDays(opts.today, -weeks * 7 + 1);
  const uid = () => {
    const h = Array.from({ length: 32 }, () => Math.floor(rnd() * 16).toString(16)).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${"89ab"[Math.floor(rnd() * 4)]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
  };
  const ts = (date, hour, min = 0) => `${date}T${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:00.000Z`;
  const base = (date, hour = 8) => ({ id: uid(), user_id: opts.userId, created_at: ts(date, hour), updated_at: ts(date, hour), deleted: false });
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const noise = (sd) => (rnd() + rnd() + rnd() - 1.5) * sd * 1.2;
  const startWeight = 88;
  const t = calculateTargets({ sex: "male", age: 32, height_cm: 182, weight_kg: startWeight, activity_level: "moderate", training_days_per_week: 4, goal: "fat_loss" });
  const profile = {
    ...base(start),
    id: opts.userId,
    display_name: "Demo",
    birth_year: Number(opts.today.slice(0, 4)) - 32,
    sex: "male",
    height_cm: 182,
    start_weight_kg: startWeight,
    goal_weight_kg: 82,
    experience_level: "intermediate",
    training_years: 3,
    goal: "fat_loss",
    activity_level: "moderate",
    schedule_type: "fixed_days",
    training_days_per_week: 4,
    training_weekdays: [0, 1, 3, 4],
    preferred_workout_time: "18:00",
    equipment: ["barbell", "dumbbell", "machine", "cable", "bodyweight"],
    diet_type: "omnivore",
    allergies: [],
    intolerances: [],
    targets_mode: "auto",
    calorie_target: t.calorie_target,
    protein_target_g: t.protein_target_g,
    carbs_target_g: t.carbs_target_g,
    fat_target_g: t.fat_target_g,
    fiber_target_g: t.fiber_target_g,
    step_target: 1e4,
    weekly_rate_kg: t.weekly_rate_kg,
    weight_tracking_enabled: true,
    onboarding_completed: true
  };
  const tpl = generatePlanTemplate({ daysPerWeek: 4, equipment: profile.equipment, goal: "fat_loss", experience: "intermediate" });
  const plan = { ...base(start), name: tpl.name, description: tpl.description, is_active: true, sort_order: 0 };
  const days = [];
  const pex = [];
  tpl.days.forEach((d, i) => {
    const day = { ...base(start), plan_id: plan.id, name: d.name, weekday: profile.training_weekdays[i], sort_order: i };
    days.push(day);
    d.exercises.forEach((e, j) => pex.push({ ...base(start), plan_day_id: day.id, exercise_id: e.exercise_id, sort_order: j, target_sets: e.target_sets, rep_min: e.rep_min, rep_max: e.rep_max, target_rir: e.target_rir, rest_seconds: e.rest_seconds, increment_kg: null, notes: null }));
  });
  const sessions = [];
  const sets = [];
  const history = /* @__PURE__ */ new Map();
  const meals = [];
  const weights = [];
  const steps = [];
  const checkins = [];
  const measurements = [];
  const cardio = [];
  let trueWeight = startWeight;
  for (const date of dateRange(start, opts.today)) {
    const wd = weekdayIndex(date);
    const isToday = date === opts.today;
    trueWeight += -0.055 + noise(0.02);
    if (rnd() < 0.85) weights.push({ ...base(date, 7), date, weight_kg: Math.round((trueWeight + noise(0.5)) * 10) / 10, body_fat_pct: wd === 0 ? Math.round((22 - (startWeight - trueWeight) * 0.6 + noise(0.4)) * 10) / 10 : null, source: "manual", note: null });
    const dayIdx = profile.training_weekdays.indexOf(wd);
    if (dayIdx >= 0 && !isToday && rnd() < 0.9) {
      const day = days[dayIdx];
      const startMin = 17 * 60 + Math.floor(rnd() * 120);
      const session = {
        ...base(date, 17),
        plan_day_id: day.id,
        name: day.name,
        date,
        started_at: ts(date, Math.floor(startMin / 60), startMin % 60),
        ended_at: ts(date, Math.floor((startMin + 65) / 60), (startMin + 65) % 60),
        status: "completed",
        paused_at: null,
        paused_seconds: 0,
        notes: null
      };
      sessions.push(session);
      pex.filter((p) => p.plan_day_id === day.id).forEach((p, order) => {
        const def = EXERCISE_MAP[p.exercise_id];
        const hist = history.get(p.exercise_id) ?? [];
        const sugg = suggestProgression(hist, { rep_min: p.rep_min, rep_max: p.rep_max, target_sets: p.target_sets, target_rir: p.target_rir, increment_kg: def.increment_kg, is_bodyweight: def.is_bodyweight });
        const weight = sugg.kind === "first_time" ? START_WEIGHTS[p.exercise_id] ?? 20 : sugg.weight_kg;
        const performed = Array.from({ length: p.target_sets }, (_, i) => {
          const target = sugg.reps[i] ?? p.rep_min + 2;
          const reps = Math.max(1, Math.min(p.rep_max + 1, target + (rnd() < 0.7 ? 0 : rnd() < 0.6 ? 1 : -1) - (i === p.target_sets - 1 && rnd() < 0.3 ? 1 : 0)));
          return { weight_kg: weight, reps, rir: Math.max(0, Math.min(4, Math.round(p.target_rir + noise(0.8)))), rpe: null, set_type: "working" };
        });
        history.set(p.exercise_id, [{ date, sets: performed }, ...hist]);
        performed.forEach(
          (s, i) => sets.push({ ...base(date, 18), session_id: session.id, exercise_id: p.exercise_id, exercise_order: order, set_index: i, set_type: "working", weight_kg: s.weight_kg, reps: s.reps, rir: s.rir, rpe: null, completed: true, completed_at: ts(date, 18), rest_seconds: p.rest_seconds, target_weight_kg: sugg.weight_kg, target_reps: sugg.reps[i] ?? null })
        );
      });
    }
    if (rnd() < 0.88) {
      const mealsToday = isToday ? ["breakfast", "lunch"] : ["breakfast", "lunch", "dinner", ...rnd() < 0.7 ? ["snack"] : []];
      for (const m of mealsToday) {
        for (const [ref, grams] of pick(MEALS[m])) {
          const food = FOOD_MAP[ref];
          if (!food) continue;
          const g = Math.round(grams * (0.85 + rnd() * 0.3));
          const n = nutrientsForAmount(food, g);
          const hour = m === "breakfast" ? 7 : m === "lunch" ? 12 : m === "dinner" ? 19 : 16;
          meals.push({ ...base(date, hour), date, meal: m, food_ref: ref, name: food.name, brand: null, amount_g: g, serving_label: null, kcal: n.kcal, protein_g: n.protein_g, carbs_g: n.carbs_g, fat_g: n.fat_g, fiber_g: n.fiber_g, source: "builtin", is_estimate: food.is_estimate, estimate_note: null, logged_at: ts(date, hour) });
        }
      }
    }
    if (!isToday) {
      steps.push({ ...base(date, 21), date, steps: Math.round(Math.max(2500, 9e3 + noise(2500) + (wd >= 5 ? 1500 : 0))), source: "manual" });
      if (rnd() < 0.75) checkins.push({ ...base(date, 21), date, mood: Math.max(1, Math.min(5, Math.round(3.8 + noise(0.8)))), energy: Math.max(1, Math.min(5, Math.round(3.5 + noise(0.9)))), sleep_hours: Math.round((7 + noise(0.8)) * 2) / 2, note: null, day_closed: true, completed_at: ts(date, 21) });
    }
    if (!isToday && (wd === 2 || wd === 5 || wd === 6 && rnd() < 0.5)) {
      const activity = wd === 2 ? "ems" : wd === 5 ? "jog" : "walk";
      const duration_min = activity === "ems" ? 20 : activity === "jog" ? Math.round(30 + rnd() * 12) : Math.round(40 + rnd() * 30);
      const distance_km = activity === "ems" ? null : Math.round(duration_min / 60 * (activity === "jog" ? 8.6 + noise(0.5) : 5 + noise(0.3)) * 10) / 10;
      const intensity = activity === "ems" ? rnd() < 0.6 ? "intense" : "medium" : "medium";
      const row = { activity, duration_min, distance_km, intensity };
      cardio.push({ ...base(date, activity === "ems" ? 18 : 9), date, ...row, kcal: cardioKcal(row, trueWeight), kcal_manual: false, note: null });
    }
    if (wd === 6) {
      const lost = startWeight - trueWeight;
      measurements.push({ ...base(date, 9), date, waist_cm: Math.round((94 - lost * 0.9 + noise(0.4)) * 10) / 10, chest_cm: Math.round((106 - lost * 0.3 + noise(0.4)) * 10) / 10, hips_cm: Math.round((102 - lost * 0.4 + noise(0.4)) * 10) / 10, arm_cm: Math.round((37 + noise(0.2)) * 10) / 10, thigh_cm: Math.round((60 - lost * 0.2 + noise(0.3)) * 10) / 10, neck_cm: 40, note: null });
    }
  }
  return {
    athlete_profiles: [profile],
    workout_plans: [plan],
    plan_days: days,
    plan_exercises: pex,
    workout_sessions: sessions,
    workout_sets: sets,
    meal_entries: meals,
    weight_entries: weights,
    step_entries: steps,
    daily_checkins: checkins,
    body_measurements: measurements,
    cardio_sessions: cardio
  };
}

// src/ai/gemini.ts
var GEMINI_API_BASE = "https://generativelanguage.googleapis.com";
var GEMINI_TEXT_MODEL = "gemini-flash-lite-latest";
var GEMINI_VISION_MODEL = "gemini-flash-latest";
var GEMINI_FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
var GeminiError = class extends Error {
  constructor(message, status, code, retryAfterSec = 60, daily = false) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
    this.daily = daily;
  }
};
function secondsUntilDailyReset(now = /* @__PURE__ */ new Date()) {
  const pt = new Date(now.toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
  const next = new Date(pt);
  next.setHours(24, 0, 0, 0);
  return Math.max(60, Math.round((next.getTime() - pt.getTime()) / 1e3) + 60);
}
function rateLimitInfo(details, now = /* @__PURE__ */ new Date()) {
  const text = JSON.stringify(details ?? "");
  if (/PerDay/i.test(text)) return { daily: true, retryAfterSec: secondsUntilDailyReset(now) };
  const m = text.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/);
  return { daily: false, retryAfterSec: m ? Math.ceil(Number(m[1])) : 60 };
}
function toGeminiSchema(s) {
  if (Array.isArray(s)) return s.map(toGeminiSchema);
  if (s && typeof s === "object") {
    const out = {};
    for (const [k, v] of Object.entries(s)) if (k !== "additionalProperties") out[k] = toGeminiSchema(v);
    return out;
  }
  return s;
}
async function timedFetch(f, url, init, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await f(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}
var BLOCK_REASONS = ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII", "IMAGE_SAFETY", "RECITATION"];
async function geminiGenerate(key, p, cfg = {}) {
  const f = cfg.fetchImpl ?? fetch;
  const generationConfig = { temperature: p.temperature ?? 0.4, maxOutputTokens: p.maxOutputTokens ?? 4096 };
  if (p.jsonSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseJsonSchema = toGeminiSchema(p.jsonSchema);
  }
  let res;
  try {
    res = await timedFetch(
      f,
      `${cfg.base ?? GEMINI_API_BASE}/v1beta/models/${encodeURIComponent(p.model)}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: p.system }] }, contents: p.contents, generationConfig })
      },
      p.timeoutMs ?? 45e3
    );
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") throw new GeminiError("Die Google-KI hat zu lange gebraucht. Bitte erneut versuchen.", 504, "timeout");
    throw new GeminiError(`Keine Verbindung zur Google-KI. Bist du online? (${e instanceof Error ? e.message || e.name : "Netzwerk"})`, 502, "unavailable");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body.error?.message ?? res.statusText;
    if (res.status === 429) {
      const info = rateLimitInfo(body.error?.details);
      throw new GeminiError(
        info.daily ? "Das kostenlose KI-Tageskontingent ist aufgebraucht. Die KI pausiert bis morgen." : "Das KI-Kontingent ist gerade ausgesch\xF6pft. Bitte in einer Minute erneut versuchen.",
        429,
        "rate_limited",
        info.retryAfterSec,
        info.daily
      );
    }
    if (res.status === 401 || res.status === 403 || /API key/i.test(msg)) throw new GeminiError("Der Gemini-Schl\xFCssel ist ung\xFCltig.", 503, "bad_key");
    if (res.status === 400) throw new GeminiError(`Ung\xFCltige KI-Anfrage: ${msg}`, 400, "bad_request");
    if (res.status === 404) throw new GeminiError(`KI-Modell ${p.model} ist bei Google nicht verf\xFCgbar.`, 502, "not_found");
    if (res.status >= 500) throw new GeminiError(`Die Google-KI ist gerade \xFCberlastet (hohe Nachfrage). Bitte in ein paar Minuten erneut versuchen. (${res.status})`, 503, "overloaded");
    throw new GeminiError(`KI-Dienst nicht erreichbar (${res.status}: ${msg}).`, 502, "unavailable");
  }
  const used = body.modelVersion ?? p.model;
  if (body.promptFeedback?.blockReason) return { text: null, model: used, blocked: true };
  const cand = body.candidates?.[0];
  if (BLOCK_REASONS.includes(cand?.finishReason ?? "")) return { text: null, model: used, blocked: true };
  const text = (cand?.content?.parts ?? []).filter((x) => !x.thought && typeof x.text === "string").map((x) => x.text).join("").trim();
  return { text: text || null, model: used, blocked: false };
}
function normalizeGeminiKey(raw) {
  return raw.replace(/[\s\u200B-\u200D\uFEFF"'„“”‚‘’`]/g, "");
}
function looksLikeGeminiKey(key) {
  return /^[A-Za-z0-9._~+/=-]{20,300}$/.test(key);
}
async function geminiCheckKey(key, cfg = {}) {
  const f = cfg.fetchImpl ?? fetch;
  try {
    const res = await timedFetch(f, `${cfg.base ?? GEMINI_API_BASE}/v1beta/models?pageSize=1`, { headers: { "x-goog-api-key": key } }, 15e3);
    if (res.ok || res.status === 429) return { result: "ok" };
    const body = await res.json().catch(() => ({}));
    const message = body.error?.message?.slice(0, 300);
    if ([400, 401, 403].includes(res.status)) return { result: "invalid", message };
    return { result: "unavailable", message: message ?? `HTTP ${res.status}` };
  } catch (e) {
    return { result: "unavailable", message: e instanceof Error ? e.message : String(e) };
  }
}
async function geminiValidateKey(key, cfg = {}) {
  return (await geminiCheckKey(key, cfg)).result;
}
async function geminiGuarded(key, models, p, store, cfg = {}, opts = {}) {
  const delays = cfg.retryDelaysMs ?? [1e3, 2500];
  let last = null;
  for (const model of [...new Set(models)]) {
    if (await store.isBlocked(model)) {
      if (opts.quotaFallback === false) break;
      continue;
    }
    for (let attempt = 0; ; attempt++) {
      try {
        return await geminiGenerate(key, { ...p, model }, cfg);
      } catch (e) {
        if (!(e instanceof GeminiError)) throw e;
        if (e.code === "rate_limited") {
          await store.block(model, e.retryAfterSec, e.daily ? "daily quota" : "rate limit");
          if (opts.quotaFallback === false) throw e;
        } else if (e.code === "overloaded" && attempt < delays.length) {
          await new Promise((r) => setTimeout(r, delays[attempt]));
          continue;
        } else if (e.code !== "overloaded" && e.code !== "timeout" && e.code !== "not_found") {
          throw e;
        }
        if (!last || last.code === "rate_limited") last = e;
        break;
      }
    }
  }
  throw last ?? new GeminiError("Das kostenlose KI-Kontingent ist aufgebraucht. Die KI pausiert vor\xFCbergehend.", 429, "rate_limited", 60, true);
}
function describeGeminiError(e) {
  if (e instanceof GeminiError) return { status: e.status, message: e.message };
  if (e instanceof SyntaxError) return { status: 502, message: "Die KI-Antwort war unvollst\xE4ndig." };
  return { status: 500, message: e instanceof Error ? e.message : String(e) };
}

// src/nutrition/fridge.ts
var PANTRY_CHOICES = Object.entries({
  olivenoel: "Oliven\xF6l",
  rapsoel: "Raps\xF6l",
  reis: "Reis",
  nudeln: "Nudeln",
  kartoffeln: "Kartoffeln",
  haferflocken: "Haferflocken",
  vollkornbrot: "Vollkornbrot",
  ei: "Eier",
  zwiebel: "Zwiebeln",
  "linsen-rot": "Rote Linsen",
  kichererbsen: "Kichererbsen",
  kidneybohnen: "Kidneybohnen",
  "thunfisch-dose": "Thunfisch",
  gemuesemischung: "TK-Gem\xFCse",
  "beeren-tk": "TK-Beeren",
  honig: "Honig",
  whey: "Whey",
  "protein-vegan": "Veganes Protein"
}).map(([value, label]) => ({ value, label }));
var PANTRY_DEFAULT = ["olivenoel", "reis", "nudeln"];
function withPantry(stock, pantry) {
  const always = pantry.map((s) => FOOD_MAP[`builtin:${s}`]).filter((f) => !!f);
  const refs = new Set(always.map((f) => f.ref));
  return [...stock.filter((s) => !refs.has(s.food.ref)), ...always.map((food) => ({ food, grams: null }))];
}
function takeFromStock(stock, used) {
  return stock.flatMap((s) => {
    const g = used.filter((u) => u.food.ref === s.food.ref).reduce((n, u) => n + u.grams, 0);
    if (!g || s.grams === null) return [s];
    const left = s.grams - g;
    return left > s.grams * 0.1 ? [{ ...s, grams: Math.round(left) }] : [];
  });
}
var keyOf = (name) => normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
var stockKey = (f) => f.ref.startsWith("builtin:") ? f.ref.slice(8) : keyOf(f.name);
var BY_NAME = new Map(FOODS.map((f) => [keyOf(f.name.replace(/\s*\([^)]*\)/g, "")), f]));
var num2 = (v, max) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : null;
var str = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
function estimatedFood(name, o) {
  const p = num2(o.protein_100, 100);
  const c = num2(o.carbs_100, 100);
  const f = num2(o.fat_100, 100);
  let kcal = num2(o.kcal_100, 900);
  if (kcal === null || p === null || c === null || f === null || p + c + f > 105) return null;
  const calc = 4 * p + 4 * c + 9 * f;
  if (Math.abs(calc - kcal) > Math.max(40, calc * 0.35)) kcal = calc;
  const diet = ["vegan", "vegetarian", "fish"].includes(String(o.diet)) ? String(o.diet) : "meat";
  const allergens = Array.isArray(o.allergens) ? o.allergens.map(String).filter((a) => a in ALLERGEN_LABELS_DE) : [];
  return {
    ref: `ai:${keyOf(name)}`,
    name,
    brand: null,
    barcode: null,
    category: "KI-Sch\xE4tzung",
    kcal_100: Math.round(kcal),
    protein_100: p,
    carbs_100: c,
    fat_100: f,
    fiber_100: null,
    sugar_100: null,
    salt_100: null,
    servings: [],
    source: "ai",
    is_estimate: true,
    tags: [diet, ...new Set(allergens)]
  };
}
var MEALS2 = ["breakfast", "lunch", "dinner", "snack"];
function sanitizeFridge(raw, known = []) {
  const refs = new Map(known.map((f) => [stockKey(f), f.ref]));
  const stock = [];
  for (const o of (Array.isArray(raw.foods) ? raw.foods : []).slice(0, 60)) {
    const name = str(o?.name, 80);
    const key = str(o?.key, 80);
    if (!name && !key) continue;
    const food = FOOD_MAP[`builtin:${key}`] ?? BY_NAME.get(keyOf(name)) ?? (keyOf(name) ? estimatedFood(name, o) : null);
    if (!food) continue;
    if (key) refs.set(key, food.ref);
    const g = num2(o.grams, 1e4);
    const grams = g ? Math.round(g) : null;
    const same = stock.find((s) => s.food.ref === food.ref);
    if (same) same.grams = same.grams === null || grams === null ? null : same.grams + grams;
    else stock.push({ food, grams });
  }
  const dishes = [];
  for (const d of (Array.isArray(raw.dishes) ? raw.dishes : []).slice(0, 12)) {
    const name = str(d?.name, 80);
    const parts = Array.isArray(d?.ingredients) ? d.ingredients : [];
    const items = /* @__PURE__ */ new Map();
    let complete = parts.length > 0;
    for (const i of parts) {
      const key = str(i?.key, 80);
      const ref = refs.get(key) ?? FOOD_MAP[`builtin:${key}`]?.ref;
      const grams = num2(i?.grams, 2e3);
      if (!ref || !grams) complete = false;
      else items.set(ref, (items.get(ref) ?? 0) + grams);
    }
    const id = keyOf(name);
    if (!complete || !id || dishes.some((x) => x.id === id)) continue;
    const meals = (Array.isArray(d.meals) ? d.meals : []).filter((m) => MEALS2.includes(m));
    dishes.push({ id, name, meals: meals.length ? meals : ["lunch", "dinner"], items: [...items].map(([ref, grams]) => ({ ref, grams })), steps: str(d.steps, 400) });
  }
  return { stock, dishes, note: str(raw.note, 300) };
}

// src/ai/tasks.ts
var REPORT_SCHEMA = {
  type: "object",
  properties: {
    sections: {
      type: "array",
      items: {
        type: "object",
        properties: { heading: { type: "string" }, body: { type: "string" } },
        required: ["heading", "body"],
        additionalProperties: false
      }
    }
  },
  required: ["sections"],
  additionalProperties: false
};
var MEAL_PHOTO_SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          grams: { type: "number" },
          kcal: { type: "number" },
          protein_g: { type: "number" },
          carbs_g: { type: "number" },
          fat_g: { type: "number" },
          confidence: { type: "string", enum: ["low", "medium", "high"] }
        },
        required: ["name", "grams", "kcal", "protein_g", "carbs_g", "fat_g", "confidence"],
        additionalProperties: false
      }
    },
    note: { type: "string" }
  },
  required: ["items", "note"],
  additionalProperties: false
};
var MEAL_PHOTO_SYSTEM = `Du sch\xE4tzt Lebensmittel und N\xE4hrwerte auf Fotos von Mahlzeiten f\xFCr eine deutsche Fitness-App.
- Erkenne die einzelnen Komponenten (deutsche Bezeichnungen) und sch\xE4tze das Gewicht in Gramm.
- N\xE4hrwerte (kcal, Protein, Kohlenhydrate, Fett) f\xFCr die gesch\xE4tzte Menge, orientiert an typischen deutschen Durchschnittswerten.
- confidence: "low" bei verdeckten Zutaten/unklaren Mengen, "medium" im Normalfall, "high" nur bei eindeutig erkennbaren, portionierten Lebensmitteln.
- Ber\xFCcksichtige typisches Bratfett/So\xDFen, wenn sichtbar, und erw\xE4hne Unsicherheiten kurz in "note" (Deutsch, 1\u20132 S\xE4tze).
- Wenn kein Essen erkennbar ist: leere items-Liste und Erkl\xE4rung in "note".`;
var FRIDGE_DISHES = {
  type: "array",
  items: {
    type: "object",
    properties: {
      name: { type: "string" },
      meals: { type: "array", items: { type: "string", enum: ["breakfast", "lunch", "dinner", "snack"] } },
      ingredients: {
        type: "array",
        items: { type: "object", properties: { key: { type: "string" }, grams: { type: "number" } }, required: ["key", "grams"], additionalProperties: false }
      },
      steps: { type: "string" }
    },
    required: ["name", "meals", "ingredients", "steps"],
    additionalProperties: false
  }
};
var FRIDGE_SCHEMA = {
  type: "object",
  properties: {
    foods: {
      type: "array",
      items: {
        type: "object",
        properties: {
          key: { type: "string" },
          name: { type: "string" },
          grams: { type: "number" },
          kcal_100: { type: "number" },
          protein_100: { type: "number" },
          carbs_100: { type: "number" },
          fat_100: { type: "number" },
          diet: { type: "string", enum: ["vegan", "vegetarian", "fish", "meat"] },
          allergens: { type: "array", items: { type: "string", enum: Object.keys(ALLERGEN_LABELS_DE) } }
        },
        required: ["key", "name", "grams"],
        additionalProperties: false
      }
    },
    dishes: FRIDGE_DISHES,
    note: { type: "string" }
  },
  required: ["foods", "dishes", "note"],
  additionalProperties: false
};
var FRIDGE_DISHES_SCHEMA = { type: "object", properties: { dishes: FRIDGE_DISHES, note: { type: "string" } }, required: ["dishes", "note"], additionalProperties: false };
var FRIDGE_SYSTEM = `Du hilfst in einer deutschen Fitness-App beim Kochen mit dem, was zu Hause da ist.

Lebensmittel (foods), nur wenn Fotos dabei sind:
- Nenne nur Lebensmittel, die du auf den Fotos wirklich erkennst (Form, Verpackung, Aufschrift). Rate nicht, was in undurchsichtigen Dosen ist.
- key: Schl\xFCssel aus der Liste unten, wenn das Lebensmittel dort steht. Nur wenn es fehlt: eigener kurzer Schl\xFCssel plus N\xE4hrwerte pro 100 g (kcal_100, protein_100, carbs_100, fat_100), diet und allergens.
- name: deutsche Bezeichnung ohne Marke. grams: gesch\xE4tzte vorhandene Menge in Gramm.
- Jedes Lebensmittel nur einmal, h\xF6chstens 40. Fertiggerichte, Getr\xE4nke und S\xFC\xDFes nur nennen, wenn man daraus eine Mahlzeit machen kann.

Gerichte (dishes):
- 6 alltagstaugliche, schnelle Gerichte f\xFCr eine Person, verschieden voneinander, eiwei\xDFreich. Mindestens 3 passen zur gefragten Mahlzeit.
- Verwende ausschlie\xDFlich Lebensmittel aus foods, aus der Zutatenliste und aus dem Vorrat des Nutzers. Fehlt etwas, nimm ein anderes Gericht. Wasser, Salz und Gew\xFCrze sind immer da und geh\xF6ren nicht in ingredients.
- ingredients: key und Menge in Gramm f\xFCr eine Portion. Trockenes wie Reis und Nudeln roh gewogen.
- meals: wof\xFCr es passt. steps: Zubereitung in 1 bis 3 kurzen S\xE4tzen auf Deutsch, ohne Mengen und ohne Gedankenstriche.
- Beachte Ern\xE4hrungsform und Unvertr\xE4glichkeiten.

note: leer lassen. Nur wenn auf den Fotos keine Lebensmittel zu erkennen sind, ein kurzer Satz dazu.

Liste (key = Name):
${FOODS.filter((f) => f.category !== "Gerichte" && !f.tags?.includes("alcohol")).map((f) => `${stockKey(f)} = ${f.name}`).join("\n")}`;
var BODY_FAT_SCHEMA = {
  type: "object",
  properties: {
    usable: { type: "boolean" },
    body_fat_pct: { type: "number" },
    range_low: { type: "number" },
    range_high: { type: "number" },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
    cues: { type: "string" },
    photo_tips: { type: "string" }
  },
  required: ["usable", "body_fat_pct", "range_low", "range_high", "confidence", "cues", "photo_tips"],
  additionalProperties: false
};
var BODY_FAT_SYSTEM = `Du sch\xE4tzt f\xFCr eine deutsche Fitness-App den K\xF6rperfettanteil (KFA) einer erwachsenen Person anhand von Fortschrittsfotos \u2013 so, wie es ein erfahrener Coach visuell tun w\xFCrde.
- Nutze sichtbare Merkmale: Definition von Bauch, Schultern, Armen und R\xFCcken, Taillenform, Fettverteilung, Venen/Separation. Ber\xFCcksichtige Geschlecht, Alter, Gr\xF6\xDFe und Gewicht, falls angegeben.
- Gib einen Punktwert und eine realistische Spanne (mindestens 4 Prozentpunkte breit) an. Visuelle Sch\xE4tzungen haben typischerweise \xB13\u20135 Prozentpunkte Fehler.
- confidence: "low" bei weiter Kleidung, schlechtem Licht, ung\xFCnstigem Winkel oder nur einem Foto; "medium" im Normalfall; "high" nur bei guten, eng anliegenden Front- und Seitenfotos.
- cues: 1\u20132 sachliche S\xE4tze auf Deutsch, woran du dich orientierst. Keine Bewertung des Aussehens, keine Kommentare zur Attraktivit\xE4t, nicht wertend.
- photo_tips: 1 Satz, wie die n\xE4chsten Fotos vergleichbarer werden (Licht, Abstand, Pose, Kleidung).
- Wenn keine erwachsene Person erkennbar oder der Oberk\xF6rper nicht beurteilbar ist: usable=false, Werte 0 und Erkl\xE4rung in cues.`;
var POSE_DE = { front: "von vorne", side: "seitlich", back: "von hinten" };
var conf = (v) => ["low", "medium", "high"].includes(String(v)) ? v : "low";
function sanitizeMealItems(parsed) {
  return (parsed.items ?? []).map((i) => ({
    name: String(i.name ?? "").slice(0, 120),
    grams: Math.max(1, Math.min(3e3, Number(i.grams) || 0)),
    kcal: Math.max(0, Math.min(5e3, Number(i.kcal) || 0)),
    protein_g: Math.max(0, Number(i.protein_g) || 0),
    carbs_g: Math.max(0, Number(i.carbs_g) || 0),
    fat_g: Math.max(0, Number(i.fat_g) || 0),
    confidence: conf(i.confidence)
  })).filter((i) => i.name && i.grams > 0);
}
function sanitizeBodyFat(o, model) {
  const clamp2 = (v) => Math.round(Math.max(3, Math.min(60, Number(v) || 0)) * 10) / 10;
  if (!o.usable || !(Number(o.body_fat_pct) > 0)) return { usable: false, cues: String(o.cues ?? "").slice(0, 400), model };
  const est = clamp2(o.body_fat_pct);
  let lo = Math.min(clamp2(o.range_low), est);
  let hi = Math.max(clamp2(o.range_high), est);
  if (hi - lo < 4) {
    lo = Math.max(3, Math.round((est - 2) * 10) / 10);
    hi = Math.min(60, Math.round((est + 2) * 10) / 10);
  }
  return {
    usable: true,
    body_fat_pct: est,
    range_low: lo,
    range_high: hi,
    confidence: conf(o.confidence),
    cues: String(o.cues ?? "").slice(0, 400),
    photo_tips: String(o.photo_tips ?? "").slice(0, 300),
    model
  };
}
function bodyFatFacts(profile, latest, year = (/* @__PURE__ */ new Date()).getFullYear()) {
  const facts = [
    profile?.sex === "male" ? "Geschlecht: m\xE4nnlich" : profile?.sex === "female" ? "Geschlecht: weiblich" : null,
    profile?.birth_year ? `Alter: ca. ${year - Number(profile.birth_year)} Jahre` : null,
    profile?.height_cm ? `Gr\xF6\xDFe: ${Number(profile.height_cm)} cm` : null,
    latest?.weight_kg ? `Gewicht: ${Number(latest.weight_kg)} kg (${latest.date})` : null
  ].filter(Boolean);
  return facts.length ? `Angaben: ${facts.join(", ")}.` : "Keine weiteren Angaben.";
}
var textModels = (cfg) => [cfg?.textModel ?? GEMINI_TEXT_MODEL, cfg?.visionModel ?? GEMINI_VISION_MODEL, ...cfg?.fallbackModels ?? GEMINI_FALLBACK_MODELS];
var photoModels = (cfg) => [cfg?.visionModel ?? GEMINI_VISION_MODEL, cfg?.textModel ?? GEMINI_TEXT_MODEL, ...cfg?.fallbackModels ?? GEMINI_FALLBACK_MODELS];
async function aiCoachReply(r, ctx, question, history) {
  const turns = history.filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim()).slice(-10).map((m) => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.content.slice(0, 4e3) }] }));
  while (turns.length && turns[0].role !== "user") turns.shift();
  const res = await geminiGuarded(r.key, textModels(r.cfg), { system: COACH_SYSTEM_PROMPT, contents: [...turns, { role: "user", parts: [{ text: buildCoachUserMessage(ctx, question.slice(0, 2e3)) }] }], temperature: 0.5 }, r.store, r.cfg, { quotaFallback: false });
  return res.blocked || !res.text ? null : { text: res.text, model: res.model };
}
async function aiWeeklyReportSections(r, stats, displayName, goal) {
  const res = await geminiGuarded(
    r.key,
    textModels(r.cfg),
    {
      system: `${COACH_SYSTEM_PROMPT}

${WEEKLY_REPORT_PROMPT}`,
      contents: [{ role: "user", parts: [{ text: `<wochenstatistik>
${JSON.stringify(stats)}
</wochenstatistik>

Nutzer: ${displayName || "Athlet"}, Ziel: ${goal}.` }] }],
      jsonSchema: REPORT_SCHEMA,
      temperature: 0.4,
      maxOutputTokens: 8192
    },
    r.store,
    r.cfg,
    { quotaFallback: false }
  );
  if (res.blocked || !res.text) return null;
  const parsed = JSON.parse(res.text);
  if (!Array.isArray(parsed.sections) || parsed.sections.length < 3) return null;
  return { sections: parsed.sections.map((s) => ({ heading: String(s.heading).slice(0, 120), body: String(s.body).slice(0, 2e3) })), model: res.model };
}
async function aiMealPhoto(r, image, hint) {
  const parts = [{ inlineData: { mimeType: image.mediaType, data: image.data } }, { text: hint ? `Hinweis des Nutzers: ${hint.slice(0, 300)}` : "Bitte analysiere diese Mahlzeit." }];
  const res = await geminiGuarded(r.key, photoModels(r.cfg), { system: MEAL_PHOTO_SYSTEM, jsonSchema: MEAL_PHOTO_SCHEMA, temperature: 0.2, contents: [{ role: "user", parts }] }, r.store, r.cfg);
  if (res.blocked || !res.text) return null;
  const parsed = JSON.parse(res.text);
  return { items: sanitizeMealItems(parsed), note: String(parsed.note ?? ""), model: res.model };
}
var MEAL_DE = { breakfast: "Fr\xFChst\xFCck", lunch: "Mittagessen", dinner: "Abendessen", snack: "Snack" };
var DIET_DE = { vegan: "vegan", vegetarian: "vegetarisch", pescetarian: "pescetarisch (Fisch, kein Fleisch)" };
async function aiFridge(r, q) {
  const images = q.images.slice(0, 3);
  const avoidFoods = [...q.profile.allergies, ...q.profile.intolerances].map((a) => ALLERGEN_LABELS_DE[a === "lactose" ? "milk" : a] ?? a);
  const facts = [
    images.length ? "Was ist da, und was kann ich daraus kochen?" : `Zutaten: ${q.stock.map((s) => `${stockKey(s.food)} = ${s.food.name}${s.grams ? ` (${s.grams} g)` : ""}`).join(", ")}.`,
    `Vorrat: ${q.pantry.map(stockKey).join(", ") || "nichts"}.`,
    `Gefragte Mahlzeit: ${MEAL_DE[q.meal]}, ungef\xE4hr ${Math.round(q.target.kcal)} kcal mit ${Math.round(q.target.protein_g)} g Protein.`,
    DIET_DE[q.profile.diet_type] ? `Ern\xE4hrungsform: ${DIET_DE[q.profile.diet_type]}.` : null,
    avoidFoods.length ? `Ohne: ${avoidFoods.join(", ")}.` : null,
    q.avoid?.length ? `Diese Gerichte kenne ich schon: ${q.avoid.slice(0, 20).join(", ")}.` : null
  ].filter(Boolean);
  const parts = [...images.map((i) => ({ inlineData: { mimeType: i.mediaType, data: i.data } })), { text: facts.join("\n") }];
  const res = await geminiGuarded(
    r.key,
    images.length ? photoModels(r.cfg) : textModels(r.cfg),
    // up to 40 foods and 6 dishes: long answer, so more room and time than for a single meal
    { system: FRIDGE_SYSTEM, jsonSchema: images.length ? FRIDGE_SCHEMA : FRIDGE_DISHES_SCHEMA, temperature: images.length ? 0.3 : 0.7, maxOutputTokens: 16384, timeoutMs: 9e4, contents: [{ role: "user", parts }] },
    r.store,
    r.cfg
  );
  if (res.blocked || !res.text) return null;
  return { ...sanitizeFridge(JSON.parse(res.text), q.stock.map((s) => s.food)), model: res.model };
}
async function aiBodyFat(r, images, facts) {
  const parts = [];
  for (const img of images.slice(0, 3)) {
    parts.push({ text: `Foto ${POSE_DE[img.pose] ?? ""}`.trim() });
    parts.push({ inlineData: { mimeType: img.mediaType, data: img.data } });
  }
  parts.push({ text: facts });
  const res = await geminiGuarded(r.key, photoModels(r.cfg), { system: BODY_FAT_SYSTEM, jsonSchema: BODY_FAT_SCHEMA, temperature: 0.2, contents: [{ role: "user", parts }] }, r.store, r.cfg);
  if (res.blocked || !res.text) return null;
  return sanitizeBodyFat(JSON.parse(res.text), res.model);
}

// src/social/status.ts
var STATUS_MAX_TEXT = 60;
var STATUS_GROUPS = [
  {
    title: "Treibstoff",
    items: [
      { emoji: "\u{1F964}", text: "Monster Zero White intus, Pump incoming" },
      { emoji: "\u2615", text: "Pre-Workout: 3 Espresso, 0 Schlaf" },
      { emoji: "\u{1F9C3}", text: "Kreatin geladen, 5 g wie jeden Tag" },
      { emoji: "\u{1F95B}", text: "Shaker leer, Proteinspeicher voll" },
      { emoji: "\u{1F35A}", text: "Meal Prep: 14 Dosen Reis mit H\xE4hnchen" },
      { emoji: "\u{1F355}", text: "Cheat Day. Makros? Nie geh\xF6rt" }
    ]
  },
  {
    title: "Gym",
    items: [
      { emoji: "\u{1F9B5}", text: "Leg Day: Treppen sind heute der Endgegner" },
      { emoji: "\u{1F4AA}", text: "Pump so krass, T-Shirt zu klein" },
      { emoji: "\u{1F4C8}", text: "PR-Jagd: Heute f\xE4llt ein Rekord" },
      { emoji: "\u{1F98D}", text: "Gorilla-Modus aktiviert" },
      { emoji: "\u{1F3CB}\uFE0F", text: "Nur noch ein Satz \u2026 sagte ich vor 5 S\xE4tzen" },
      { emoji: "\u{1FA9E}", text: "Spiegel-Check zwischen den S\xE4tzen" },
      { emoji: "\u26A1", text: "EMS gegrillt, Muskeln brutzeln noch" },
      { emoji: "\u{1F3C3}", text: "Cardio? Ich dachte, das ist ein Tippfehler" }
    ]
  },
  {
    title: "Danach",
    items: [
      { emoji: "\u{1F635}\u200D\u{1F4AB}", text: "Muskelkater: Hinsetzen dauert 3 Minuten" },
      { emoji: "\u{1F634}", text: "Rest Day: Gains wachsen im Schlaf" },
      { emoji: "\u{1F6CB}\uFE0F", text: "Aktive Regeneration (Couch)" },
      { emoji: "\u{1F9CA}", text: "Eisbad \xFCberlebt. Knapp." }
    ]
  },
  {
    title: "Tech-Modus",
    items: [
      { emoji: "\u{1F4BE}", text: "Gains gespeichert, Autosave an" },
      { emoji: "\u{1F50B}", text: "Akku 3 %, lade Kohlenhydrate" },
      { emoji: "\u{1F41B}", text: "Bug im Knie, Patch folgt" },
      { emoji: "\u{1F4CA}", text: "Makros im Tabellenblatt optimiert" },
      { emoji: "\u{1F504}", text: "Bulk v2.0 wird installiert \u2026" },
      { emoji: "\u2702\uFE0F", text: "Cut l\xE4uft. Bitte nicht mit Essen st\xF6ren" },
      { emoji: "\u{1F680}", text: "Deploy nach Gym: erfolgreich" },
      { emoji: "\u{1F916}", text: "Der Coach sagt: noch ein Satz" }
    ]
  }
];
var STATUS_PRESETS = STATUS_GROUPS.flatMap((g) => g.items);
var STATUS_EMOJIS = ["\u{1F964}", "\u{1F4AA}", "\u{1F9B5}", "\u{1F525}", "\u26A1", "\u{1F634}", "\u{1F635}\u200D\u{1F4AB}", "\u{1F3C3}", "\u{1F6B4}", "\u{1F3CA}", "\u{1F9D8}", "\u{1F35A}", "\u{1F355}", "\u{1F95B}", "\u2615", "\u{1F4C8}", "\u{1F98D}", "\u{1F43B}", "\u{1F916}", "\u{1F680}", "\u{1F3A7}", "\u{1F9CA}", "\u{1F915}", "\u{1F389}"];
var STATUS_DURATION_LABELS = {
  today: "Heute",
  "3days": "3 Tage",
  forever: "Bis ich es \xE4ndere"
};
function statusUntil(duration, now = /* @__PURE__ */ new Date()) {
  if (duration === "forever") return null;
  const end2 = new Date(now);
  end2.setHours(24, 0, 0, 0);
  if (duration === "3days") end2.setDate(end2.getDate() + 2);
  return end2.toISOString();
}
function isStatusActive(status, now = /* @__PURE__ */ new Date()) {
  if (!status?.emoji) return false;
  return !status.until || new Date(status.until).getTime() > now.getTime();
}
function cleanStatusText(text) {
  return Array.from(text.replace(/\s+/g, " ").trim()).slice(0, STATUS_MAX_TEXT).join("");
}

// src/form/pose.ts
var POSE_INDEX = {
  left: { shoulder: 11, elbow: 13, wrist: 15, index: 19, hip: 23, knee: 25, ankle: 27, heel: 29, foot: 31 },
  right: { shoulder: 12, elbow: 14, wrist: 16, index: 20, hip: 24, knee: 26, ankle: 28, heel: 30, foot: 32 }
};
var NOSE_INDEX = 0;
var SKELETON = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [27, 29],
  [29, 31],
  [27, 31],
  [24, 26],
  [26, 28],
  [28, 30],
  [30, 32],
  [28, 32]
];
var DEG = 180 / Math.PI;
var vsub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
var vmid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
var vlen = (a) => Math.hypot(a.x, a.y, a.z);
var vdist = (a, b) => vlen(vsub(a, b));
function vecAngle(a, b) {
  const la = vlen(a);
  const lb = vlen(b);
  if (!la || !lb) return 0;
  const cos = (a.x * b.x + a.y * b.y + a.z * b.z) / (la * lb);
  return Math.acos(Math.max(-1, Math.min(1, cos))) * DEG;
}
var jointAngle = (a, b, c) => vecAngle(vsub(a, b), vsub(c, b));
var MIN_VISIBILITY = 0.5;
var PoseCtx = class {
  constructor(frame2, required = []) {
    this.frame = frame2;
    this.t = frame2.t;
    const score = (s) => required.reduce((a, j) => a + this.vis(s, j), 0) + this.vis(s, "shoulder") + this.vis(s, "hip");
    this.side = score("left") >= score("right") ? "left" : "right";
    const sl = this.img("left", "shoulder");
    const sr = this.img("right", "shoulder");
    const hm = vmid(this.img("left", "hip"), this.img("right", "hip"));
    const sm = vmid(sl, sr);
    this.torsoLen = Math.max(1e-6, Math.hypot(sm.x - hm.x, sm.y - hm.y));
    const width = Math.abs(sl.x - sr.x) / this.torsoLen;
    this.view = width < 0.35 ? "side" : width > 0.55 ? "front" : "diagonal";
    const nose = this.point(NOSE_INDEX, false);
    let dir = nose.x - sm.x;
    if (Math.abs(dir) < 0.02 * this.torsoLen) dir = this.img(this.side, "foot").x - this.img(this.side, "heel").x;
    this.facing = dir >= 0 ? 1 : -1;
  }
  t;
  side;
  view;
  /** +1 when the person faces right in the image, -1 left (side view) */
  facing;
  torsoLen;
  point(i, world) {
    const src = world && this.frame.world?.length ? this.frame.world : this.frame.image;
    const p = src[i] ?? { x: 0, y: 0, z: 0 };
    return world && this.frame.world?.length ? { x: p.x, y: p.y, z: p.z ?? 0 } : { x: p.x * this.frame.aspect, y: p.y, z: 0 };
  }
  /** aspect-corrected image point (z = 0) */
  img(side, joint) {
    return this.point(POSE_INDEX[side][joint], false);
  }
  /** 3D world point (falls back to the image point) */
  world(side, joint) {
    return this.point(POSE_INDEX[side][joint], true);
  }
  vis(side, joint) {
    const l = this.frame.image[POSE_INDEX[side][joint]];
    return l ? l.visibility ?? 1 : 0;
  }
  visible(joints, both) {
    const sides = both ? ["left", "right"] : [this.side];
    return sides.every((s) => joints.every((j) => this.vis(s, j) >= MIN_VISIBILITY));
  }
  /**
   * Partly hidden body (bench, plates, dumbbells in front of a joint): every joint
   * is inside the frame and estimated, at least half of them are clearly visible.
   */
  partlyVisible(joints, both) {
    const inFrame = (s, j) => {
      const l = this.frame.image[POSE_INDEX[s][j]];
      return !!l && l.x > -0.02 && l.x < 1.02 && l.y > -0.02 && l.y < 1.02 && (l.visibility ?? 1) >= 0.05;
    };
    const ok = (s) => joints.every((j) => inFrame(s, j)) && joints.filter((j) => this.vis(s, j) >= MIN_VISIBILITY).length >= Math.ceil(joints.length / 2);
    return both ? ok("left") && ok("right") : ok(this.side);
  }
  /** 3D joint angle a-b-c on one side */
  angle(side, a, b, c) {
    return jointAngle(this.world(side, a), this.world(side, b), this.world(side, c));
  }
  /** angle on both sides */
  angles(a, b, c) {
    return { left: this.angle("left", a, b, c), right: this.angle("right", a, b, c) };
  }
  mid(joint) {
    return vmid(this.img("left", joint), this.img("right", joint));
  }
  /** torso angle to vertical in degrees (image), 0 = upright */
  get lean() {
    const v = vsub(this.mid("shoulder"), this.mid("hip"));
    return vecAngle({ x: v.x, y: v.y, z: 0 }, { x: 0, y: -1, z: 0 });
  }
  /** torso lean signed: + forward (towards the face), - backwards (side view) */
  get leanSigned() {
    const v = vsub(this.mid("shoulder"), this.mid("hip"));
    return Math.sign(v.x * this.facing || 1) * this.lean;
  }
  /** nose (image) */
  nose() {
    return this.point(NOSE_INDEX, false);
  }
  /** 3D angle between both upper arms (fly / reverse fly), view independent */
  get armSpread() {
    const l = vsub(this.world("left", "elbow"), this.world("left", "shoulder"));
    const r = vsub(this.world("right", "elbow"), this.world("right", "shoulder"));
    return vecAngle(l, r);
  }
  /** angle between the upper arm and the torso (elbow drift), 3D */
  upperArmToTorso(side) {
    const sh = this.world(side, "shoulder");
    return vecAngle(vsub(this.world(side, "elbow"), sh), vsub(this.world(side, "hip"), sh));
  }
  /** horizontal distance between two image points in torso lengths */
  dx(a, b) {
    return Math.abs(a.x - b.x) / this.torsoLen;
  }
};

// src/form/exercises.ts
function grade(value, good, ok, cues, higherIsBetter = false) {
  const pass = (lim) => higherIsBetter ? value >= lim : value <= lim;
  if (pass(good)) return { status: "good" };
  if (pass(ok)) return { status: "ok", cue: cues.ok };
  return { status: "bad", cue: cues.bad };
}
var min2 = (r) => Math.min(r.left, r.right);
var avg22 = (r) => (r.left + r.right) / 2;
var kneeAngle = (p) => p.view === "side" ? p.angle(p.side, "hip", "knee", "ankle") : avg22(p.angles("hip", "knee", "ankle"));
var elbowAngle = (p) => p.view === "side" ? p.angle(p.side, "shoulder", "elbow", "wrist") : avg22(p.angles("shoulder", "elbow", "wrist"));
var elbowMin = (p) => p.view === "side" ? p.angle(p.side, "shoulder", "elbow", "wrist") : min2(p.angles("shoulder", "elbow", "wrist"));
var footMid = (p) => {
  const h = p.img(p.side, "heel");
  const f = p.img(p.side, "foot");
  return { x: (h.x + f.x) / 2, y: (h.y + f.y) / 2, z: 0 };
};
var barPoint = (p) => p.view === "side" ? p.img(p.side, "wrist") : p.mid("wrist");
var swingRule = (id, okDeg, badDeg, cue) => ({
  id,
  when: "frame",
  views: ["side", "diagonal"],
  check: (c) => grade(Math.abs(c.pose.leanSigned - c.startLean), okDeg, badDeg, { ok: cue, bad: cue })
});
var extreme = (g, views) => ({ id: "extreme", when: "extreme", views, check: ({ metric }) => g(metric) });
var end = (g, views) => ({ id: "end", when: "end", views, check: ({ metric }) => g(metric) });
var frame = (check, views) => ({ id: "frame", when: "frame", views, check });
var kneeSpread = (p) => Math.abs(p.img("left", "knee").x - p.img("right", "knee").x) / (Math.abs(p.img("left", "hip").x - p.img("right", "hip").x) || 1e-6) * 100;
var FORM_EXERCISES = [
  {
    id: "squat",
    label: "Kniebeuge",
    equipment: "barbell",
    recommended: "side",
    views: ["side", "front", "diagonal"],
    setup: "Seitlich filmen, Handy auf H\xFCfth\xF6he, ganzer K\xF6rper im Bild. Von vorne pr\xFCft die App die Knie.",
    direction: "down",
    minRom: 35,
    required: ["shoulder", "hip", "knee", "ankle"],
    metric: kneeAngle,
    path: "bar",
    rules: [
      {
        id: "depth",
        when: "extreme",
        check: ({ pose, metric }) => {
          const parallel = pose.view === "side" && pose.img(pose.side, "hip").y >= pose.img(pose.side, "knee").y - 0.03 * pose.torsoLen;
          if (parallel || metric <= 95) return { status: "good" };
          return grade(metric, 95, 112, { ok: "Etwas tiefer gehen", bad: "Zu flach, tiefer gehen" });
        }
      },
      {
        id: "torso",
        when: "frame",
        views: ["side"],
        check: ({ pose, metric }) => metric > 145 ? null : grade(pose.lean, 45, 55, { ok: "Brust etwas h\xF6her", bad: "Oberk\xF6rper aufrechter halten" })
      },
      {
        id: "valgus",
        when: "frame",
        views: ["front"],
        check: ({ pose, metric }) => {
          if (metric > 145) return null;
          const knees = Math.abs(pose.img("left", "knee").x - pose.img("right", "knee").x);
          const ankles = Math.abs(pose.img("left", "ankle").x - pose.img("right", "ankle").x) || 1e-6;
          return grade(knees / ankles, 0.9, 0.75, { ok: "Knie leicht nach au\xDFen", bad: "Knie nach au\xDFen dr\xFCcken" }, true);
        }
      },
      {
        id: "midfoot",
        when: "frame",
        views: ["side"],
        check: ({ pose, metric }) => {
          const wrist = pose.img(pose.side, "wrist");
          const shoulder = pose.img(pose.side, "shoulder");
          if (metric > 150 || Math.abs(wrist.y - shoulder.y) > 0.3 * pose.torsoLen) return null;
          return grade(pose.dx(wrist, footMid(pose)), 0.15, 0.25, { ok: "Gewicht \xFCber der Fu\xDFmitte halten", bad: "Stange \xFCber die Fu\xDFmitte bringen" });
        }
      }
    ]
  },
  {
    id: "deadlift",
    label: "Kreuzheben",
    equipment: "barbell",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Stange, F\xFC\xDFe und Kopf im Bild.",
    direction: "up",
    minRom: 40,
    required: ["shoulder", "hip", "knee", "ankle", "wrist"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "knee"),
    path: "bar",
    rules: [
      {
        id: "lockout",
        when: "extreme",
        check: ({ metric }) => grade(metric, 165, 155, { ok: "H\xFCfte oben ganz strecken", bad: "Oben komplett aufrichten" }, true)
      },
      {
        id: "hyperextension",
        when: "extreme",
        views: ["side"],
        check: ({ pose }) => pose.leanSigned < -12 ? { status: "ok", cue: "Oben nicht nach hinten lehnen" } : { status: "good" }
      },
      {
        id: "bar-close",
        when: "frame",
        views: ["side"],
        check: ({ pose }) => grade(pose.dx(barPoint(pose), footMid(pose)), 0.17, 0.27, { ok: "Stange n\xE4her am K\xF6rper", bad: "Stange nah am K\xF6rper f\xFChren" })
      }
    ]
  },
  {
    id: "bench",
    label: "Bankdr\xFCcken",
    equipment: "barbell",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich auf Bankh\xF6he filmen, Arme und Oberk\xF6rper im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow", "wrist"],
    metric: (p) => p.angle(p.side, "shoulder", "elbow", "wrist"),
    path: "bar",
    rules: [
      {
        id: "depth",
        when: "extreme",
        check: ({ metric }) => grade(metric, 92, 108, { ok: "Etwas tiefer, Stange zur Brust", bad: "Zu kurz, bis zur Brust absenken" })
      },
      {
        id: "lockout",
        when: "end",
        check: ({ metric }) => grade(metric, 155, 140, { ok: "Oben ganz durchdr\xFCcken", bad: "Arme oben strecken" }, true)
      },
      {
        id: "forearm",
        when: "frame",
        views: ["side"],
        check: ({ pose }) => {
          const e = pose.img(pose.side, "elbow");
          const w = pose.img(pose.side, "wrist");
          const tilt = Math.atan2(Math.abs(w.x - e.x), Math.abs(w.y - e.y)) * (180 / Math.PI);
          return grade(tilt, 18, 28, { ok: "Handgelenk \xFCber dem Ellbogen", bad: "Unterarme senkrecht halten" });
        }
      }
    ]
  },
  {
    id: "ohp",
    label: "Schulterdr\xFCcken",
    equipment: "any",
    recommended: "side",
    views: ["side", "front", "diagonal"],
    setup: "Seitlich oder frontal filmen, Arme \xFCber dem Kopf im Bild.",
    direction: "up",
    minRom: 50,
    required: ["shoulder", "elbow", "wrist", "hip"],
    metric: elbowAngle,
    path: "bar",
    rules: [
      {
        id: "lockout",
        when: "extreme",
        check: ({ metric }) => grade(metric, 160, 145, { ok: "Oben ganz strecken", bad: "Arme oben komplett strecken" }, true)
      },
      {
        id: "stack",
        when: "extreme",
        views: ["side"],
        check: ({ pose }) => grade(pose.dx(pose.img(pose.side, "wrist"), pose.img(pose.side, "shoulder")), 0.14, 0.24, { ok: "Gewicht \xFCber den Kopf, nicht davor", bad: "Stange \xFCber den Kopf dr\xFCcken" })
      },
      {
        id: "back-lean",
        when: "frame",
        views: ["side"],
        check: ({ pose }) => grade(Math.max(0, -pose.leanSigned), 10, 20, { ok: "Bauch anspannen", bad: "Nicht ins Hohlkreuz lehnen" })
      }
    ]
  },
  {
    id: "curl",
    label: "Bizepscurl",
    equipment: "dumbbell",
    recommended: "side",
    views: ["side", "front", "diagonal"],
    setup: "Seitlich oder frontal filmen, Oberk\xF6rper und Arme im Bild.",
    direction: "down",
    minRom: 60,
    required: ["shoulder", "elbow", "wrist", "hip"],
    metric: elbowMin,
    path: "dumbbells",
    rules: [
      {
        id: "top",
        when: "extreme",
        check: ({ metric }) => grade(metric, 58, 78, { ok: "Weiter hochcurlen", bad: "Ganz hochcurlen" })
      },
      {
        id: "extension",
        when: "end",
        check: ({ metric }) => grade(metric, 148, 132, { ok: "Unten ganz strecken", bad: "Arme unten strecken" }, true)
      },
      {
        id: "elbow-drift",
        when: "frame",
        views: ["side"],
        check: ({ pose }) => {
          const sh = pose.world(pose.side, "shoulder");
          const drift = vecAngle(vsub(pose.world(pose.side, "elbow"), sh), vsub(pose.world(pose.side, "hip"), sh));
          return grade(drift, 22, 38, { ok: "Ellbogen am K\xF6rper lassen", bad: "Ellbogen nicht nach vorne ziehen" });
        }
      },
      swingRule("swing", 8, 15, "Nicht mit Schwung arbeiten")
    ]
  },
  {
    id: "lateral",
    label: "Seitheben",
    equipment: "dumbbell",
    recommended: "front",
    views: ["front", "diagonal"],
    setup: "Frontal filmen, beide Arme ausgestreckt im Bild.",
    direction: "up",
    minRom: 40,
    bothSides: true,
    required: ["shoulder", "elbow", "hip"],
    metric: (p) => avg22(p.angles("hip", "shoulder", "elbow")),
    path: "dumbbells",
    rules: [
      {
        id: "height",
        when: "extreme",
        check: ({ metric }) => {
          if (metric > 112) return { status: "ok", cue: "Nicht \xFCber Schulterh\xF6he" };
          return grade(metric, 78, 65, { ok: "Etwas h\xF6her heben", bad: "Bis auf Schulterh\xF6he heben" }, true);
        }
      },
      {
        id: "symmetry",
        when: "frame",
        check: ({ pose }) => {
          const a = pose.angles("hip", "shoulder", "elbow");
          return grade(Math.abs(a.left - a.right), 12, 22, { ok: "Beide Arme gleich hoch", bad: "Arme gleichm\xE4\xDFig heben" });
        }
      },
      {
        id: "elbows",
        when: "frame",
        check: ({ pose }) => grade(avg22(pose.angles("shoulder", "elbow", "wrist")), 140, 115, { ok: "Arme fast gestreckt lassen", bad: "Arme nicht so stark beugen" }, true)
      }
    ]
  },
  {
    id: "pushup",
    label: "Liegest\xFCtz",
    equipment: "bodyweight",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich auf Bodenh\xF6he filmen, ganzer K\xF6rper im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow", "wrist", "hip", "ankle"],
    metric: (p) => p.angle(p.side, "shoulder", "elbow", "wrist"),
    rules: [
      {
        id: "depth",
        when: "extreme",
        check: ({ metric }) => grade(metric, 92, 108, { ok: "Tiefer, Brust Richtung Boden", bad: "Zu kurz, tiefer absenken" })
      },
      {
        id: "body-line",
        when: "frame",
        always: true,
        views: ["side", "diagonal"],
        check: ({ pose }) => {
          const s = pose.side;
          const line = pose.angle(s, "shoulder", "hip", "ankle");
          const sh = pose.img(s, "shoulder");
          const an = pose.img(s, "ankle");
          const hip = pose.img(s, "hip");
          const lineY = sh.y + (an.y - sh.y) * (hip.x - sh.x) / (an.x - sh.x || 1e-6);
          const cue = hip.y > lineY ? "H\xFCfte h\xE4ngt durch, Bauch anspannen" : "H\xFCfte zu hoch, K\xF6rper gerade";
          return grade(line, 165, 155, { ok: "K\xF6rper gerade halten", bad: cue }, true);
        }
      }
    ]
  },
  {
    id: "lunge",
    label: "Ausfallschritt",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, beide Beine im Bild.",
    direction: "down",
    minRom: 35,
    required: ["shoulder", "hip", "knee", "ankle"],
    bothSides: false,
    metric: (p) => min2(p.angles("hip", "knee", "ankle")),
    rules: [
      {
        id: "depth",
        when: "extreme",
        check: ({ metric }) => grade(metric, 100, 115, { ok: "Etwas tiefer gehen", bad: "Tiefer, vorderes Knie auf 90 Grad" })
      },
      {
        id: "torso",
        when: "frame",
        views: ["side", "diagonal"],
        check: ({ pose }) => grade(pose.lean, 20, 30, { ok: "Oberk\xF6rper aufrecht", bad: "Oberk\xF6rper aufrichten" })
      }
    ]
  },
  {
    id: "row",
    label: "Vorgebeugtes Rudern",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Oberk\xF6rper und Arme im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow", "wrist", "hip"],
    metric: elbowMin,
    path: "bar",
    rules: [
      {
        id: "pull",
        when: "extreme",
        check: ({ metric }) => grade(metric, 92, 110, { ok: "Weiter zum K\xF6rper ziehen", bad: "Ganz zum Bauch ziehen" })
      },
      {
        id: "hinge",
        when: "frame",
        always: true,
        views: ["side"],
        check: ({ pose }) => pose.lean >= 28 ? { status: "good" } : { status: "ok", cue: "Oberk\xF6rper weiter vorbeugen" }
      },
      swingRule("swing", 8, 15, "Oberk\xF6rper ruhig halten")
    ]
  },
  // ---------- legs on machines and hinges
  {
    id: "legpress",
    label: "Beinpresse",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, H\xFCfte, Knie und F\xFC\xDFe im Bild.",
    direction: "down",
    minRom: 30,
    required: ["hip", "knee", "ankle"],
    metric: (p) => p.angle(p.side, "hip", "knee", "ankle"),
    rules: [
      extreme((m) => grade(m, 95, 112, { ok: "Tiefer, Knie Richtung Brust", bad: "Zu kurz, tiefer gehen" })),
      end((m) => m > 176 ? { status: "ok", cue: "Knie oben nicht ganz durchdr\xFCcken" } : { status: "good" })
    ]
  },
  {
    id: "rdl",
    label: "Rum\xE4nisches Kreuzheben",
    equipment: "barbell",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Hantel, H\xFCfte und F\xFC\xDFe im Bild.",
    direction: "down",
    minRom: 35,
    required: ["shoulder", "hip", "knee", "ankle", "wrist"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "knee"),
    path: "bar",
    rules: [
      extreme((m) => grade(m, 112, 132, { ok: "H\xFCfte weiter nach hinten schieben", bad: "Tiefer, H\xFCfte nach hinten" })),
      end((m) => grade(m, 160, 148, { ok: "Oben H\xFCfte ganz strecken", bad: "Oben komplett aufrichten" }, true)),
      frame(({ pose }) => grade(pose.angle(pose.side, "hip", "knee", "ankle"), 140, 122, { ok: "Knie nur leicht beugen", bad: "Nicht in die Hocke gehen" }, true), ["side", "diagonal"]),
      frame(({ pose }) => grade(pose.dx(pose.img(pose.side, "wrist"), pose.img(pose.side, "knee")), 0.22, 0.32, { ok: "Hantel nah an den Beinen", bad: "Hantel nah an den Beinen f\xFChren" }), ["side"])
    ]
  },
  {
    id: "hipthrust",
    label: "Hip Thrust",
    equipment: "barbell",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich auf Bankh\xF6he filmen, Schultern bis F\xFC\xDFe im Bild.",
    direction: "up",
    minRom: 30,
    required: ["shoulder", "hip", "knee", "ankle"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "knee"),
    path: "bar",
    rules: [
      extreme((m) => grade(m, 166, 152, { ok: "H\xFCfte ganz hochdr\xFCcken", bad: "H\xFCfte oben komplett strecken" }, true)),
      { id: "shin", when: "extreme", views: ["side", "diagonal"], check: ({ pose }) => {
        const k = pose.angle(pose.side, "hip", "knee", "ankle");
        return k >= 70 && k <= 110 ? { status: "good" } : { status: "ok", cue: "F\xFC\xDFe so stellen, dass die Knie oben 90 Grad haben" };
      } }
    ]
  },
  {
    id: "kbswing",
    label: "Kettlebell Swing",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, ganzer K\xF6rper und Kettlebell im Bild.",
    direction: "up",
    minRom: 40,
    required: ["shoulder", "hip", "knee", "wrist"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "knee"),
    path: "bar",
    rules: [
      extreme((m) => grade(m, 165, 154, { ok: "H\xFCfte vorne ganz strecken", bad: "H\xFCfte kraftvoll strecken" }, true)),
      { id: "height", when: "extreme", check: ({ pose }) => pose.img(pose.side, "wrist").y <= pose.img(pose.side, "shoulder").y + 0.35 * pose.torsoLen ? { status: "good" } : { status: "ok", cue: "Kettlebell auf Brusth\xF6he schwingen" } },
      frame(({ pose }) => grade(pose.angle(pose.side, "hip", "knee", "ankle"), 122, 100, { ok: "Mehr H\xFCfte, weniger Kniebeuge", bad: "Nicht in die Hocke, aus der H\xFCfte schwingen" }, true), ["side", "diagonal"])
    ]
  },
  {
    id: "backext",
    label: "Hyperextension",
    equipment: "bodyweight",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Oberk\xF6rper und Beine im Bild.",
    direction: "up",
    minRom: 35,
    required: ["shoulder", "hip", "knee"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "knee"),
    rules: [extreme((m) => grade(m, 158, 145, { ok: "Oben bis zur Geraden kommen", bad: "H\xF6her, bis der K\xF6rper gerade ist" }, true))]
  },
  // ---------- upper body
  {
    id: "dips",
    label: "Dips",
    equipment: "bodyweight",
    recommended: "side",
    views: ["side", "diagonal", "front"],
    setup: "Seitlich filmen, Oberk\xF6rper und Arme im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow", "wrist"],
    metric: elbowAngle,
    rules: [
      extreme((m) => grade(m, 95, 110, { ok: "Tiefer, Oberarme parallel zum Boden", bad: "Zu kurz, tiefer gehen" })),
      end((m) => grade(m, 155, 140, { ok: "Oben ganz strecken", bad: "Arme oben strecken" }, true)),
      swingRule("swing", 12, 22, "Kontrolliert, nicht schwingen")
    ]
  },
  {
    id: "pullup",
    label: "Klimmzug",
    equipment: "bodyweight",
    recommended: "front",
    views: ["front", "side", "diagonal"],
    setup: "Von vorne oder seitlich filmen, Stange und Oberk\xF6rper im Bild.",
    direction: "down",
    minRom: 50,
    required: ["shoulder", "elbow", "wrist"],
    metric: elbowAngle,
    path: "bar",
    rules: [
      extreme((m) => grade(m, 82, 100, { ok: "H\xF6her ziehen", bad: "Zu kurz, h\xF6her ziehen" })),
      { id: "chin", when: "extreme", check: ({ pose }) => pose.nose().y <= Math.min(pose.img("left", "wrist").y, pose.img("right", "wrist").y) + 0.06 * pose.torsoLen ? { status: "good" } : { status: "ok", cue: "Kinn \xFCber die Stange" } },
      end((m) => grade(m, 150, 135, { ok: "Unten ganz strecken", bad: "Unten Arme strecken" }, true)),
      swingRule("swing", 12, 22, "Nicht schwingen")
    ]
  },
  {
    id: "pulldown",
    label: "Latzug",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal", "front"],
    setup: "Seitlich filmen, Oberk\xF6rper und Arme im Bild.",
    direction: "down",
    minRom: 50,
    required: ["shoulder", "elbow", "wrist", "hip"],
    metric: elbowAngle,
    path: "bar",
    rules: [
      extreme((m) => grade(m, 85, 105, { ok: "Stange bis zur Brust ziehen", bad: "Weiter runterziehen" })),
      end((m) => grade(m, 150, 135, { ok: "Oben ganz strecken", bad: "Arme oben strecken" }, true)),
      frame(({ pose }) => grade(pose.lean, 30, 40, { ok: "Weniger zur\xFCcklehnen", bad: "Nicht so weit zur\xFCcklehnen" }), ["side"])
    ]
  },
  {
    id: "straightarm",
    label: "\xDCberz\xFCge am Kabel",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Arme und Oberk\xF6rper im Bild.",
    direction: "down",
    minRom: 50,
    required: ["shoulder", "elbow", "wrist", "hip"],
    metric: (p) => p.angle(p.side, "hip", "shoulder", "wrist"),
    rules: [
      extreme((m) => grade(m, 38, 58, { ok: "Bis zu den Oberschenkeln ziehen", bad: "Weiter nach unten ziehen" })),
      frame(({ pose }) => grade(pose.angle(pose.side, "shoulder", "elbow", "wrist"), 145, 125, { ok: "Arme fast gestreckt lassen", bad: "Arme nicht beugen" }, true))
    ]
  },
  {
    id: "chestpress",
    label: "Brustpresse",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Arme und Oberk\xF6rper im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow", "wrist"],
    metric: (p) => p.angle(p.side, "shoulder", "elbow", "wrist"),
    rules: [
      extreme((m) => grade(m, 95, 112, { ok: "Weiter zur\xFCck bis zur Brust", bad: "Zu kurz, weiter zur\xFCck" })),
      end((m) => grade(m, 155, 140, { ok: "Vorne Arme strecken", bad: "Arme vorne strecken" }, true))
    ]
  },
  {
    id: "seatedrow",
    label: "Rudern sitzend",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Oberk\xF6rper und Arme im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow", "wrist", "hip"],
    metric: elbowMin,
    path: "bar",
    rules: [
      extreme((m) => grade(m, 95, 112, { ok: "Griff bis zum Bauch ziehen", bad: "Weiter zum K\xF6rper ziehen" })),
      end((m) => grade(m, 145, 130, { ok: "Vorne Arme strecken", bad: "Arme vorne ganz strecken" }, true)),
      swingRule("swing", 10, 18, "Oberk\xF6rper ruhig halten")
    ]
  },
  {
    id: "fly",
    label: "Fliegende",
    equipment: "any",
    recommended: "front",
    views: ["front", "diagonal", "side"],
    setup: "Von vorne oder schr\xE4g filmen, beide Arme im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow"],
    metric: (p) => p.armSpread,
    path: "dumbbells",
    rules: [
      extreme((m) => grade(m, 50, 75, { ok: "H\xE4nde weiter zusammenf\xFChren", bad: "Arme ganz zusammenf\xFChren" })),
      frame(({ pose }) => grade(avg22(pose.angles("shoulder", "elbow", "wrist")), 128, 108, { ok: "Ellbogen nur leicht beugen", bad: "Arme nicht so stark beugen" }, true))
    ]
  },
  {
    id: "reversefly",
    label: "Reverse Fly",
    equipment: "any",
    recommended: "front",
    views: ["front", "diagonal", "side"],
    setup: "Von vorne oder hinten filmen, beide Arme im Bild.",
    direction: "up",
    minRom: 40,
    required: ["shoulder", "elbow"],
    metric: (p) => p.armSpread,
    path: "dumbbells",
    rules: [
      extreme((m) => grade(m, 140, 115, { ok: "Arme weiter \xF6ffnen", bad: "Arme ganz nach au\xDFen f\xFChren" }, true)),
      frame(({ pose }) => grade(avg22(pose.angles("shoulder", "elbow", "wrist")), 140, 118, { ok: "Arme gestreckt lassen", bad: "Arme nicht beugen" }, true))
    ]
  },
  {
    id: "shrug",
    label: "Shrugs",
    equipment: "dumbbell",
    recommended: "front",
    views: ["front", "diagonal", "side"],
    setup: "Von vorne filmen, Kopf, Schultern und Arme im Bild.",
    direction: "down",
    minRom: 7,
    stableTol: 2.5,
    required: ["shoulder", "elbow", "wrist"],
    // distance shoulders → nose in % torso length; shrugging makes it smaller
    metric: (p) => (p.mid("shoulder").y - p.nose().y) / p.torsoLen * 100,
    rules: [
      { id: "height", when: "extreme", check: ({ metric, rest }) => grade(rest - metric, 10, 7, { ok: "Schultern h\xF6her ziehen", bad: "Schultern ganz hochziehen" }, true) },
      frame(({ pose }) => grade(min2(pose.angles("shoulder", "elbow", "wrist")), 150, 135, { ok: "Arme gestreckt lassen", bad: "Nicht mit den Armen ziehen" }, true))
    ]
  },
  {
    id: "tricepsdown",
    label: "Trizepsdr\xFCcken",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal", "front"],
    setup: "Seitlich filmen, Oberk\xF6rper und Arme im Bild.",
    direction: "up",
    minRom: 45,
    required: ["shoulder", "elbow", "wrist", "hip"],
    metric: elbowAngle,
    rules: [
      extreme((m) => grade(m, 158, 143, { ok: "Unten ganz strecken", bad: "Arme unten komplett strecken" }, true)),
      frame(({ pose }) => grade(pose.upperArmToTorso(pose.side), 25, 40, { ok: "Ellbogen am K\xF6rper fixieren", bad: "Ellbogen nicht nach vorne bewegen" }), ["side", "diagonal"]),
      swingRule("swing", 10, 18, "Oberk\xF6rper ruhig halten")
    ]
  },
  {
    id: "tricepsoverhead",
    label: "Trizepsstrecken \xFCber Kopf",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal", "front"],
    setup: "Seitlich filmen, Arme \xFCber dem Kopf im Bild.",
    direction: "up",
    minRom: 45,
    required: ["shoulder", "elbow", "wrist"],
    metric: elbowAngle,
    rules: [
      extreme((m) => grade(m, 155, 140, { ok: "Oben ganz strecken", bad: "Arme oben komplett strecken" }, true)),
      frame(({ pose }) => {
        const e = pose.img(pose.side, "elbow");
        const s = pose.img(pose.side, "shoulder");
        return grade(vecAngle({ x: e.x - s.x, y: e.y - s.y, z: 0 }, { x: 0, y: -1, z: 0 }), 32, 48, { ok: "Ellbogen nach oben richten", bad: "Oberarme senkrecht halten" });
      }, ["side", "diagonal"])
    ]
  },
  {
    id: "skullcrusher",
    label: "French Press",
    equipment: "barbell",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich auf Bankh\xF6he filmen, Arme und Kopf im Bild.",
    direction: "up",
    minRom: 45,
    required: ["shoulder", "elbow", "wrist"],
    metric: (p) => p.angle(p.side, "shoulder", "elbow", "wrist"),
    path: "bar",
    rules: [
      extreme((m) => grade(m, 150, 135, { ok: "Arme oben strecken", bad: "Arme oben komplett strecken" }, true)),
      frame(({ pose, start }) => start ? grade(Math.abs(pose.upperArmToTorso(pose.side) - start.upperArmToTorso(start.side)), 15, 25, { ok: "Oberarme ruhig halten", bad: "Nur die Unterarme bewegen" }) : null)
    ]
  },
  {
    id: "preacher",
    label: "Scottcurls",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Arme und Polster im Bild.",
    direction: "down",
    minRom: 50,
    required: ["shoulder", "elbow", "wrist"],
    metric: (p) => p.angle(p.side, "shoulder", "elbow", "wrist"),
    path: "bar",
    rules: [
      extreme((m) => grade(m, 60, 80, { ok: "Weiter hochcurlen", bad: "Ganz hochcurlen" })),
      end((m) => grade(m, 140, 125, { ok: "Unten weiter strecken", bad: "Arme unten strecken" }, true))
    ]
  },
  {
    id: "wristcurl",
    label: "Unterarmcurls",
    equipment: "dumbbell",
    recommended: "side",
    views: ["side", "diagonal", "front"],
    setup: "Seitlich und nah filmen, Unterarm und Hand im Bild.",
    direction: "auto",
    minRom: 20,
    stableTol: 4,
    required: ["elbow", "wrist", "index"],
    metric: (p) => p.angle(p.side, "elbow", "wrist", "index"),
    rules: []
  },
  // ---------- leg isolation
  {
    id: "legext",
    label: "Beinstrecker",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, H\xFCfte, Knie und F\xFC\xDFe im Bild.",
    direction: "up",
    minRom: 40,
    required: ["hip", "knee", "ankle"],
    metric: (p) => p.angle(p.side, "hip", "knee", "ankle"),
    rules: [extreme((m) => grade(m, 160, 145, { ok: "Oben ganz strecken", bad: "Beine oben komplett strecken" }, true))]
  },
  {
    id: "legcurl",
    label: "Beinbeuger",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, H\xFCfte, Knie und F\xFC\xDFe im Bild.",
    direction: "down",
    minRom: 40,
    required: ["hip", "knee", "ankle"],
    metric: (p) => p.angle(p.side, "hip", "knee", "ankle"),
    rules: [
      extreme((m) => grade(m, 82, 100, { ok: "Weiter anfersen", bad: "Fersen weiter zum Po ziehen" })),
      end((m) => grade(m, 150, 135, { ok: "Unten weiter strecken", bad: "Beine unten strecken" }, true))
    ]
  },
  {
    id: "abduction",
    label: "Abduktoren",
    equipment: "any",
    recommended: "front",
    views: ["front", "diagonal"],
    setup: "Von vorne filmen, H\xFCfte und Knie im Bild.",
    direction: "up",
    minRom: 25,
    bothSides: true,
    required: ["hip", "knee"],
    metric: kneeSpread,
    rules: []
  },
  {
    id: "adduction",
    label: "Adduktoren",
    equipment: "any",
    recommended: "front",
    views: ["front", "diagonal"],
    setup: "Von vorne filmen, H\xFCfte und Knie im Bild.",
    direction: "down",
    minRom: 25,
    bothSides: true,
    required: ["hip", "knee"],
    metric: kneeSpread,
    rules: []
  },
  {
    id: "calf",
    label: "Wadenheben",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich und tief filmen, F\xFC\xDFe gro\xDF im Bild.",
    direction: "up",
    minRom: 8,
    stableTol: 3,
    required: ["ankle", "heel", "foot"],
    // heel lift: angle of the heel→toe line against the floor (image)
    metric: (p) => {
      const h = p.img(p.side, "heel");
      const f = p.img(p.side, "foot");
      return Math.atan2(f.y - h.y, Math.abs(f.x - h.x) || 1e-6) * 180 / Math.PI;
    },
    rules: [{ id: "height", when: "extreme", check: ({ metric, rest }) => grade(metric - rest, 16, 11, { ok: "H\xF6her auf die Zehen", bad: "Ganz hoch auf die Zehenspitzen" }, true) }]
  },
  // ---------- core
  {
    id: "crunch",
    label: "Crunch",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, Oberk\xF6rper und H\xFCfte im Bild.",
    direction: "down",
    minRom: 20,
    required: ["shoulder", "hip", "knee"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "knee"),
    rules: [{ id: "rom", when: "extreme", check: ({ metric, rest }) => grade(rest - metric, 30, 22, { ok: "Weiter einrollen", bad: "Oberk\xF6rper weiter einrollen" }, true) }]
  },
  {
    id: "legraise",
    label: "Beinheben",
    equipment: "bodyweight",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich filmen, ganzer K\xF6rper im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "hip", "knee"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "knee"),
    rules: [extreme((m) => grade(m, 100, 125, { ok: "Beine h\xF6her heben", bad: "Beine mindestens auf H\xFCfth\xF6he" })), swingRule("swing", 10, 18, "Nicht schwingen")]
  },
  {
    id: "abwheel",
    label: "Ab Wheel",
    equipment: "bodyweight",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich auf Bodenh\xF6he filmen, ganzer K\xF6rper im Bild.",
    direction: "up",
    minRom: 35,
    required: ["shoulder", "wrist", "hip", "knee"],
    metric: (p) => p.angle(p.side, "hip", "shoulder", "wrist"),
    rules: [frame(({ pose }) => grade(pose.angle(pose.side, "shoulder", "hip", "knee"), 150, 135, { ok: "Bauch anspannen", bad: "H\xFCfte nicht durchh\xE4ngen lassen" }, true))]
  },
  {
    id: "plank",
    label: "Unterarmst\xFCtz",
    equipment: "bodyweight",
    recommended: "side",
    views: ["side", "diagonal"],
    setup: "Seitlich auf Bodenh\xF6he filmen, ganzer K\xF6rper im Bild.",
    direction: "down",
    minRom: 10,
    mode: "hold",
    required: ["shoulder", "hip", "ankle"],
    metric: (p) => p.angle(p.side, "shoulder", "hip", "ankle"),
    // body (shoulder → ankle) roughly horizontal, also when the hips sag
    inPosition: (p) => {
      const sh = p.img(p.side, "shoulder");
      const an = p.img(p.side, "ankle");
      return vecAngle({ x: sh.x - an.x, y: sh.y - an.y, z: 0 }, { x: 0, y: -1, z: 0 }) >= 55;
    },
    rules: [
      {
        id: "body-line",
        when: "frame",
        always: true,
        check: ({ pose }) => {
          const s = pose.side;
          const sh = pose.img(s, "shoulder");
          const an = pose.img(s, "ankle");
          const hip = pose.img(s, "hip");
          const lineY = sh.y + (an.y - sh.y) * (hip.x - sh.x) / (an.x - sh.x || 1e-6);
          return grade(pose.angle(s, "shoulder", "hip", "ankle"), 165, 155, { ok: "K\xF6rper gerade halten", bad: hip.y > lineY ? "H\xFCfte h\xE4ngt durch" : "H\xFCfte zu hoch" }, true);
        }
      }
    ]
  },
  {
    id: "facepull",
    label: "Face Pulls",
    equipment: "any",
    recommended: "side",
    views: ["side", "diagonal", "front"],
    setup: "Seitlich oder von vorne filmen, Kopf und Arme im Bild.",
    direction: "down",
    minRom: 40,
    required: ["shoulder", "elbow", "wrist"],
    metric: elbowMin,
    path: "dumbbells",
    rules: [
      { id: "face", when: "extreme", check: ({ pose }) => Math.min(pose.img("left", "wrist").y, pose.img("right", "wrist").y) <= pose.nose().y + 0.12 * pose.torsoLen ? { status: "good" } : { status: "ok", cue: "Seil Richtung Stirn ziehen" } },
      { id: "elbows", when: "extreme", check: ({ pose }) => pose.img(pose.side, "elbow").y <= pose.img(pose.side, "shoulder").y + 0.12 * pose.torsoLen ? { status: "good" } : { status: "ok", cue: "Ellbogen hoch halten" } }
    ]
  },
  {
    id: "free",
    label: "Freier Modus",
    equipment: "any",
    recommended: "side",
    views: ["side", "front", "diagonal"],
    setup: "Tippe im Bild auf Stange, Hantel oder Scheibe. Ohne Antippen z\xE4hlt die App deine H\xE4nde.",
    direction: "auto",
    minRom: 22,
    required: ["shoulder", "hip"],
    // vertical position of the hands or hips in % torso length, whichever moves (see analyzer)
    metric: () => null,
    path: "dumbbells",
    rules: []
  }
];
var FORM_EXERCISE_MAP = Object.fromEntries(FORM_EXERCISES.map((e) => [e.id, e]));
var LIFT_ON_WAY_BACK = /* @__PURE__ */ new Set(["squat", "bench", "pushup", "lunge", "legpress", "rdl", "dips", "chestpress", "abwheel"]);
var liftPhase = (id) => LIFT_ON_WAY_BACK.has(id) ? "back" : "out";
var FORM_FOR_EXERCISE = {
  "bench-press": "bench",
  "incline-bench-press": "bench",
  "db-bench-press": "bench",
  "incline-db-press": "bench",
  "machine-chest-press": "chestpress",
  "smith-incline-press": "bench",
  "cable-fly": "fly",
  "pec-deck": "fly",
  "db-fly": "fly",
  dips: "dips",
  "push-up": "pushup",
  deadlift: "deadlift",
  "barbell-row": "row",
  "db-row": "row",
  "pull-up": "pullup",
  "chin-up": "pullup",
  "lat-pulldown": "pulldown",
  "close-grip-pulldown": "pulldown",
  "seated-cable-row": "seatedrow",
  "machine-row": "seatedrow",
  "straight-arm-pulldown": "straightarm",
  shrug: "shrug",
  "back-extension": "backext",
  "overhead-press": "ohp",
  "db-shoulder-press": "ohp",
  "machine-shoulder-press": "ohp",
  "lateral-raise": "lateral",
  "cable-lateral-raise": "lateral",
  "reverse-fly": "reversefly",
  "face-pull": "facepull",
  "barbell-curl": "curl",
  "db-curl": "curl",
  "hammer-curl": "curl",
  "cable-curl": "curl",
  "preacher-curl": "preacher",
  "triceps-pushdown": "tricepsdown",
  "overhead-triceps-extension": "tricepsoverhead",
  "db-triceps-extension": "tricepsoverhead",
  "skull-crusher": "skullcrusher",
  "close-grip-bench": "bench",
  "wrist-curl": "wristcurl",
  squat: "squat",
  "front-squat": "squat",
  "hack-squat": "legpress",
  "leg-press": "legpress",
  "bulgarian-split-squat": "lunge",
  lunge: "lunge",
  "leg-extension": "legext",
  "romanian-deadlift": "rdl",
  "db-romanian-deadlift": "rdl",
  "lying-leg-curl": "legcurl",
  "seated-leg-curl": "legcurl",
  "hip-thrust": "hipthrust",
  "hip-abduction": "abduction",
  "hip-adduction": "adduction",
  "standing-calf-raise": "calf",
  "seated-calf-raise": "calf",
  "goblet-squat": "squat",
  "kb-swing": "kbswing",
  plank: "plank",
  "cable-crunch": "crunch",
  "hanging-leg-raise": "legraise",
  "ab-wheel": "abwheel",
  "band-pull-apart": "reversefly"
};
function formIdFor(id) {
  if (!id) return "free";
  if (id in FORM_FOR_EXERCISE) return FORM_FOR_EXERCISE[id];
  if (id in FORM_EXERCISE_MAP) return id;
  return "free";
}

// src/form/analyzer.ts
var SEVERITY = { good: 0, ok: 1, bad: 2 };
var worse = (a, b) => !a ? b : !b ? a : SEVERITY[b.status] > SEVERITY[a.status] ? b : a;
var STATUS_LABEL_DE = { good: "Sauber", ok: "Okay", bad: "Korrigieren", none: "Nicht erkannt" };
var ALPHA = 0.35;
var STABLE_MS = 300;
var GRACE_MS = 700;
var HIST_MS = 3e3;
var REP_TIMEOUT_MS = 15e3;
var BANNER_MS = 1800;
var DEBOUNCE_FRAMES = 3;
var SPEED_FROM = 0.3;
var SPEED_TO = 0.85;
function liftSpeed(track, range2, phase) {
  if (!(range2 > 0) || track.length < 4) return null;
  const lo = range2 * SPEED_FROM;
  const hi = range2 * SPEED_TO;
  const at = (i, level) => {
    const a = track[i - 1];
    const b = track[i];
    return a.t + (level - a.d) / (b.d - a.d || 1) * (b.t - a.t);
  };
  let from = null;
  let to = null;
  if (phase === "out") {
    for (let i = 1; i < track.length && to === null; i++) {
      if (track[i - 1].d < lo && track[i].d >= lo) from = at(i, lo);
      if (track[i - 1].d < hi && track[i].d >= hi) to = at(i, hi);
    }
    from ??= track[0].d >= lo ? track[0].t : null;
  } else {
    for (let i = track.length - 1; i > 0 && from === null; i--) {
      if (track[i - 1].d > lo && track[i].d <= lo) to = at(i, lo);
      if (track[i - 1].d >= hi && track[i].d < hi) from = at(i, hi);
    }
    to ??= track[track.length - 1].t;
  }
  if (from === null || to === null || to - from < 40) return null;
  return Math.round((hi - lo) / ((to - from) / 1e3) * 10) / 10;
}
var MAX_TRAIL = 150;
function createFormAnalyzer(id) {
  const ex2 = FORM_EXERCISE_MAP[id];
  const fixedDir = ex2.direction === "up" ? 1 : -1;
  let ema = null;
  let stableSince = null;
  let stableMin = 0;
  let stableMax = 0;
  let rest = null;
  let restGuessed = false;
  let phase = "rest";
  let dir = fixedDir;
  let lockedDir = null;
  let extreme2 = 0;
  let extremeCtx = null;
  let repStart = 0;
  let turnAt = 0;
  let startLean = 0;
  let startPose = null;
  let holdMs = 0;
  let lastHoldT = null;
  let repWorst = null;
  const results = [];
  let lastRep = null;
  let lastRepAt = -Infinity;
  let shown = "good";
  let shownCue = null;
  let pending = null;
  let pendingCount = 0;
  let trails = [];
  let track = [];
  let settle = null;
  let scale = null;
  let freeKey = "wrist";
  const freeHist = [];
  let romScale = 1;
  const minRom = () => ex2.minRom * romScale;
  const hist = [];
  let lastVisibleAt = -Infinity;
  let lastFb = null;
  let partialNow = false;
  let lastPose = null;
  const applies = (r, view) => !r.views || r.views.includes(view);
  function inferRest(pose, need) {
    if (ex2.direction === "auto" || hist.length < 3) return;
    let hi = -Infinity;
    let lo = Infinity;
    for (const h of hist) {
      hi = Math.max(hi, h.v);
      lo = Math.min(lo, h.v);
    }
    if (hi - lo < need) return;
    rest = fixedDir === -1 ? hi : lo;
    restGuessed = true;
    startLean = pose.leanSigned;
    startPose = pose;
  }
  function finalizeSettle(t) {
    if (!settle) return;
    const end2 = evalRules("end", { pose: settle.ctx, metric: settle.best, rest: rest ?? settle.best, startLean, start: startPose });
    const all = worse(settle.worst, end2);
    if (all && all.status !== settle.result.status) {
      settle.result.status = all.status;
      settle.result.cue = all.cue ?? "Ausf\xFChrung pr\xFCfen";
      if (t - lastRepAt < BANNER_MS) show(settle.result.status, settle.result.cue, true);
    }
    if (rest !== null && Number.isFinite(settle.best)) {
      rest = settle.best;
      restGuessed = false;
      startLean = settle.ctx.leanSigned;
      startPose = settle.ctx;
    }
    settle = null;
  }
  function evalRules(when, ctx, onlyAlways = false) {
    let worst = null;
    for (const r of ex2.rules) {
      if (r.when !== when || !applies(r, ctx.pose.view) || onlyAlways && !r.always) continue;
      worst = worse(worst, r.check(ctx));
    }
    if (partialNow && worst?.status === "bad") return { ...worst, status: "ok" };
    return worst;
  }
  function freeMetric(p, frame2) {
    scale = scale === null ? p.torsoLen : scale + 0.02 * (p.torsoLen - scale);
    const v = {};
    for (const k of ["wrist", "hip", "shoulder"]) {
      if (p.vis("left", k) >= 0.5 || p.vis("right", k) >= 0.5) v[k] = p.mid(k).y / scale * 100;
    }
    freeHist.push({ t: frame2.t, v });
    while (freeHist.length && frame2.t - freeHist[0].t > 4e3) freeHist.shift();
    if (phase === "rest") {
      const range2 = (k) => {
        const xs = freeHist.map((h) => h.v[k]).filter((x) => x !== void 0);
        return xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
      };
      const best = ["wrist", "hip", "shoulder"].reduce((a, k) => range2(k) > range2(a) ? k : a, freeKey);
      if (best !== freeKey && range2(best) > minRom() && range2(best) > 1.5 * range2(freeKey)) {
        freeKey = best;
        ema = rest = null;
        lockedDir = null;
      }
    }
    return v[freeKey] ?? null;
  }
  function pushTrail(p, frame2) {
    if (!ex2.path) return;
    const pt = (i) => ({ x: frame2.image[i]?.x ?? 0, y: frame2.image[i]?.y ?? 0 });
    const lw = pt(15);
    const rw = pt(16);
    const points = ex2.path === "dumbbells" ? [lw, rw] : [p.view === "side" ? p.side === "left" ? lw : rw : { x: (lw.x + rw.x) / 2, y: (lw.y + rw.y) / 2 }];
    if (trails.length !== points.length) trails = points.map(() => []);
    points.forEach((q, i) => {
      trails[i].push(q);
      if (trails[i].length > MAX_TRAIL) trails[i].shift();
    });
  }
  function show(candidate, cue, immediate = false) {
    if (immediate || candidate === shown) {
      shown = candidate;
      shownCue = cue;
      pending = null;
      pendingCount = 0;
      return;
    }
    if (candidate === pending) pendingCount++;
    else {
      pending = candidate;
      pendingCount = 1;
    }
    if (pendingCount >= DEBOUNCE_FRAMES) {
      shown = candidate;
      shownCue = cue;
      pending = null;
      pendingCount = 0;
    }
  }
  function update(frame2) {
    const pose = new PoseCtx(frame2, ex2.required);
    const t = frame2.t;
    const base = { reps: results.length, lastRep, trails, rep: null, holdMs };
    const both = !!ex2.bothSides && pose.view !== "side";
    let visible = pose.visible(ex2.required, both);
    partialNow = false;
    if (!visible && ex2.id !== "free") {
      partialNow = pose.partlyVisible(ex2.required, both) || both && pose.visible(ex2.required, false);
      visible = partialNow;
    }
    const raw = visible ? ex2.id === "free" ? freeMetric(pose, frame2) : ex2.metric(pose) : null;
    if (raw === null || !Number.isFinite(raw)) {
      if (lastFb && t - lastVisibleAt < GRACE_MS) return { ...lastFb, rep: null };
      stableSince = null;
      lastHoldT = null;
      hist.length = 0;
      return { ...base, visible: false, view: visible ? pose.view : null, status: "none", cue: "Ganzen K\xF6rper ins Bild bringen", phase, ready: rest !== null, metric: null };
    }
    lastVisibleAt = t;
    lastPose = pose;
    ema = ema === null ? raw : ema + ALPHA * (raw - ema);
    if (ex2.mode === "hold") return lastFb = updateHold(pose, t, base);
    hist.push({ t, v: ema });
    while (hist.length && t - hist[0].t > HIST_MS) hist.shift();
    const stableTol = ex2.stableTol ?? (ex2.id === "free" ? 4 : 6);
    if (stableSince === null || Math.max(stableMax, ema) - Math.min(stableMin, ema) > stableTol) {
      stableSince = t;
      stableMin = stableMax = ema;
    } else {
      stableMin = Math.min(stableMin, ema);
      stableMax = Math.max(stableMax, ema);
    }
    const stable = (ms) => stableSince !== null && t - stableSince >= ms;
    const ctx = (p, metric) => ({ pose: p, metric, rest: rest ?? metric, startLean, start: startPose });
    let completed = null;
    const finishSettle = () => finalizeSettle(t);
    if (settle) {
      if (settle.dir * (ema - settle.best) < 0) {
        settle.best = ema;
        settle.ctx = pose;
      }
      if (stable(200) || t - settle.since > 1500) finishSettle();
    }
    if (phase === "rest") {
      if (stable(STABLE_MS)) {
        rest = (stableMin + stableMax) / 2;
        restGuessed = false;
        startLean = pose.leanSigned;
        startPose = pose;
      } else if (rest !== null && ex2.direction !== "auto" && -fixedDir * (ema - rest) > (restGuessed ? 0 : minRom() * 0.35)) {
        rest = ema;
        restGuessed = true;
        startLean = pose.leanSigned;
        startPose = pose;
      }
      if (rest === null) inferRest(pose, minRom() * 0.8);
      if (rest !== null) {
        const d = ex2.direction !== "auto" ? fixedDir : lockedDir ?? (Math.sign(ema - rest) || 1);
        const turned = !settle || d * (ema - settle.best) > Math.max(5, minRom() * 0.15);
        if (turned && d * (ema - rest) > minRom() * 0.35) {
          phase = "out";
          dir = d;
          extreme2 = ema;
          extremeCtx = pose;
          repStart = t;
          repWorst = null;
          trails = [];
          track = hist.slice(-4).map((h) => ({ t: h.t, d: d * (h.v - rest) }));
        }
      }
    } else if (rest !== null) {
      const exc = () => dir * (extreme2 - rest);
      if (track.length < 900) track.push({ t, d: dir * (ema - rest) });
      if (phase === "out") {
        if (dir * (ema - extreme2) > 0) {
          extreme2 = ema;
          extremeCtx = pose;
        }
        if (dir * (extreme2 - ema) > Math.max(5, exc() * 0.15)) {
          if (exc() >= minRom()) {
            phase = "back";
            turnAt = t;
            repWorst = worse(repWorst, evalRules("extreme", ctx(extremeCtx ?? pose, extreme2)));
          } else if (dir * (ema - rest) < minRom() * 0.2) {
            phase = "rest";
          }
        }
      } else if (phase === "back") {
        if (dir * (ema - extreme2) > 0) {
          extreme2 = ema;
          extremeCtx = pose;
          phase = "out";
        } else if (dir * (ema - rest) < exc() * 0.3) {
          completed = {
            index: results.length + 1,
            status: repWorst?.status ?? "good",
            cue: repWorst && repWorst.status !== "good" ? repWorst.cue ?? "Ausf\xFChrung pr\xFCfen" : "Saubere Wiederholung",
            extreme: Math.round(extreme2),
            outMs: Math.max(0, turnAt - repStart),
            backMs: Math.max(0, t - turnAt),
            t,
            // free mode: the metric is a height in the image (down = larger), lifting = upwards
            speed: liftSpeed(track, exc(), ex2.id === "free" ? dir === -1 ? "out" : "back" : liftPhase(ex2.id))
          };
          results.push(completed);
          lastRep = completed;
          lastRepAt = t;
          settle = { result: completed, worst: repWorst, best: ema, ctx: pose, since: t, dir };
          lockedDir = dir;
          phase = "rest";
        }
      }
      if (phase !== "rest" && t - repStart > REP_TIMEOUT_MS) {
        phase = "rest";
        rest = null;
      }
    }
    if (settle && phase === "out" && !completed) finishSettle();
    const moving = phase !== "rest";
    if (moving) pushTrail(pose, frame2);
    const live = rest !== null ? evalRules("frame", ctx(pose, ema), !moving) : null;
    if (moving) repWorst = worse(repWorst, live);
    let candidate = "good";
    let cue = null;
    if (completed) {
      show(completed.status, completed.cue, true);
    } else {
      if (moving) {
        candidate = live?.status ?? "good";
        cue = live?.cue ?? null;
      } else if (lastRep && t - lastRepAt < BANNER_MS) {
        candidate = lastRep.status;
        cue = lastRep.cue;
      } else {
        candidate = live?.status ?? "good";
        cue = live?.cue ?? (rest === null ? "Kurz ruhig in der Startposition halten" : partialNow ? "Teilweise verdeckt, z\xE4hlt weiter" : null);
      }
      if (!ex2.views.includes(pose.view)) {
        cue = cue ?? (ex2.recommended === "front" ? "Frontal zur Kamera stellen" : "Seitlich zur Kamera stellen");
        if (candidate === "good") candidate = "ok";
      }
      show(candidate, cue);
    }
    lastFb = { ...base, rep: completed, reps: results.length, lastRep, visible: true, view: pose.view, status: shown, cue: shownCue, phase, ready: rest !== null, metric: Math.round(ema), partial: partialNow };
    return lastFb;
  }
  function learn(delta) {
    if (delta > 0) {
      romScale = Math.max(0.55, romScale * 0.85);
      if (rest === null && lastPose) inferRest(lastPose, minRom() * 0.6);
    } else if (delta < 0) romScale = Math.min(1.4, romScale * 1.1);
  }
  function updateHold(pose, t, base) {
    const live = evalRules("frame", { pose, metric: ema, rest: ema, startLean, start: startPose });
    const inPos = ex2.inPosition ? ex2.inPosition(pose) : true;
    const counting = inPos && live?.status !== "bad";
    if (counting && lastHoldT !== null) holdMs += Math.min(250, t - lastHoldT);
    lastHoldT = counting ? t : null;
    show(inPos ? live?.status ?? "good" : "ok", inPos ? live?.cue ?? (counting ? "Halten" : null) : "In die St\xFCtzposition gehen");
    return { ...base, holdMs, visible: true, view: pose.view, status: shown, cue: shownCue, phase: "rest", ready: true, metric: Math.round(ema) };
  }
  function summary() {
    finalizeSettle(Infinity);
    const avg3 = (xs) => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
    return {
      exercise: id,
      reps: results.length,
      good: results.filter((r) => r.status === "good").length,
      ok: results.filter((r) => r.status === "ok").length,
      bad: results.filter((r) => r.status === "bad").length,
      avgOutMs: avg3(results.map((r) => r.outMs)),
      avgBackMs: avg3(results.map((r) => r.backMs)),
      results: [...results],
      holdMs: Math.round(holdMs)
    };
  }
  function reset() {
    ema = rest = null;
    restGuessed = false;
    stableSince = null;
    phase = "rest";
    results.length = 0;
    lastRep = null;
    lastRepAt = -Infinity;
    trails = [];
    track = [];
    settle = null;
    lockedDir = null;
    startPose = null;
    holdMs = 0;
    lastHoldT = null;
    shown = "good";
    shownCue = null;
    freeHist.length = 0;
    scale = null;
    hist.length = 0;
    lastFb = null;
    lastVisibleAt = -Infinity;
  }
  return { exercise: ex2, update, summary, reset, learn, sensitivity: () => romScale };
}

// src/form/objectTracker.ts
function toGray(rgba, width, height) {
  const data = new Float32Array(width * height);
  for (let i = 0, j = 0; i < data.length; i++, j += 4) data[i] = 0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2];
  return { data, width, height };
}
var ObjectTracker = class {
  size;
  radius;
  tpl = new Float32Array(0);
  tplNorm = 0;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  misses = 0;
  active = false;
  constructor(opts = {}) {
    this.size = opts.patch ?? 21;
    this.radius = opts.search ?? 18;
  }
  patch(f, cx, cy, out) {
    const h = this.size >> 1;
    if (cx - h < 0 || cy - h < 0 || cx + h >= f.width || cy + h >= f.height) return false;
    let k = 0;
    for (let y = cy - h; y <= cy + h; y++) for (let x = cx - h; x <= cx + h; x++) out[k++] = f.data[y * f.width + x];
    return true;
  }
  setTemplate(p) {
    let mean = 0;
    for (const v of p) mean += v;
    mean /= p.length;
    let n = 0;
    this.tpl = new Float32Array(p.length);
    for (let i = 0; i < p.length; i++) {
      this.tpl[i] = p[i] - mean;
      n += this.tpl[i] * this.tpl[i];
    }
    this.tplNorm = Math.sqrt(n);
  }
  /** start at a tap; snaps to the most textured spot nearby (flat areas cannot be tracked) */
  start(f, x, y) {
    const buf = new Float32Array(this.size * this.size);
    let best = -1;
    let bx = Math.round(x);
    let by = Math.round(y);
    for (let dy = -6; dy <= 6; dy += 2)
      for (let dx = -6; dx <= 6; dx += 2) {
        if (!this.patch(f, Math.round(x) + dx, Math.round(y) + dy, buf)) continue;
        let m = 0;
        for (const v of buf) m += v;
        m /= buf.length;
        let varSum = 0;
        for (const v of buf) varSum += (v - m) * (v - m);
        const score = varSum - (dx * dx + dy * dy) * 2;
        if (score > best) {
          best = score;
          bx = Math.round(x) + dx;
          by = Math.round(y) + dy;
        }
      }
    if (best <= 0 || !this.patch(f, bx, by, buf)) return this.active = false;
    if (best / buf.length < 25) return this.active = false;
    this.setTemplate(buf);
    this.x = bx;
    this.y = by;
    this.vx = this.vy = 0;
    this.misses = 0;
    return this.active = true;
  }
  ncc(f, cx, cy) {
    const h = this.size >> 1;
    if (cx - h < 0 || cy - h < 0 || cx + h >= f.width || cy + h >= f.height) return -1;
    let sum = 0;
    let sum2 = 0;
    let cross = 0;
    let k = 0;
    for (let y = cy - h; y <= cy + h; y++) {
      const row = y * f.width;
      for (let x = cx - h; x <= cx + h; x++) {
        const v = f.data[row + x];
        sum += v;
        sum2 += v * v;
        cross += v * this.tpl[k++];
      }
    }
    const n = this.tpl.length;
    const varI = sum2 - sum * sum / n;
    if (varI <= 1e-6 || this.tplNorm <= 1e-6) return -1;
    return cross / (Math.sqrt(varI) * this.tplNorm);
  }
  update(f) {
    if (!this.active) return null;
    const lost = this.misses > 8;
    const r = lost ? this.radius * 2 : this.radius;
    const px = Math.round(this.x + (lost ? 0 : this.vx));
    const py = Math.round(this.y + (lost ? 0 : this.vy));
    let best = -2;
    let bx = px;
    let by = py;
    const step = lost ? 3 : 2;
    for (let dy = -r; dy <= r; dy += step)
      for (let dx = -r; dx <= r; dx += step) {
        const s = this.ncc(f, px + dx, py + dy);
        if (s > best) {
          best = s;
          bx = px + dx;
          by = py + dy;
        }
      }
    const cx = bx;
    const cy = by;
    for (let dy = -step; dy <= step; dy++)
      for (let dx = -step; dx <= step; dx++) {
        const s = this.ncc(f, cx + dx, cy + dy);
        if (s > best) {
          best = s;
          bx = cx + dx;
          by = cy + dy;
        }
      }
    if (best < 0.5) {
      this.misses++;
      return { x: this.x, y: this.y, score: Math.max(0, best), lost: this.misses > 8 };
    }
    this.vx = 0.6 * (bx - this.x) + 0.4 * this.vx;
    this.vy = 0.6 * (by - this.y) + 0.4 * this.vy;
    this.x = bx;
    this.y = by;
    this.misses = 0;
    if (best > 0.85) {
      const buf = new Float32Array(this.size * this.size);
      if (this.patch(f, bx, by, buf)) {
        const mixed = new Float32Array(buf.length);
        let mean = 0;
        for (const v of buf) mean += v;
        mean /= buf.length;
        for (let i = 0; i < buf.length; i++) mixed[i] = 0.9 * this.tpl[i] + 0.1 * (buf[i] - mean);
        this.setTemplate(mixed);
      }
    }
    return { x: bx, y: by, score: best, lost: false };
  }
  /** current centre of the followed patch (pixels) */
  get position() {
    return { x: this.x, y: this.y };
  }
  stop() {
    this.active = false;
  }
};
var SEV = { good: 0, ok: 1, bad: 2 };
function createObjectAnalyzer(minRomPct = 6) {
  let ema = null;
  let axis = "y";
  let rest = null;
  let stableSince = null;
  let bandMin = 0;
  let bandMax = 0;
  let phase = "rest";
  let dir = 0;
  let lockedDir = 0;
  let extreme2 = 0;
  let repStart = 0;
  let path = [];
  let track = [];
  let lastPath = [];
  const reps = [];
  let reference = null;
  let aspectNow = 1;
  let lastRepAt = -Infinity;
  const hist = [];
  const value = (p) => (axis === "y" ? p.y : p.x) * 100;
  function inferRest(v) {
    const vs = hist.map(value);
    const turned = (i) => i > 1 && Math.abs(vs[i] - vs[0]) > 1 && Math.abs(v - vs[i]) >= minRomPct;
    const hi = vs.indexOf(Math.max(...vs));
    const lo = vs.indexOf(Math.min(...vs));
    const last = Math.max(turned(hi) ? hi : -1, turned(lo) ? lo : -1);
    if (last > 0) rest = vs[last];
  }
  function resample(pts, n = 16) {
    if (pts.length < 2) return pts;
    const d = [0];
    for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = d[d.length - 1] || 1;
    const out = [];
    let j = 0;
    for (let k = 0; k < n; k++) {
      const target = total * k / (n - 1);
      while (j < d.length - 2 && d[j + 1] < target) j++;
      const f = (target - d[j]) / (d[j + 1] - d[j] || 1);
      out.push({ x: pts[j].x + (pts[j + 1].x - pts[j].x) * f, y: pts[j].y + (pts[j + 1].y - pts[j].y) * f });
    }
    return out;
  }
  function wanderOf(p) {
    if (!p.length) return 0;
    const off = p.map((q) => (axis === "y" ? q.x * aspectNow : q.y) * 100);
    return Math.max(...off) - Math.min(...off);
  }
  function grade2(rom, durationMs, p) {
    if (!reference) return { status: "good", cue: "Saubere Wiederholung" };
    const checks = [];
    const romRatio = rom / reference.rom;
    if (romRatio < 0.7) checks.push({ status: "bad", cue: "Bewegung zu kurz" });
    else if (romRatio < 0.85) checks.push({ status: "ok", cue: "Volle Bewegung ausf\xFChren" });
    const a = resample(p);
    const b = resample(reference.path);
    if (a.length === b.length && a.length > 2) {
      const ca = { x: a.reduce((s, q) => s + q.x, 0) / a.length, y: a.reduce((s, q) => s + q.y, 0) / a.length };
      const cb = { x: b.reduce((s, q) => s + q.x, 0) / b.length, y: b.reduce((s, q) => s + q.y, 0) / b.length };
      const dev = a.reduce((s, q, i) => s + Math.hypot(q.x - ca.x - (b[i].x - cb.x), q.y - ca.y - (b[i].y - cb.y)), 0) / a.length;
      const rel = dev * 100 / Math.max(1, reference.rom);
      const extra = (wanderOf(p) - reference.wander) / Math.max(1, reference.rom);
      if (rel > 0.3 || extra > 0.35) checks.push({ status: "bad", cue: "Bahn deutlich anders, sauber f\xFChren" });
      else if (rel > 0.17 || extra > 0.18) checks.push({ status: "ok", cue: "Bahn gerader f\xFChren" });
    }
    if (durationMs > reference.durationMs * 1.5 && durationMs - reference.durationMs > 350) checks.push({ status: "ok", cue: "Tempo sinkt, Kraft l\xE4sst nach" });
    return checks.reduce((w, c) => SEV[c.status] > SEV[w.status] ? c : w, { status: "good", cue: "Saubere Wiederholung" });
  }
  function update(t, point, aspect) {
    const out = (status, cue, rep = null) => ({
      reps: reps.length,
      status,
      cue,
      rep,
      lastRep: reps[reps.length - 1] ?? null,
      ready: rest !== null,
      trail: phase === "rest" ? lastPath : path
    });
    if (!point) {
      stableSince = null;
      return out("none", "Objekt verloren, neu antippen");
    }
    aspectNow = aspect;
    const p = { x: point.x * aspect, y: point.y };
    ema = ema ? { x: ema.x + 0.4 * (p.x - ema.x), y: ema.y + 0.4 * (p.y - ema.y) } : p;
    hist.push({ t, x: ema.x, y: ema.y });
    while (hist.length && t - hist[0].t > 4e3) hist.shift();
    if (!reps.length && phase === "rest" && hist.length > 10) {
      const range2 = (k) => Math.max(...hist.map((h) => h[k])) - Math.min(...hist.map((h) => h[k]));
      const best = range2("x") > 1.3 * range2("y") ? "x" : "y";
      if (best !== axis) {
        axis = best;
        rest = null;
        stableSince = null;
      }
    }
    const v = value(ema);
    if (stableSince === null || Math.max(bandMax, v) - Math.min(bandMin, v) > 1.2) {
      stableSince = t;
      bandMin = bandMax = v;
    } else {
      bandMin = Math.min(bandMin, v);
      bandMax = Math.max(bandMax, v);
    }
    const stable = stableSince !== null && t - stableSince >= 350;
    const raw = { x: point.x, y: point.y };
    let completed = null;
    if (phase === "rest") {
      if (stable) rest = (bandMin + bandMax) / 2;
      else if (rest !== null && lockedDir && lockedDir * (v - rest) < 0) rest = v;
      else if (rest === null) inferRest(v);
      if (rest !== null) {
        const d = lockedDir || Math.sign(v - rest) || 1;
        if (d * (v - rest) > minRomPct * 0.4) {
          phase = "out";
          dir = d;
          extreme2 = v;
          repStart = t;
          path = [raw];
          track = hist.slice(-4).map((h) => ({ t: h.t, d: d * (value(h) - rest) }));
        }
      }
    } else if (rest !== null) {
      path.push(raw);
      if (track.length < 900) track.push({ t, d: dir * (v - rest) });
      if (path.length > 300) path.shift();
      const exc = dir * (extreme2 - rest);
      if (phase === "out") {
        if (dir * (v - extreme2) > 0) extreme2 = v;
        else if (dir * (extreme2 - v) > Math.max(1, exc * 0.15)) {
          if (exc >= minRomPct) phase = "back";
          else if (dir * (v - rest) < minRomPct * 0.2) phase = "rest";
        }
      } else if (dir * (v - extreme2) > 0) {
        extreme2 = v;
        phase = "out";
      } else if (dir * (v - rest) < exc * 0.25) {
        const rom = Math.abs(extreme2 - rest);
        const durationMs = t - repStart;
        const g = grade2(rom, durationMs, path);
        completed = { index: reps.length + 1, status: g.status, cue: g.cue, rom: Math.round(rom * 10) / 10, durationMs, t, speed: liftSpeed(track, rom, axis === "x" || dir === -1 ? "out" : "back") };
        reps.push(completed);
        lastRepAt = t;
        lastPath = path;
        lockedDir = dir;
        if (!reference) reference = { rom, durationMs, path: [...path], wander: wanderOf(path) };
        else if (reps.length === 2)
          reference = {
            rom: (reference.rom + rom) / 2,
            durationMs: (reference.durationMs + durationMs) / 2,
            path: reference.path,
            wander: Math.min(reference.wander, wanderOf(path))
          };
        rest = v;
        phase = "rest";
      }
      if (phase !== "rest" && t - repStart > 15e3) {
        phase = "rest";
        rest = null;
      }
    }
    const last = reps[reps.length - 1];
    if (completed) return out(completed.status, completed.cue, completed);
    if (last && t - lastRepAt < 1800) return out(last.status, last.cue);
    return out("good", rest === null ? "Kurz ruhig halten" : null);
  }
  function summary() {
    return {
      reps: reps.length,
      good: reps.filter((r) => r.status === "good").length,
      ok: reps.filter((r) => r.status === "ok").length,
      bad: reps.filter((r) => r.status === "bad").length,
      results: [...reps]
    };
  }
  function resume() {
    ema = null;
    rest = null;
    stableSince = null;
    phase = "rest";
    path = [];
    track = [];
    hist.length = 0;
  }
  return { update, summary, resume };
}

// src/form/fatigue.ts
var FATIGUE_MIN_REPS = 4;
function estimateFatigue(speeds) {
  const v = speeds.filter((s) => typeof s === "number" && Number.isFinite(s) && s > 0);
  if (v.length < FATIGUE_MIN_REPS) return null;
  const sorted = [...v].sort((a2, b2) => b2 - a2);
  const best = sorted[0] > sorted[1] * 1.25 ? sorted[1] : (sorted[0] + sorted[1]) / 2;
  const a = v[v.length - 1];
  const b = v[v.length - 2];
  const loss = Math.max(0, Math.min(1 - (a + b) / 2 / best, 1 - Math.max(a, b) / best + 0.1));
  const rir = loss < 0.2 ? 4 : loss < 0.33 ? 3 : loss < 0.43 ? 2 : loss < 0.53 ? 1 : 0;
  return { lossPct: Math.round(loss * 100), rir };
}
var rirText = (rir) => rir >= 4 ? "noch 4 oder mehr" : rir <= 0 ? "keine mehr" : `noch ca. ${rir}`;
function fatigueCue(f, target, said) {
  if (!f || f.rir >= said || f.rir >= 4) return null;
  const words = ["", "eine", "zwei", "drei"];
  if (f.rir <= Math.max(0, target)) return { text: f.rir > 0 ? `Satz beenden, noch etwa ${words[f.rir]} drin` : "Satz beenden", stop: true };
  return { text: f.rir === 1 ? "Noch etwa eine drin" : `Noch etwa ${words[f.rir]} drin`, stop: false };
}

// src/form/history.ts
var graded = (e) => e.good + e.ok + e.bad;
var cleanPct = (e) => graded(e) ? Math.round(e.good / graded(e) * 100) : null;
var dayOf = (iso) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
function techniqueSummary(entries, item) {
  const mine = entries.filter((e) => e.item === item && graded(e) > 0).sort((a, b) => a.at.localeCompare(b.at));
  if (!mine.length) return null;
  const days = /* @__PURE__ */ new Map();
  for (const e of mine) {
    const d = days.get(dayOf(e.at)) ?? { good: 0, ok: 0, bad: 0 };
    days.set(dayOf(e.at), { good: d.good + e.good, ok: d.ok + e.ok, bad: d.bad + e.bad });
  }
  const series = [...days].map(([x, d]) => ({ x, y: cleanPct(d) }));
  const lastPct = series[series.length - 1].y;
  const before = series.slice(-4, -1);
  const prevPct = before.length ? Math.round(before.reduce((s, p) => s + p.y, 0) / before.length) : null;
  const recent = mine.slice(-5);
  const cues = /* @__PURE__ */ new Map();
  for (const e of recent) for (const [c, n] of Object.entries(e.cues)) cues.set(c, (cues.get(c) ?? 0) + n);
  const top = [...cues].sort((a, b) => b[1] - a[1])[0];
  const recentReps = recent.reduce((s, e) => s + graded(e), 0);
  return {
    item,
    label: mine[mine.length - 1].label,
    sets: mine.length,
    reps: mine.reduce((s, e) => s + graded(e), 0),
    lastPct,
    prevPct,
    delta: prevPct === null ? null : lastPct - prevPct,
    lastAt: mine[mine.length - 1].at,
    topCue: top ? { cue: top[0], count: top[1], share: Math.round(top[1] / recentReps * 100) } : null,
    series
  };
}
function techniqueOverview(entries) {
  return [...new Set(entries.map((e) => e.item))].map((i) => techniqueSummary(entries, i)).filter((s) => s !== null).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

// src/training/warmup.ts
var WARMUP_REST_SECONDS = 60;
var BAR_KG = 20;
function warmupSets(ex2, workingWeight, opts = {}) {
  if (!(workingWeight > 0) || ex2.category === "cardio") return [];
  const bar = ex2.equipment === "barbell" || ex2.equipment === "smith";
  const inc = ex2.increment_kg > 0 ? ex2.increment_kg : 2.5;
  if (ex2.is_bodyweight) return opts.alreadyWarm ? [] : [{ weight_kg: 0, reps: 5 }];
  let plan;
  if (ex2.category === "isolation") plan = opts.alreadyWarm ? [] : [[0.5, 10]];
  else if (opts.alreadyWarm) plan = [[0.7, 4]];
  else if (bar && workingWeight >= 100) plan = [[0, 10], [0.4, 6], [0.6, 4], [0.75, 3], [0.88, 1]];
  else if (bar && workingWeight >= 60) plan = [[0, 10], [0.5, 6], [0.7, 4], [0.85, 2]];
  else if (bar && workingWeight >= 40) plan = [[0, 10], [0.75, 4]];
  else plan = [[0.5, 8], [0.75, 4]];
  const out = [];
  for (const [share, reps] of plan) {
    let w = roundToIncrement(workingWeight * share, bar ? 2.5 : inc);
    if (bar && ex2.category !== "isolation") w = Math.max(BAR_KG, w);
    const prev = out[out.length - 1]?.weight_kg ?? 0;
    if (w <= prev || w > workingWeight * 0.92 || w <= 0) continue;
    out.push({ weight_kg: w, reps });
  }
  return out;
}

// src/training/readiness.ts
var ENERGY_LABELS_DE = ["Leer", "M\xFCde", "Okay", "Gut", "Top"];
function readinessLevel(sleepHours, energy) {
  if (sleepHours === null && energy === null) return null;
  let points = 0;
  if (sleepHours !== null) points += sleepHours < 5 ? 2 : sleepHours < 6 ? 1 : 0;
  if (energy !== null) points += energy <= 1 ? 2 : energy === 2 ? 1 : energy >= 4 ? -1 : 0;
  return points >= 3 ? "easy" : points >= 1 ? "lighter" : "normal";
}
function readinessReason(sleepHours, energy) {
  const parts = [];
  if (sleepHours !== null) parts.push(`${sleepHours < 5 ? "unter 5" : formatNumberDE(sleepHours)} h Schlaf`);
  if (energy !== null) parts.push(`Energie: ${ENERGY_LABELS_DE[Math.max(0, Math.min(4, Math.round(energy) - 1))]}`);
  return parts.join(", ");
}
var READINESS_TITLE_DE = {
  normal: "Normal trainieren",
  lighter: "Heute etwas leichter",
  easy: "Heute deutlich leichter"
};
var READINESS_TEXT_DE = {
  normal: "Deine normalen Vorschl\xE4ge gelten.",
  lighter: "Rund 5 % weniger Gewicht, sonst 2 Wiederholungen weniger.",
  easy: "Rund 10 % weniger Gewicht und pro \xDCbung ein Satz weniger."
};
function adjustForReadiness(s, level, cfg) {
  if (level === null || level === "normal" || !s.last || s.kind === "deload" || s.kind === "first_time") return s;
  const inc = cfg.increment_kg > 0 ? cfg.increment_kg : 2.5;
  const base = Math.min(s.weight_kg, s.last.weight_kg);
  const nSets = Math.max(1, cfg.target_sets - (level === "easy" && cfg.target_sets > 1 ? 1 : 0));
  const lastReps = s.last.reps.map((r) => Math.max(1, Math.min(r, cfg.rep_max)));
  const reps = Array.from({ length: nSets }, (_, i) => lastReps[i] ?? lastReps[lastReps.length - 1] ?? cfg.rep_min);
  const target = floorToIncrement(base * (level === "easy" ? 0.9 : 0.95), inc);
  const maxDrop = level === "easy" ? 0.2 : 0.125;
  const lighter = base > 0 && target > 0 && target < base && (base - target) / base <= maxDrop;
  const setsText = nSets < cfg.target_sets ? `, ${nSets} statt ${cfg.target_sets} S\xE4tze` : "";
  if (lighter) {
    return { ...s, kind: "hold", weight_kg: target, reps, rationale: `Heute leichter wegen deiner Tagesform: ${formatKg(target)} statt ${formatKg(s.weight_kg)}${setsText}. Beim n\xE4chsten Mal geht es normal weiter.` };
  }
  return { ...s, kind: "hold", weight_kg: base, reps: reps.map((r) => Math.max(1, r - 2)), rationale: `Heute leichter wegen deiner Tagesform: gleiches Gewicht, 2 Wiederholungen weniger${setsText}. Beim n\xE4chsten Mal geht es normal weiter.` };
}

// src/training/alternatives.ts
var LOAD_INDEX = {
  "bench-press": 100,
  "incline-bench-press": 80,
  "db-bench-press": 36,
  "incline-db-press": 32,
  "machine-chest-press": 80,
  "smith-incline-press": 75,
  "cable-fly": 15,
  "pec-deck": 55,
  "db-fly": 14,
  deadlift: 145,
  "barbell-row": 75,
  "db-row": 36,
  "lat-pulldown": 70,
  "close-grip-pulldown": 70,
  "seated-cable-row": 70,
  "machine-row": 65,
  "straight-arm-pulldown": 30,
  shrug: 36,
  "overhead-press": 55,
  "db-shoulder-press": 22,
  "machine-shoulder-press": 50,
  "lateral-raise": 10,
  "cable-lateral-raise": 7.5,
  "reverse-fly": 40,
  "face-pull": 25,
  "barbell-curl": 35,
  "db-curl": 14,
  "hammer-curl": 16,
  "cable-curl": 30,
  "preacher-curl": 30,
  "triceps-pushdown": 30,
  "overhead-triceps-extension": 25,
  "db-triceps-extension": 20,
  "skull-crusher": 30,
  "close-grip-bench": 82,
  "wrist-curl": 12,
  squat: 125,
  "front-squat": 98,
  "hack-squat": 110,
  "leg-press": 200,
  "bulgarian-split-squat": 20,
  lunge: 20,
  "leg-extension": 55,
  "goblet-squat": 32,
  "romanian-deadlift": 100,
  "db-romanian-deadlift": 36,
  "lying-leg-curl": 45,
  "seated-leg-curl": 50,
  "hip-thrust": 125,
  "hip-abduction": 60,
  "hip-adduction": 60,
  "standing-calf-raise": 90,
  "seated-calf-raise": 50,
  "kb-swing": 20,
  "cable-crunch": 40
};
function transferWeight(from, to, weight) {
  if (to.is_bodyweight) return 0;
  const a = LOAD_INDEX[from.id];
  const b = LOAD_INDEX[to.id];
  if (!a || !b || !(weight > 0)) return null;
  const inc = to.increment_kg > 0 ? to.increment_kg : 2.5;
  return Math.max(inc, floorToIncrement(weight * b / a * 0.85, inc));
}
var RELATED = { back: ["lats"], lats: ["back"], glutes: ["hamstrings"], hamstrings: ["glutes"], lower_back: ["hamstrings", "glutes"], adductors: ["quads"], traps: ["back"], forearms: ["biceps"] };
function alternativesFor(ex2, catalog, opts = {}) {
  const exclude = /* @__PURE__ */ new Set([ex2.id, ...opts.exclude ?? []]);
  const known = new Set(opts.known ?? []);
  const eq = opts.equipment?.length ? /* @__PURE__ */ new Set([...opts.equipment, "bodyweight"]) : null;
  const pattern = FORM_FOR_EXERCISE[ex2.id];
  return catalog.filter((c) => !exclude.has(c.id) && c.category !== "cardio" && (!eq || eq.has(c.equipment))).map((c) => {
    const same = c.primary_muscle === ex2.primary_muscle;
    if (!same && !RELATED[ex2.primary_muscle]?.includes(c.primary_muscle)) return { c, score: 0 };
    let score = same ? 10 : 4;
    if (c.category === ex2.category) score += 4;
    if (pattern && FORM_FOR_EXERCISE[c.id] === pattern) score += 3;
    score += c.secondary_muscles.filter((m) => ex2.secondary_muscles.includes(m)).length;
    if (c.equipment !== ex2.equipment) score += 4;
    if (known.has(c.id)) score += 2.5;
    return { c, score };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name, "de")).slice(0, opts.limit ?? 4).map((x) => x.c);
}
var SMALL = ["abs", "calves", "forearms", "rear_delts", "biceps", "triceps"];
var overlaps = (a, b) => a.primary_muscle === b.primary_muscle || a.secondary_muscles.includes(b.primary_muscle) || b.secondary_muscles.includes(a.primary_muscle);
function meantimeExercises({ busy, open, plan, inSession }) {
  const today = open.filter((e) => e.id !== busy.id).map((e, i) => ({ e, score: (overlaps(e, busy) ? 0 : 4) + (e.equipment !== busy.equipment ? 1 : 0) - (e.category === "isolation" ? 1 : 0) - i * 0.5 })).sort((a, b) => b.score - a.score).slice(0, 3).map(({ e }) => ({ exercise: e, source: "today", fresh: !overlaps(e, busy) }));
  const seen = /* @__PURE__ */ new Set([...inSession, busy.id]);
  const other = [];
  for (const p of plan) {
    const e = p.exercise;
    if (seen.has(e.id) || overlaps(e, busy) || open.some((o) => overlaps(o, e))) continue;
    seen.add(e.id);
    if (e.category === "compound" && !SMALL.includes(e.primary_muscle)) continue;
    other.push({ p, score: (SMALL.includes(e.primary_muscle) ? 3 : 0) + (e.equipment !== busy.equipment ? 2 : 0) + (e.is_bodyweight ? 1 : 0) });
  }
  other.sort((a, b) => b.score - a.score);
  return [...today, ...other.slice(0, 2).map(({ p }) => ({ exercise: p.exercise, source: "plan", day: p.day, fresh: true }))];
}

// src/training/voice.ts
var UNITS = { null: 0, ein: 1, eins: 1, eine: 1, einen: 1, einer: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwoelf: 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
var TENS = { zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };
function germanNumber(word) {
  let w = word;
  let half = 0;
  if (w === "einhalb" || w === "halb") return 0.5;
  if (w === "eineinhalb" || w === "anderthalb") return 1.5;
  if (w.endsWith("einhalb")) {
    half = 0.5;
    w = w.slice(0, -"einhalb".length).replace(/und$/, "");
  }
  const below100 = (s) => {
    if (s in UNITS) return UNITS[s];
    if (s in TENS) return TENS[s];
    const m = s.match(/^(ein|zwei|zwo|drei|vier|fuenf|sechs|sieben|acht|neun)und([a-z]+)$/);
    return m && m[2] in TENS ? TENS[m[2]] + UNITS[m[1]] : null;
  };
  const direct = below100(w);
  if (direct !== null) return direct + half;
  const h = w.match(/^(ein|zwei|zwo|drei|vier|fuenf|sechs|sieben|acht|neun)?hundert(?:und)?([a-z]*)$/);
  if (!h) return null;
  const rest = h[2] ? below100(h[2]) : 0;
  return rest === null ? null : (h[1] ? UNITS[h[1]] : 1) * 100 + rest + half;
}
function tokenize(text) {
  const s = text.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/(\d)\s*[.,]\s*(\d)/g, "$1.$2").replace(/(\d)½/g, "$1.5").replace(/[×*]/g, " x ").replace(/(\d)([a-z])/g, "$1 $2").replace(/([a-z])(\d)/g, "$1 $2").replace(/[^a-z0-9. ]/g, " ").replace(/\.(?!\d)/g, " ");
  const raw = s.split(/\s+/).filter(Boolean).map((w) => {
    if (/^\d+(\.\d+)?$/.test(w)) return { n: Number(w) };
    const n = germanNumber(w);
    return n === null ? { w } : { n };
  });
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    const next = raw[i + 1];
    const after = raw[i + 2];
    if ("n" in t && next && "w" in next && (next.w === "komma" || next.w === "punkt") && after && "n" in after) {
      out.push({ n: Number(`${t.n}.${String(after.n).replace(".", "")}`) });
      i += 2;
    } else if ("n" in t && next && "n" in next && next.n === 0.5) {
      out.push({ n: t.n + 0.5 });
      i += 1;
    } else out.push(t);
  }
  return out;
}
var isKg = (w) => /^(kg|kilo|kilos|kilogramm)$/.test(w);
var isRep = (w) => /^(wdh|wiederholung|wiederholungen|wiederholt|reps?|stueck)$/.test(w);
var isTimes = (w) => w === "x" || w === "mal";
var isReserve = (w) => /^(rir|reserve|tank|uebrig)$/.test(w);
function parseSpokenSet(text) {
  const toks = tokenize(text);
  const used = /* @__PURE__ */ new Set();
  let weight = null;
  let reps = null;
  let rir = null;
  const num3 = (i) => {
    const t = toks[i];
    return t && "n" in t && !used.has(i) ? t.n : null;
  };
  const word = (i) => {
    const t = toks[i];
    return t && "w" in t ? t.w : "";
  };
  for (let i = 0; i < toks.length && rir === null; i++) {
    if (!isReserve(word(i))) continue;
    const at = word(i) === "rir" && num3(i + 1) !== null ? i + 1 : [i - 1, i - 2, i - 3].find((k) => num3(k) !== null && !isKg(word(k + 1)) && !isRep(word(k + 1)));
    if (at !== void 0 && num3(at) <= 10) {
      rir = Math.round(num3(at));
      used.add(at);
    }
  }
  for (let i = 0; i < toks.length; i++) {
    const n = num3(i);
    if (n === null) continue;
    if (weight === null && isKg(word(i + 1))) {
      weight = n;
      used.add(i);
    } else if (reps === null && isRep(word(i + 1))) {
      reps = n;
      used.add(i);
    }
  }
  for (let i = 0; i < toks.length && reps === null; i++) {
    if (!isTimes(word(i))) continue;
    const after = num3(i + 1);
    const before = num3(i - 1);
    if (after !== null && !isKg(word(i + 2))) {
      reps = after;
      used.add(i + 1);
      if (weight === null && before !== null) {
        weight = before;
        used.add(i - 1);
      }
    } else if (before !== null) {
      reps = before;
      used.add(i - 1);
    }
  }
  const free = toks.map((_, i) => i).filter((i) => num3(i) !== null);
  if (reps === null && weight !== null && free.length) reps = num3(free[0]);
  else if (reps === null && free.length >= 2) {
    weight = num3(free[0]);
    reps = num3(free[1]);
  } else if (reps === null && free.length === 1) reps = num3(free[0]);
  else if (weight === null && reps !== null && free.length) weight = num3(free[0]);
  const okW = weight !== null && weight >= 0 && weight < 1e3;
  const okR = reps !== null && reps >= 1 && reps < 1e3 && Number.isInteger(reps);
  return { weight_kg: okW ? Math.round(weight * 100) / 100 : null, reps: okR ? reps : null, rir };
}

// src/nutrition/shopping.ts
var AISLES = ["Obst & Gem\xFCse", "Fleisch & Fisch", "K\xFChlregal", "Brot", "Vorrat", "Tiefk\xFChl", "Getr\xE4nke", "Sonstiges"];
var AISLE_OF = {
  Gem\u00FCse: "Obst & Gem\xFCse",
  Obst: "Obst & Gem\xFCse",
  "Fleisch & Fisch": "Fleisch & Fisch",
  "Wurst & Aufschnitt": "Fleisch & Fisch",
  "Eier & Milchprodukte": "K\xFChlregal",
  "Pflanzliches Protein": "K\xFChlregal",
  "Brot & Backwaren": "Brot",
  "Getreide & Beilagen": "Vorrat",
  H\u00FClsenfr\u00FCchte: "Vorrat",
  Fr\u00FChst\u00FCck: "Vorrat",
  "N\xFCsse & Samen": "Vorrat",
  "Fette & \xD6le": "Vorrat",
  "Aufstriche & Saucen": "Vorrat",
  "Snacks & S\xFC\xDFes": "Vorrat",
  Supplements: "Vorrat",
  Getr\u00E4nke: "Getr\xE4nke"
};
var RAW = {
  "builtin:reis-gekocht": ["builtin:reis", 0.37],
  "builtin:nudeln-gekocht": ["builtin:nudeln", 0.42],
  "builtin:haehnchenbrust-gegart": ["builtin:haehnchenbrust", 1.35],
  "builtin:ruehrei": ["builtin:ei", 0.85]
};
var PIECE = {
  ei: [55, "St\xFCck", "St\xFCck"],
  eiklar: [33, "St\xFCck", "St\xFCck"],
  apfel: [150, "St\xFCck", "St\xFCck"],
  banane: [120, "St\xFCck", "St\xFCck"],
  orange: [180, "St\xFCck", "St\xFCck"],
  kiwi: [75, "St\xFCck", "St\xFCck"],
  tomate: [80, "St\xFCck", "St\xFCck"],
  gurke: [400, "St\xFCck", "St\xFCck"],
  paprika: [150, "St\xFCck", "St\xFCck"],
  zucchini: [250, "St\xFCck", "St\xFCck"],
  zwiebel: [70, "St\xFCck", "St\xFCck"],
  avocado: [140, "St\xFCck", "St\xFCck"],
  suesskartoffel: [250, "St\xFCck", "St\xFCck"],
  wrap: [62, "St\xFCck", "St\xFCck"],
  broetchen: [60, "St\xFCck", "St\xFCck"],
  vollkornbroetchen: [75, "St\xFCck", "St\xFCck"],
  "thunfisch-dose": [150, "Dose", "Dosen"],
  kidneybohnen: [250, "Dose", "Dosen"],
  kichererbsen: [240, "Dose", "Dosen"]
};
var pieceGrams = (ref) => ref.startsWith("builtin:") ? PIECE[ref.slice(8)]?.[0] ?? null : null;
var LIQUID = /milch|drink|saft|schorle|öl$|kefir/i;
function shoppingAmount(item) {
  if (item.grams === null) return "";
  const piece = item.ref?.startsWith("builtin:") ? PIECE[item.ref.slice(8)] : void 0;
  if (piece) {
    const n = Math.max(1, Math.ceil(item.grams / piece[0] - 0.05));
    return `${n} ${n === 1 ? piece[1] : piece[2]}`;
  }
  const [small, big] = LIQUID.test(item.name) ? ["ml", "l"] : ["g", "kg"];
  const g = Math.max(5, item.grams < 100 ? Math.ceil(item.grams / 5) * 5 : Math.ceil(item.grams / 10) * 10);
  return g >= 1e3 ? `${formatNumberDE(g / 1e3, 2)} ${big}` : `${formatNumberDE(g, 0)} ${small}`;
}
function portionAmount(food, grams) {
  const piece = food.ref.startsWith("builtin:") ? PIECE[food.ref.slice(8)] : void 0;
  if (piece) {
    const halves = grams / piece[0] * 2;
    if (halves >= 1 && Math.abs(halves - Math.round(halves)) < 0.06) {
      const n = Math.round(halves) / 2;
      return `${n === 0.5 ? "\xBD" : formatNumberDE(n)} ${n <= 1 ? piece[1] : piece[2]}`;
    }
  }
  return `${formatNumberDE(grams, 0)} ${LIQUID.test(food.name) ? "ml" : "g"}`;
}
var cleanName = (name) => name.replace(/\s*\((roh|gekocht|gegart|zubereitet|abgetropft|Dose, abgetropft|Durchschnitt)[^)]*\)/gi, "").trim();
function mergeShopping(list, add, newId) {
  const out = list.map((i) => ({ ...i }));
  for (const a of add) {
    const raw = a.ref ? RAW[a.ref] : void 0;
    const base = FOOD_MAP[raw ? raw[0] : a.ref ?? ""];
    const ref = base?.ref ?? a.ref;
    const grams = a.grams === null ? null : a.grams * (raw ? raw[1] : 1);
    const name = base ? cleanName(base.name) : `${a.name.trim()}${a.brand ? ` (${a.brand})` : ""}`;
    if (!name) continue;
    const same = out.find((i) => ref ? i.ref === ref : !i.ref && i.name.toLowerCase() === name.toLowerCase());
    if (same) {
      same.grams = same.checked || same.grams === null ? grams : same.grams + (grams ?? 0);
      same.checked = false;
      continue;
    }
    const category = base?.category ?? a.category ?? "";
    const aisle = /\(TK\)/.test(base?.name ?? a.name) ? "Tiefk\xFChl" : AISLE_OF[category] ?? "Sonstiges";
    out.push({ id: newId(), name, grams, aisle, ref, checked: false });
  }
  return out;
}
function shoppingGroups(list) {
  return AISLES.map((aisle) => ({
    aisle,
    items: list.filter((i) => AISLES.includes(i.aisle) ? i.aisle === aisle : aisle === "Sonstiges").sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name, "de"))
  })).filter((g) => g.items.length);
}
function shoppingText(list) {
  return shoppingGroups(list.filter((i) => !i.checked)).map((g) => `${g.aisle}
${g.items.map((i) => `\u2022 ${[shoppingAmount(i), i.name].filter(Boolean).join(" ")}`).join("\n")}`).join("\n\n");
}
var SKIP = /* @__PURE__ */ new Set(["Gerichte"]);
var SKIP_REF = /* @__PURE__ */ new Set(["builtin:kaffee", "builtin:latte", "builtin:pommes"]);
function weekFromMeals(meals, today, expand) {
  const from = addDays(today, -7);
  const out = [];
  for (const m of meals) {
    if (m.deleted || m.date <= from || m.date > today || !(m.amount_g > 0)) continue;
    const parts = expand(m.food_ref, Number(m.amount_g));
    if (parts) {
      out.push(...parts);
      continue;
    }
    if (m.food_ref.startsWith("quick:") || m.source === "ai" || SKIP_REF.has(m.food_ref)) continue;
    const food = FOOD_MAP[m.food_ref];
    if (food && SKIP.has(food.category ?? "")) continue;
    out.push({ ref: m.food_ref, name: m.name, brand: m.brand, category: food?.category, grams: Number(m.amount_g) });
  }
  return out;
}

// src/nutrition/suggest.ts
var B = "breakfast";
var L = "lunch";
var D = "dinner";
var S = "snack";
var IDEAS = [
  { id: "quark-beeren", name: "Magerquark mit Beeren", meals: [B, S], items: [["magerquark", 250, 125, 500, 125], ["beeren-tk", 100, 50, 200, 50], ["honig", 0, 0, 20, 10]] },
  { id: "skyr-hafer", name: "Skyr mit Haferflocken und Banane", meals: [B, S], items: [["skyr", 300, 150, 450, 50], ["haferflocken", 50, 0, 100, 10], ["banane", 120, 0, 120, 120]] },
  { id: "porridge", name: "Protein-Porridge", meals: [B], items: [["haferflocken", 60, 30, 120, 10], ["milch-15", 200, 100, 300, 50], ["whey", 30, 15, 60, 15], ["heidelbeeren", 125, 0, 125, 125]] },
  { id: "porridge-vegan", insteadOf: "porridge", name: "Veganes Protein-Porridge", meals: [B], items: [["haferflocken", 60, 30, 120, 10], ["sojadrink", 200, 100, 300, 50], ["protein-vegan", 30, 15, 60, 15], ["beeren-tk", 100, 0, 200, 50]] },
  { id: "ruehrei-brot", name: "R\xFChrei mit Brot und Tomate", meals: [B, D], items: [["ei", 165, 110, 275, 55], ["vollkornbrot", 100, 0, 150, 50], ["tomate", 160, 80, 160, 80]] },
  { id: "eiklar-hafer", name: "Haferflocken-Pfannkuchen mit Eiklar", meals: [B, S], items: [["haferflocken", 60, 30, 120, 10], ["eiklar", 165, 99, 330, 33], ["banane", 120, 0, 120, 120]] },
  { id: "huettenkaese-brot", name: "H\xFCttenk\xE4se-Brot mit Gurke", meals: [B, D, S], items: [["huettenkaese", 200, 100, 400, 100], ["vollkornbrot", 100, 0, 200, 50], ["gurke", 100, 100, 200, 100]] },
  { id: "avocado-ei", name: "Avocadobrot mit Ei", meals: [B, L], items: [["vollkornbrot", 100, 50, 150, 50], ["avocado", 70, 35, 140, 35], ["ei", 110, 55, 220, 55]] },
  { id: "haehnchen-reis", name: "H\xE4hnchen mit Reis und Brokkoli", meals: [L, D], items: [["haehnchenbrust", 200, 100, 350, 25], ["reis", 75, 0, 150, 25], ["brokkoli", 200, 200, 300, 100], ["olivenoel", 10, 0, 20, 5]] },
  { id: "pute-suesskartoffel", name: "Pute mit S\xFC\xDFkartoffel und Paprika", meals: [L, D], items: [["putenbrust", 200, 100, 350, 25], ["suesskartoffel", 250, 0, 500, 50], ["paprika", 150, 150, 150, 50], ["olivenoel", 10, 0, 20, 5]] },
  { id: "lachs-kartoffeln", name: "Lachs mit Kartoffeln und Spinat", meals: [L, D], items: [["lachs", 125, 125, 250, 25], ["kartoffeln", 250, 0, 500, 50], ["spinat", 150, 150, 300, 50]] },
  { id: "kabeljau", name: "Kabeljau mit Kartoffeln und Gem\xFCse", meals: [L, D], items: [["kabeljau", 200, 150, 350, 25], ["kartoffeln", 250, 0, 500, 50], ["gemuesemischung", 200, 200, 300, 100], ["olivenoel", 5, 0, 15, 5]] },
  { id: "bolognese", name: "Nudeln mit magerem Hack und Tomaten", meals: [L, D], items: [["nudeln", 80, 30, 150, 10], ["rinderhack-mager", 150, 100, 300, 25], ["tomate", 160, 160, 240, 80], ["zwiebel", 35, 35, 70, 35]] },
  { id: "thunfisch-wrap", name: "Thunfisch-Wraps", meals: [L, D], items: [["wrap", 124, 62, 186, 62], ["thunfisch-dose", 150, 75, 300, 75], ["salat", 80, 40, 80, 40], ["frischkaese-light", 40, 0, 60, 20]] },
  { id: "steak", name: "H\xFCftsteak mit Kartoffeln und Salat", meals: [L, D], items: [["rindersteak", 200, 150, 300, 25], ["kartoffeln", 250, 0, 500, 50], ["salat", 80, 80, 160, 80], ["olivenoel", 10, 0, 20, 5]] },
  { id: "garnelen", name: "Garnelen mit Reis und Zucchini", meals: [L, D], items: [["garnelen", 200, 150, 350, 25], ["reis", 75, 0, 150, 25], ["zucchini", 250, 125, 250, 125], ["olivenoel", 10, 0, 20, 5]] },
  { id: "chili", name: "Chili mit magerem Hack und Bohnen", meals: [L, D], items: [["rinderhack-mager", 125, 100, 250, 25], ["kidneybohnen", 125, 125, 250, 125], ["mais", 70, 0, 140, 70], ["tomate", 160, 160, 240, 80], ["reis", 0, 0, 100, 25]] },
  { id: "tofu-reis", name: "Tofu-Pfanne mit Reis und Gem\xFCse", meals: [L, D], items: [["tofu", 200, 100, 400, 50], ["reis", 75, 0, 150, 25], ["gemuesemischung", 200, 200, 300, 100], ["rapsoel", 5, 0, 15, 5]] },
  { id: "seitan-nudeln", name: "Seitan mit Nudeln und Paprika", meals: [L, D], items: [["seitan", 150, 100, 300, 25], ["nudeln", 80, 0, 150, 10], ["paprika", 150, 150, 300, 150], ["olivenoel", 5, 0, 15, 5]] },
  { id: "linsen", name: "Linsen-Bowl mit Spinat und Reis", meals: [L, D], items: [["linsen-rot", 80, 50, 150, 10], ["reis", 50, 0, 100, 25], ["spinat", 150, 150, 300, 50], ["tomate", 80, 80, 160, 80]] },
  { id: "quinoa-feta", name: "Quinoa-Salat mit Feta und Kichererbsen", meals: [L, D], items: [["quinoa", 60, 30, 120, 10], ["feta", 50, 50, 150, 50], ["kichererbsen", 120, 0, 240, 60], ["gurke", 100, 100, 200, 100], ["tomate", 80, 80, 160, 80]] },
  { id: "kartoffel-quark", name: "Kartoffeln mit Kr\xE4uterquark", meals: [L, D], items: [["kartoffeln", 300, 150, 600, 50], ["magerquark", 250, 125, 500, 125], ["gurke", 100, 100, 200, 100]] },
  { id: "omelett", name: "Omelett mit Feta und Spinat", meals: [B, L, D], items: [["ei", 165, 110, 330, 55], ["feta", 50, 0, 100, 25], ["spinat", 150, 150, 300, 50]] },
  { id: "harzer", name: "Harzer K\xE4se mit Brot und Gurke", meals: [D, S], items: [["harzer", 100, 50, 200, 50], ["vollkornbrot", 100, 0, 150, 50], ["gurke", 100, 100, 200, 100]] },
  { id: "tofu-brot", name: "R\xE4uchertofu-Brot mit Hummus", meals: [B, D, S], items: [["vollkornbrot", 100, 50, 200, 50], ["tofu-raeuchertofu", 90, 45, 175, 45], ["hummus", 20, 0, 60, 20], ["paprika", 150, 0, 150, 150]] },
  { id: "shake", name: "Protein-Shake", meals: [S, B], items: [["whey", 30, 15, 60, 15], ["milch-15", 200, 0, 400, 100], ["banane", 0, 0, 120, 120]] },
  { id: "shake-vegan", insteadOf: "shake", name: "Veganer Protein-Shake", meals: [S, B], items: [["protein-vegan", 30, 15, 60, 15], ["sojadrink", 200, 0, 400, 100], ["banane", 0, 0, 120, 120]] },
  { id: "reiswaffeln", name: "Reiswaffeln mit H\xE4hnchenaufschnitt", meals: [S], items: [["reiswaffeln", 24, 8, 64, 8], ["haehnchenaufschnitt", 60, 30, 150, 15], ["frischkaese-light", 20, 0, 60, 20]] },
  { id: "joghurt-nuesse", name: "Griechischer Joghurt mit Mandeln", meals: [B, S], items: [["griech-joghurt", 150, 100, 300, 50], ["mandeln", 15, 0, 45, 15], ["heidelbeeren", 125, 0, 125, 125]] },
  { id: "apfel-erdnuss", name: "Apfel mit Erdnussbutter", meals: [S], items: [["apfel", 150, 150, 150, 150], ["erdnussbutter", 15, 15, 45, 15]] },
  { id: "edamame", name: "Edamame", meals: [S], items: [["edamame", 150, 100, 300, 50]] },
  { id: "pudding", name: "Proteinpudding mit Obst", meals: [S], items: [["protein-pudding", 200, 200, 400, 200], ["erdbeeren", 200, 0, 200, 100]] }
];
var MIN_OPEN_KCAL = 80;
function costOf(t, g) {
  const over = Math.max(0, t.kcal - g.kcal * 1.05) / g.kcal;
  return Math.abs(t.kcal - g.kcal) / g.kcal + 2 * over + 1.3 * Math.max(0, g.p - t.protein_g) / Math.max(20, g.p) + 0.25 * Math.max(0, t.protein_g - g.p * 1.4) / Math.max(20, g.p) + 0.35 * Math.abs(t.carbs_g - g.c) / Math.max(40, g.c) + 0.45 * Math.abs(t.fat_g - g.f) / Math.max(20, g.f);
}
var range = (min, max, step) => {
  const out = [];
  for (let v = min; v <= max + 1e-6; v += step) out.push(v);
  return out;
};
function portion(parts, g) {
  const grams = parts.map((p) => p.start);
  const totals = (x) => sumTotals(parts.map((p, i) => nutrientsForAmount(p.food, x[i])));
  let cost = costOf(totals(grams), g);
  for (let round3 = 0; round3 < 6; round3++) {
    let better = false;
    parts.forEach((p, i) => {
      for (const o of p.options) {
        if (o === grams[i]) continue;
        const next = [...grams];
        next[i] = o;
        const c = costOf(totals(next), g);
        if (c < cost - 1e-6) {
          cost = c;
          grams[i] = o;
          better = true;
        }
      }
    });
    if (!better) break;
  }
  return { grams, cost, totals: totals(grams) };
}
function targetOf(remaining, mealsLeft) {
  const n = Math.max(1, mealsLeft);
  return {
    kcal: remaining.kcal / n,
    p: Math.max(0, remaining.protein_g / n),
    c: Math.max(0, remaining.carbs_g / n),
    f: Math.max(0, remaining.fat_g / n)
  };
}
function suggestMeals({ remaining, mealsLeft, meal, profile, own = [], limit = 5 }) {
  if (remaining.kcal < MIN_OPEN_KCAL) return [];
  const g = targetOf(remaining, mealsLeft);
  const allowed = (f) => foodWarnings(f, profile).length === 0;
  const out = [];
  for (const idea of IDEAS) {
    if (!idea.meals.includes(meal) || out.some((o) => o.id === idea.insteadOf)) continue;
    const parts = idea.items.map(([slug, start, min, max, step]) => ({ food: FOOD_MAP[`builtin:${slug}`], start, options: range(min, max, step) }));
    if (parts.some((p) => !p.food || !allowed(p.food))) continue;
    const r = portion(parts, g);
    out.push({ id: idea.id, name: idea.name, source: "idea", items: parts.map((p, i) => ({ food: p.food, grams: r.grams[i] })).filter((x) => x.grams > 0), totals: r.totals, cost: r.cost });
  }
  for (const f of own) {
    const s = f.servings[0];
    if (!s || !(s.grams > 0) || !(f.kcal_100 > 0) || !allowed(f)) continue;
    const r = portion([{ food: f, start: s.grams, options: [0.5, 1, 1.5, 2].map((k) => Math.round(s.grams * k)) }], g);
    out.push({ id: f.ref, name: f.name, source: "own", items: [{ food: f, grams: r.grams[0] }], totals: r.totals, cost: r.cost - 0.1 });
  }
  return out.sort((a, b) => a.cost - b.cost).slice(0, limit);
}
function dishAmounts(food, suggested, have) {
  const piece = pieceGrams(food.ref);
  const step = piece ? piece >= 140 ? piece / 2 : piece : suggested < 30 ? 5 : suggested < 100 ? 10 : suggested < 300 ? 25 : 50;
  const [lo, hi] = food.kcal_100 < 45 ? [1, 1.5] : [0.5, 2];
  const max = Math.min(have ?? Infinity, Math.max(step, suggested * hi));
  const all = range(step, Math.max(step, max), step).filter((g) => g >= suggested * lo - step / 2 && g <= max);
  const options = all.length ? all : [Math.min(have ?? step, Math.max(step, suggested))];
  return { start: options.reduce((a, b) => Math.abs(b - suggested) < Math.abs(a - suggested) ? b : a), options };
}
function suggestFromStock({ stock, dishes, remaining, mealsLeft, meal, profile, limit = 5 }) {
  if (remaining.kcal < MIN_OPEN_KCAL) return [];
  const g = targetOf(remaining, mealsLeft);
  const have = new Map(stock.map((s) => [s.food.ref, s]));
  const ok = (ref) => have.has(ref) && foodWarnings(have.get(ref).food, profile).length === 0;
  const out = [];
  const add = (base, parts) => {
    const r = portion(parts, g);
    out.push({ ...base, items: parts.map((p, i) => ({ food: p.food, grams: r.grams[i] })).filter((x) => x.grams > 0), totals: r.totals, cost: r.cost });
  };
  for (const d of dishes) {
    if (!d.meals.includes(meal) || !d.items.every((i) => ok(i.ref))) continue;
    add(
      { id: d.id, name: d.name, source: "fridge", steps: d.steps || void 0 },
      d.items.map((i) => {
        const s = have.get(i.ref);
        return { food: s.food, ...dishAmounts(s.food, i.grams, s.grams) };
      })
    );
  }
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  const taken = out.map((o) => o.items.map((i) => i.food.ref));
  for (const idea of IDEAS) {
    if (!idea.meals.includes(meal)) continue;
    const items = idea.items.map(([slug, ...x]) => ({ ref: `builtin:${slug}`, x })).filter((i) => ok(i.ref) || i.x[0] > 0);
    if (!items.every((i) => ok(i.ref)) || taken.some((t) => same(t, items.map((i) => i.ref)))) continue;
    const parts = items.map(({ ref, x: [start, min, max, step] }) => {
      const s = have.get(ref);
      const options = range(min, max, step).filter((v) => s.grams === null || v <= s.grams);
      return { food: s.food, start: Math.min(start, options[options.length - 1] ?? 0), options };
    });
    if (parts.some((p) => !p.options.length)) continue;
    add({ id: idea.id, name: idea.name, source: "idea" }, parts);
  }
  return out.sort((a, b) => a.cost - b.cost).slice(0, limit);
}
function mealsLeftByHour(hour) {
  return hour < 10 ? 4 : hour < 13 ? 3 : hour < 17 ? 2 : 1;
}
export {
  ACTIVITIES,
  ACTIVITY_FACTORS,
  ACTIVITY_LABELS_DE,
  ACTIVITY_MAP,
  AISLES,
  ALLERGEN_LABELS_DE,
  BADGES,
  BADGE_MAP,
  BODY_FAT_SCHEMA,
  BODY_FAT_SYSTEM,
  CATEGORY_LABELS_DE,
  COACH_SYSTEM_PROMPT,
  DEFAULT_REMINDER_SETTINGS,
  EMPTY_TOTALS,
  EMS_MET,
  ENERGY_LABELS_DE,
  EQUIPMENT_LABELS_DE,
  EXERCISES,
  EXERCISE_MAP,
  FATIGUE_MIN_REPS,
  FOODS,
  FOOD_MAP,
  FORM_EXERCISES,
  FORM_EXERCISE_MAP,
  FORM_FOR_EXERCISE,
  FRIDGE_DISHES_SCHEMA,
  FRIDGE_SCHEMA,
  GEMINI_API_BASE,
  GEMINI_FALLBACK_MODELS,
  GEMINI_TEXT_MODEL,
  GEMINI_VISION_MODEL,
  GeminiError,
  INTENSITY_LABELS_DE,
  MAX_REPS_FOR_ESTIMATE,
  MEAL_LABELS_DE,
  MEAL_ORDER,
  MEAL_PHOTO_SCHEMA,
  MEAL_PHOTO_SYSTEM,
  MIN_OPEN_KCAL,
  MIN_VISIBILITY,
  MUSCLE_GROUP_BUCKETS,
  MUSCLE_LABELS_DE,
  NET_CATEGORIES,
  NOSE_INDEX,
  OFF_BASE,
  OFF_USER_AGENT,
  ObjectTracker,
  PANTRY_CHOICES,
  PANTRY_DEFAULT,
  PERIOD_DAYS,
  POSE_INDEX,
  PoseCtx,
  READINESS_TEXT_DE,
  READINESS_TITLE_DE,
  REPORT_SCHEMA,
  SKELETON,
  STATUS_DURATION_LABELS,
  STATUS_EMOJIS,
  STATUS_GROUPS,
  STATUS_LABEL_DE,
  STATUS_MAX_TEXT,
  STATUS_PRESETS,
  STREAK_LABELS_DE,
  STREAK_MILESTONES,
  WARMUP_REST_SECONDS,
  WEEKDAY_LONG_DE,
  WEEKDAY_SHORT_DE,
  WEEKLY_REPORT_PROMPT,
  XP_RULES,
  activityDef,
  activityIcon,
  activityLabel,
  adaptiveCalorieAdjustment,
  addDays,
  adjustForReadiness,
  ageFromBirthYear,
  aiBodyFat,
  aiCoachReply,
  aiFridge,
  aiMealPhoto,
  aiWeeklyReportSections,
  alternativesFor,
  answerOffline,
  bestStreaksFrom,
  bmi,
  bodyFatFacts,
  buildCoachContext,
  buildCoachUserMessage,
  buildDailyActivities,
  buildRecommendations,
  buildStreakInput,
  buildWeeklyReport,
  burnedOn,
  calculateTargets,
  cardioKcal,
  cardioMet,
  cardioSummary,
  catalogMet,
  cleanPct,
  cleanStatusText,
  completedSessions,
  computeAllStreaks,
  computeDailyStreak,
  computePersonalRecords,
  computeTrainingStreak,
  countedMet,
  countsAsTraining,
  createFormAnalyzer,
  createObjectAnalyzer,
  dailyBodyFat,
  dailyWeights,
  dateRange,
  dayNutrition,
  daysBetween,
  describeGeminiError,
  detectPlateau,
  diffDays,
  e1rmSeries,
  earnedBadgeIds,
  effectiveRir,
  emptyActivity,
  endOfWeek,
  estimate1RM,
  estimateFatigue,
  exerciseHistory,
  exerciseName,
  fatigueCue,
  fetchOffProduct,
  firstDataDate,
  floorToIncrement,
  foodWarnings,
  formIdFor,
  formatDateDE,
  formatDuration,
  formatKg,
  formatLastSeen,
  formatNumberDE,
  formatPace,
  formatSigned,
  geminiCheckKey,
  geminiGenerate,
  geminiGuarded,
  geminiValidateKey,
  generateDemoData,
  generatePlanTemplate,
  germanNumber,
  hasLevels,
  isBetween,
  isCaloriesOnTarget,
  isDayLogged,
  isNetActivity,
  isPaused,
  isPlannedTrainingDay,
  isProteinHit,
  isQuiet,
  isStatusActive,
  isValidBarcode,
  isWorkingSet,
  isoWeekNumber,
  jointAngle,
  kcalFromMacros,
  kcalPer30Min,
  lastPerformedSets,
  latestNavyBodyFat,
  levelFromXp,
  levelLabel,
  liftPhase,
  liftSpeed,
  linearSlope,
  looksLikeGeminiKey,
  mealsByDate,
  mealsLeftByHour,
  meantimeExercises,
  mergeRemoteRows,
  mergeShopping,
  mifflinStJeor,
  minutesToTime,
  mostTrainedExercises,
  movingAverage,
  navyBodyFat,
  navyRequiredFields,
  nextMilestone,
  normalize,
  normalizeGeminiKey,
  nutrientsForAmount,
  nutritionTips,
  openTasks,
  parseISODate,
  parseOffProduct,
  parseSpokenSet,
  periodRange,
  pieceGrams,
  planRemindersForDay,
  portionAmount,
  progressReps,
  proteinIdea,
  rateLimitInfo,
  readinessLevel,
  readinessReason,
  recipeNutrients,
  remainingForDay,
  renderWeeklyReportText,
  repsAtWeight,
  resolveExercise,
  rirText,
  roundToIncrement,
  sanitizeBodyFat,
  sanitizeFridge,
  sanitizeMealItems,
  searchActivities,
  searchExercises,
  searchFoods,
  searchOff,
  secondsUntilDailyReset,
  sessionDurationSec,
  sessionE1RM,
  sessionPRs,
  sessionPerformanceE1RM,
  setVolume,
  setsPerMuscle,
  shoppingAmount,
  shoppingGroups,
  shoppingText,
  shouldApplyRemote,
  smoothedTrend,
  speedKmh,
  startOfMonth,
  startOfWeek,
  statusUntil,
  stepsByDate,
  stockKey,
  strengthChange,
  stripLocalFields,
  suggestFromStock,
  suggestMeals,
  suggestProgression,
  suggestStepTarget,
  suggestedWeekdays,
  sumTotals,
  summarizeGamification,
  summarizeSession,
  syncAll,
  takeFromStock,
  techniqueOverview,
  techniqueSummary,
  timeToMinutes,
  toGeminiSchema,
  toGray,
  toISODate,
  todayISO,
  trainedDates,
  transferWeight,
  validateNutrients,
  vdist,
  vecAngle,
  vlen,
  vmid,
  volumeSeries,
  vsub,
  warmupSets,
  weekFromMeals,
  weekdayIndex,
  weeklyChallenges,
  weeklyQuota,
  weightForReps,
  weightSummary,
  withExerciseCalories,
  withPantry,
  workingSets,
  xpForDay,
  xpForLevel
};
