/** Local calendar days, never rounded elapsed hours. Pure functions shared by all care views. */
export const CARE_SCHEDULE_CHANGED="podscape-care-schedule-changed";
export type CareReminder={intervalDays:number;lastMisted:string};
export function parseCareReminder(value:unknown):CareReminder|null{
 if(!value||typeof value!=="object")return null;
 const raw=value as Partial<CareReminder>;
 if(typeof raw.intervalDays!=="number"||!Number.isInteger(raw.intervalDays)||raw.intervalDays<1||raw.intervalDays>365)return null;
 return {intervalDays:raw.intervalDays,lastMisted:typeof raw.lastMisted==="string"?raw.lastMisted:""};
}
export function careDaysUntil(reminder:CareReminder|null|undefined,now:Date):number|null{
 if(!reminder||!/^\d{4}-\d{2}-\d{2}$/.test(reminder.lastMisted))return null;
 const [year,month,day]=reminder.lastMisted.split("-").map(Number);
 const base=new Date(Date.UTC(year,month-1,day));
 if(base.getUTCFullYear()!==year||base.getUTCMonth()!==month-1||base.getUTCDate()!==day)return null;
 const today=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
 return (base.getTime()-today)/86400000+reminder.intervalDays;
}
