import { addMinutes, format } from "date-fns";

export const fmtMin = (m: number) => {
  const r = Math.round(Math.abs(m)), h = Math.floor(r / 60);
  const s = h ? (r % 60 ? `${h} h ${r % 60} min` : `${h} h`) : `${r} min`;
  return m < 0 && r ? `-${s}` : s;
};
export const atMin = (startIso: string, min: number) => addMinutes(new Date(startIso), min);
export const fmtAt = (startIso: string, min: number) => format(atMin(startIso, min), "EEE d MMM, HH:mm");
export const fmtClock = (startIso: string, min: number) => format(atMin(startIso, min), "HH:mm");
export const fmtDay = (startIso: string, min: number) => format(atMin(startIso, min), "EEE d MMM");
export const fmtDate = (iso: string) => format(new Date(iso), "EEE d MMM, HH:mm");
