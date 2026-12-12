export const DB_KEY = "assetforge.demo.v1.brands";
export const SESSION_KEY = "assetforge.demo.v1.session";
export const seed = [
  { id: "sample-sparrow", name: "Sparrow Studio", category: "Design", description: "Downloadable design templates for small teams.", users: 4200, revenue: 186000 },
  { id: "sample-papertrail", name: "Papertrail Press", category: "Publishing", description: "A sample collection of printable workbooks.", users: 1250, revenue: 94000 },
  { id: "sample-orbit", name: "Orbit Notes", category: "Software", description: "A fictional newsletter and note-taking toolkit.", users: 7800, revenue: 320000 }
];
export const roles = ["seller", "buyer"];

export function readBrands(storage) {
  const fixtures = () => seed.map(brand => ({ ...brand }));
  try {
    const stored = JSON.parse(storage.getItem(DB_KEY));
    if (!Array.isArray(stored)) return fixtures();
    if (stored.every(item => item && typeof item.id === "string" &&
      typeof item.name === "string" && typeof item.category === "string" &&
      typeof item.description === "string" && Number.isSafeInteger(item.users) &&
      Number.isSafeInteger(item.revenue) && item.users >= 0 && item.revenue >= 0)) return stored;
    return fixtures();
  } catch { return fixtures(); }
}

export function normalizeBrand(fields, brands, id) {
  const name = fields.name.trim();
  const category = fields.category.trim();
  const description = fields.description.trim();
  if (!name || !category || !description) throw new Error("Enter a name, category, and description.");
  if (brands.some(brand => brand.id !== id && brand.name.toLowerCase() === name.toLowerCase()))
    throw new Error("A brand with this name already exists.");
  const metrics = [fields.users, fields.revenue].map(value => {
    const raw = String(value).trim();
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(Number(raw)))
      throw new Error("Enter non-negative whole numbers for users and revenue.");
    return Number(raw);
  });
  return { id, name, category, description, users: metrics[0], revenue: metrics[1] };
}
