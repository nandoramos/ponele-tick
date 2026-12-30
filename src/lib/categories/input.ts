export const categoryIcons = ["house","dumbbell","briefcase","user","heart","shopping-cart","book","car","star","leaf"] as const;
export type CategoryIconName = typeof categoryIcons[number];
export function parseCategory(form:FormData) {
  const name=form.get("name"),color=form.get("color"),icon=form.get("icon");
  if(typeof name!=="string" || !name.trim() || name.trim().length>60 || typeof color!=="string" || !/^#[0-9a-f]{6}$/i.test(color) || typeof icon!=="string" || !categoryIcons.some(value=>value===icon)) return null;
  return {name:name.trim(),color,icon};
}
