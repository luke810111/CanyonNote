export function tripTitle(routeName: string, tripDate: string): string {
  return `${routeName}｜${tripDate.replace(/-/g, "/")}`;
}

export function validateOfficialName(value: string): string | null {
  const name = value.trim();
  if (!name || [...name].length > 100) return "請填寫 1–100 字的正式路線名稱。";
  if (/\.gpx$/i.test(name) || /^\d{4}[-_]\d{2}[-_]\d{2}[-_ ]/.test(name)) {
    return "請使用正式路線名稱，不要使用含日期時間的 GPX 檔名。";
  }
  return null;
}
