import type { ReminderConfig } from "../reminders/config";
import { recurrenceDates, type RecurrenceRule } from "./rules";

export type SeriesScope = "single" | "future" | "all";
export const scopeLabels: Record<SeriesScope,string> = {single:"Solo esta vez",future:"Esta y las futuras",all:"Todas las apariciones"};
export function isSeriesScope(value:unknown):value is SeriesScope {return value==="single"||value==="future"||value==="all";}
export type TemplateFields = {title:string;notes:string|null;hasCheckbox:boolean;isEvent:boolean;categoryId:string|null;priority:"high"|"medium"|"low";scheduledTime:string|null;reminders:ReminderConfig[]};
export type SeriesVersion = TemplateFields & {effectiveDate:string;anchorDate:string;rule:RecurrenceRule};
export type SeriesCancellation = {id:string;fromDate:string;deletedAt:string;permanent?:boolean};
export type SeriesTemplate = TemplateFields & {startDate:string;rule:RecurrenceRule;versions:SeriesVersion[];cancellations:SeriesCancellation[];archivedAt?:Date|null;pausedRanges?:{from:string;until:string}[];excludedDates?:string[]};

export function fieldsOf(value:TemplateFields):TemplateFields {
  const {title,notes,hasCheckbox,isEvent,categoryId,priority,scheduledTime,reminders}=value;
  return {title,notes,hasCheckbox,isEvent,categoryId,priority,scheduledTime,reminders:reminders??[]};
}
export function effectiveVersion(series:SeriesTemplate,date:string):SeriesVersion {
  return [...series.versions].filter(v=>v.effectiveDate<=date).sort((a,b)=>b.effectiveDate.localeCompare(a.effectiveDate))[0] ??
    {...fieldsOf(series),effectiveDate:series.startDate,anchorDate:series.startDate,rule:series.rule};
}
export function occursOn(series:SeriesTemplate,date:string) {
  if(series.excludedDates?.includes(date)||series.archivedAt||series.pausedRanges?.some(p=>p.from<=date&&date<p.until)||date<series.startDate||series.cancellations.some(c=>c.fromDate<=date))return false;
  const v=effectiveVersion(series,date);
  return recurrenceDates(v.rule,v.anchorDate,date,date).length>0;
}
export function revisedVersions(series:SeriesTemplate,date:string,scope:Exclude<SeriesScope,"single">,fields:TemplateFields,rule?:RecurrenceRule) {
  if(scope==="all"&&!rule) return [{...effectiveVersion(series,series.startDate),...fields,effectiveDate:series.startDate},...series.versions.filter(v=>v.effectiveDate>series.startDate).map(v=>({...v,...fields}))];
  const effectiveDate=scope==="all"?series.startDate:date;
  const current=effectiveVersion(series,date);
  return [...series.versions.filter(v=>v.effectiveDate<effectiveDate),{...current,...fields,effectiveDate,anchorDate:rule?effectiveDate:current.anchorDate,rule:rule??current.rule}];
}
