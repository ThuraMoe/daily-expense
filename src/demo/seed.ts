/**
 * Sample data for the demo: about three months of everyday spending, monthly income
 * and a spending limit, always ending today, so the demo looks current on any day.
 * It is made up (no real person's data) and built the same way on every visit.
 * Shape: the same as the real database under /expenses/users/{uid}.
 */

/** A made-up expense, as saved under daily-expenses/{date}/{id}. */
interface SeedExpense {
  name: string;
  amount: number;
  currency: string;
  category: string;
  date: string;
  note: string;
  active: boolean;
}

/** How many days back the sample spending goes (today included). */
const DAYS = 95;

/**
 * random
 *
 * A small repeatable random number maker, so the sample looks varied but is the same
 * on every visit.
 *
 * @param {number} seed - Start value.
 * @returns {() => number} A function that gives the next number from 0 up to 1.
 */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * dateKey
 *
 * "YYYY-MM-DD" for a local date.
 *
 * @param {Date} d - The date.
 * @returns {string} The day key.
 */
function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * buildDemoData
 *
 * Makes the demo's sample account: expenses for the last 95 days in $, ៛ and Ks,
 * income for this month and the three before, the chosen currencies, a daily and
 * monthly limit shown on Home, and amounts shown (not hidden).
 *
 * @param {Date} today - The day the sample ends on (normally now).
 * @returns {Record<string, unknown>} The data under /expenses/users/{uid}.
 */
export function buildDemoData(today: Date = new Date()): Record<string, unknown> {
  const rnd = random(20270101);
  const pick = <T,>(list: T[]): T => list[Math.floor(rnd() * list.length)];
  const between = (min: number, max: number, step: number) =>
    Math.round((min + rnd() * (max - min)) / step) * step;

  const expenses: Record<string, Record<string, SeedExpense>> = {};
  let n = 0;
  const add = (date: string, category: string, name: string, amount: number, currency: string, note = "") => {
    const id = `-demo${String(n++).padStart(5, "0")}`;
    (expenses[date] ??= {})[id] = { name, amount, currency, category, date, note, active: true };
  };

  for (let back = DAYS - 1; back >= 0; back--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const date = dateKey(d);
    const weekend = d.getDay() === 0 || d.getDay() === 6;
    // Today has only the morning so far.
    if (back === 0) {
      add(date, "Drink", "Iced latte", 2.75, "USD");
      add(date, "Transport", "Tuk-tuk", 6000, "KHR");
      continue;
    }
    if (rnd() < 0.85) add(date, "Drink", pick(["Coffee", "Iced latte", "Bubble tea"]), pick([2.5, 2.75, 3, 3.5]), "USD");
    if (!weekend && rnd() < 0.9) add(date, "Dining Out", pick(["Lunch near office", "Noodle shop", "Rice and soup"]), between(3, 7, 0.5), "USD");
    if (weekend && rnd() < 0.7) add(date, "Dining Out", pick(["Dinner with friends", "BBQ night", "Brunch"]), between(8, 22, 0.5), "USD");
    if (rnd() < 0.75) add(date, "Transport", pick(["Tuk-tuk", "Grab ride", "Moto taxi"]), between(4000, 12000, 500), "KHR");
    if (rnd() < 0.35) add(date, "Groceries", pick(["Market", "Supermarket", "Fruit"]), between(6, 30, 0.25), "USD");
    if (rnd() < 0.25) add(date, "Snacks", pick(["Bakery", "Ice cream", "Chips"]), between(3000, 8000, 500), "KHR");
    if (rnd() < 0.06) add(date, "Entertainment", pick(["Movie", "Bowling", "Concert ticket"]), between(5, 18, 0.5), "USD");
    if (rnd() < 0.04) add(date, "Personal Care", pick(["Haircut", "Shampoo"]), between(4, 10, 0.5), "USD");
    if (rnd() < 0.03) add(date, "Healthcare", "Pharmacy", between(3, 12, 0.5), "USD");
    if (rnd() < 0.04) add(date, "Clothing", pick(["T-shirt", "Shoes"]), between(8, 35, 1), "USD");
    if (rnd() < 0.05) add(date, "Friends", pick(["Birthday gift", "Coffee treat"]), between(5, 20, 1), "USD");
    // Once a month: bills, phone, and money sent home in kyat.
    if (d.getDate() === 5) {
      add(date, "Bill", "Electricity", between(25, 45, 0.5), "USD");
      add(date, "Bill", "Internet", 20, "USD");
      add(date, "Housing", "Rent", 350, "USD");
    }
    if (d.getDate() === 10) add(date, "Bill", "Phone top-up", 5, "USD");
    if (d.getDate() === 15) add(date, "Family", "Sent home", 200000, "MMK", "For mum");
    if (d.getDate() === 20 && rnd() < 0.8) add(date, "Family", pick(["Family dinner", "Gift for sister"]), between(30000, 80000, 5000), "MMK");
  }

  // Income: salary every month, side work in some months.
  const income: Record<string, Record<string, Record<string, unknown>>> = {};
  for (let b = 0; b < 4; b++) {
    const m = new Date(today.getFullYear(), today.getMonth() - b, 1);
    const month = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
    income[month] = {
      [`-demoinc${b}a`]: { amount: 1500, currency: "USD", source: "Salary", date: `${month}-01`, note: "" },
    };
    if (b % 2 === 1)
      income[month][`-demoinc${b}b`] = { amount: 250, currency: "USD", source: "Freelance", date: `${month}-12`, note: "Website fix" };
  }

  const thisMonth = dateKey(today).slice(0, 7);
  return {
    "daily-expenses": expenses,
    income,
    preferences: {
      currencies: ["usd", "khr", "mmk"],
      maskAmounts: false,
      limits: { show: true, months: { [thisMonth]: { usd: { day: { v: 30 }, month: { v: 1100 } } } } },
    },
  };
}
