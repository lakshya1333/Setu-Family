const zone = { timeZone: "UTC" } as const;
// Chat times carry no time zone, so they are shown exactly as exported.
export const day = (at: string) => new Date(`${at.slice(0, 10)}T00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", ...zone });
export const stamp = (at: string) => new Date(`${at}Z`).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", ...zone });
export const today = () => new Date().toLocaleDateString("en-CA");
export const trust = (c: number) => (c >= 0.8 ? "Clear in chat" : c >= 0.5 ? "Worth checking" : "Unsure");
