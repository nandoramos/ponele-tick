import { isCategoryId, isDate, isFlexibleList, type FlexibleList, type Priority } from "./input";

export type SearchFilters={text:string;categoryId?:string|null;priority?:Priority;state?:"pending"|"done"|"no-checkbox";from?:string;to?:string;planning?:FlexibleList|"dated"};
export function parseSearchFilters(query:Record<string,unknown>):SearchFilters {
  const text=typeof query.q==="string"?query.q.trim().slice(0,250):"";
  const categoryId=query.categoria==="none"?null:isCategoryId(query.categoria)?query.categoria:undefined;
  const priority=query.prioridad==="high"||query.prioridad==="medium"||query.prioridad==="low"?query.prioridad:undefined;
  const state=query.estado==="pending"||query.estado==="done"||query.estado==="no-checkbox"?query.estado:undefined;
  const from=isDate(query.desde)?query.desde:undefined,to=isDate(query.hasta)?query.hasta:undefined;
  const planning=query.lista==="dated"||isFlexibleList(query.lista)?query.lista:undefined;
  return {text,categoryId,priority,state,from,to,planning};
}
