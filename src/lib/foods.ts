/** Approximate values per 100 g from general nutrition knowledge. `unit` is grams in one typical piece or serving. */
export interface Food { name: string; alt?: string[]; kcal: number; p: number; c: number; f: number; unit: number; piece?: string }
const F = (name: string, kcal: number, p: number, c: number, f: number, unit: number, piece?: string, alt?: string[]): Food => ({ name, kcal, p, c, f, unit, piece, alt });
export const FOODS: Food[] = [
  F('Egg', 143, 12.6, 0.7, 9.5, 50, 'egg'), F('Egg white', 52, 10.9, 0.7, 0.2, 33, 'white'),
  F('Chicken breast', 165, 31, 0, 3.6, 150, 'breast', ['chicken']), F('Chicken thigh', 209, 26, 0, 10.9, 110, 'thigh'),
  F('Beef mince', 250, 26, 0, 15, 120, 'serving', ['ground beef', 'beef']), F('Steak', 244, 27, 0, 15, 200, 'steak'),
  F('Pork chop', 231, 26, 0, 14, 150, 'chop', ['pork']), F('Bacon', 541, 37, 1.4, 42, 10, 'slice'),
  F('Salmon', 208, 20, 0, 13, 140, 'fillet'), F('Tuna, canned', 116, 26, 0, 0.8, 110, 'can', ['tuna']), F('Prawns', 99, 24, 0.2, 0.3, 100, 'serving', ['shrimp']),
  F('Tofu', 144, 15, 3, 9, 120, 'serving'), F('Paneer', 296, 19, 4, 23, 80, 'serving'),
  F('Rice, cooked', 130, 2.7, 28, 0.3, 160, 'cup', ['rice', 'white rice']), F('Brown rice, cooked', 123, 2.7, 25.6, 1, 160, 'cup', ['brown rice']),
  F('Pasta, cooked', 158, 5.8, 31, 0.9, 180, 'serving', ['pasta', 'spaghetti', 'noodles']), F('Potato, boiled', 87, 1.9, 20, 0.1, 170, 'potato', ['potato', 'potatoes']),
  F('Sweet potato', 86, 1.6, 20, 0.1, 150, 'potato'), F('Chips', 312, 3.4, 41, 15, 120, 'serving', ['fries', 'french fries']),
  F('Oats, dry', 379, 13, 68, 6.5, 40, 'serving', ['oats', 'oatmeal', 'porridge']), F('Bread', 265, 9, 49, 3.2, 32, 'slice', ['toast']),
  F('Wholemeal bread', 247, 13, 41, 3.4, 32, 'slice'), F('Bagel', 257, 10, 50, 1.6, 100, 'bagel'), F('Tortilla wrap', 310, 8, 51, 8, 50, 'wrap', ['tortilla', 'wrap']),
  F('Chapati', 297, 9.6, 46, 7.5, 40, 'chapati', ['roti']), F('Naan', 310, 9, 50, 8, 90, 'naan'), F('Dosa', 168, 3.9, 29, 3.7, 90, 'dosa'), F('Idli', 135, 4.5, 28, 0.6, 40, 'idli'),
  F('Dal, cooked', 116, 7, 17, 2.5, 200, 'bowl', ['dal', 'lentils']), F('Chickpeas, cooked', 164, 8.9, 27, 2.6, 160, 'cup', ['chickpeas', 'chana']), F('Black beans, cooked', 132, 8.9, 24, 0.5, 170, 'cup', ['beans', 'black beans']),
  F('Hummus', 166, 8, 14, 9.6, 30, 'spoon'), F('Milk', 61, 3.2, 4.8, 3.3, 250, 'glass'), F('Skimmed milk', 34, 3.4, 5, 0.1, 250, 'glass', ['skim milk']),
  F('Greek yogurt', 73, 10, 3.9, 2, 170, 'pot', ['yogurt', 'yoghurt']), F('Cottage cheese', 98, 11, 3.4, 4.3, 110, 'serving'), F('Cheddar', 403, 25, 1.3, 33, 28, 'slice', ['cheese']),
  F('Butter', 717, 0.9, 0.1, 81, 10, 'pat'), F('Olive oil', 884, 0, 0, 100, 14, 'tablespoon', ['oil']), F('Peanut butter', 588, 25, 20, 50, 16, 'tablespoon'),
  F('Almonds', 579, 21, 22, 50, 28, 'handful'), F('Whey protein', 390, 78, 8, 5, 30, 'scoop', ['protein powder', 'whey', 'protein shake']),
  F('Banana', 89, 1.1, 23, 0.3, 118, 'banana'), F('Apple', 52, 0.3, 14, 0.2, 180, 'apple'), F('Orange', 47, 0.9, 12, 0.1, 140, 'orange'), F('Blueberries', 57, 0.7, 14, 0.3, 75, 'handful', ['berries']),
  F('Strawberries', 32, 0.7, 7.7, 0.3, 150, 'cup'), F('Mango', 60, 0.8, 15, 0.4, 200, 'mango'), F('Grapes', 69, 0.7, 18, 0.2, 90, 'handful'), F('Avocado', 160, 2, 8.5, 14.7, 150, 'avocado'), F('Dates', 277, 1.8, 75, 0.2, 24, 'date'),
  F('Broccoli', 35, 2.4, 7, 0.4, 90, 'serving'), F('Spinach', 23, 2.9, 3.6, 0.4, 60, 'serving'), F('Mixed salad', 20, 1.3, 3.6, 0.2, 100, 'bowl', ['salad']), F('Carrot', 41, 0.9, 10, 0.2, 60, 'carrot'), F('Tomato', 18, 0.9, 3.9, 0.2, 120, 'tomato'),
  F('Pizza', 266, 11, 33, 10, 107, 'slice'), F('Burger', 254, 13, 24, 12, 200, 'burger', ['hamburger', 'cheeseburger']), F('Burrito', 190, 8, 24, 7, 300, 'burrito'), F('Sushi roll', 145, 5, 24, 3, 180, 'roll', ['sushi']), F('Biryani', 165, 8, 20, 6, 300, 'plate'), F('Samosa', 308, 5, 32, 18, 60, 'samosa'),
  F('Dark chocolate', 546, 4.9, 61, 31, 20, 'square', ['chocolate']), F('Biscuit', 480, 6, 66, 21, 15, 'biscuit', ['cookie']), F('Ice cream', 207, 3.5, 24, 11, 66, 'scoop'), F('Protein bar', 360, 33, 35, 11, 60, 'bar'), F('Crisps', 536, 7, 53, 35, 28, 'bag'),
  F('Coffee, black', 1, 0.1, 0, 0, 240, 'cup', ['coffee', 'black coffee']), F('Latte', 56, 3, 4.5, 3, 350, 'latte'), F('Orange juice', 45, 0.7, 10, 0.2, 250, 'glass', ['juice']), F('Cola', 42, 0, 10.6, 0, 330, 'can', ['coke', 'soda']), F('Beer', 43, 0.5, 3.6, 0, 330, 'beer'), F('Honey', 304, 0.3, 82, 0, 21, 'tablespoon'), F('Sugar', 387, 0, 100, 0, 4, 'teaspoon'),
];
export interface Portion { food: Food; grams: number }
export const macros = ({ food, grams }: Portion) => {
  const k = grams / 100;
  return { kcal: Math.round(food.kcal * k), p: +(food.p * k).toFixed(1), c: +(food.c * k).toFixed(1), f: +(food.f * k).toFixed(1) };
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const single = (w: string) => w.replace(/ies$/, 'y').replace(/(ch|sh|o|x|s)es$/, '$1').replace(/([^s])s$/, '$1');
const stem = (s: string) => norm(s).split(' ').map(single).join(' ');
export const searchFoods = (q: string) => {
  const s = stem(q);
  if (!s) return [];
  return FOODS.map((food) => {
    const names = [food.name, ...(food.alt ?? [])].map(stem);
    const rank = names.includes(s) ? 0 : names.some((n) => n.startsWith(s)) ? 1 : names.some((n) => n.includes(s)) ? 2 : 9;
    return { food, rank };
  }).filter((x) => x.rank < 9).sort((a, b) => a.rank - b.rank).map((x) => x.food);
};
const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: 0.5 };
const UNIT_G: Record<string, number> = { g: 1, gram: 1, kg: 1000, oz: 28.35, ounce: 28.35, lb: 453.6, ml: 1 };
/** "2 eggs, 100g rice and a banana" -> portions. Anything unrecognised comes back in `missed`, never guessed. */
export function parseMeal(text: string): { found: Portion[]; missed: string[] } {
  const found: Portion[] = [], missed: string[] = [];
  for (const raw of text.split(/(?<!\d),|,(?!\d)|\n|\+|&|\band\b|\bwith\b/i)) {
    let s = raw.toLowerCase().trim();
    if (!s) continue;
    let qty = 1, grams: number | null = null;
    const m = s.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|grams?|oz|ounces?|lb|ml)?\b\s*(.*)$/);
    if (m) {
      qty = parseFloat(m[1].replace(',', '.'));
      if (m[2]) grams = qty * UNIT_G[single(m[2])];
      s = m[3];
    } else {
      const [first, ...rest] = s.split(/\s+/);
      if (WORDS[first] !== undefined && rest.length) { qty = WORDS[first]; s = rest.join(' '); }
    }
    s = s.replace(/^of\s+/, '');
    let food = searchFoods(s)[0];
    if (!food) {
      const words = stem(s).split(' ').filter((w) => !['cup', 'slice', 'bowl', 'glass', 'can', 'scoop', 'serving', 'plate', 'tablespoon', 'tbsp', 'handful', 'of', 'some', 'small', 'large', 'medium', 'grilled', 'boiled', 'fried', 'scrambled'].includes(w));
      if (words.length) food = searchFoods(words.join(' '))[0];
    }
    if (food && qty > 0) found.push({ food, grams: Math.round(grams ?? qty * food.unit) });
    else missed.push(raw.trim());
  }
  return { found, missed };
}
