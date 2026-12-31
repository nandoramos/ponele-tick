import { isFlexibleList,type FlexibleList,type Priority } from "../tasks/input";

export const snoozeOptions=[10,30,60,120,1440] as const;
export type PreferenceValues={defaultList:FlexibleList;defaultPriority:Priority;sortMode:"manual"|"priority";weekStart:"monday"|"sunday";snoozeMinutes:number;pushEnabled:boolean;notificationSound:boolean};
export const initialPreferences:PreferenceValues={defaultList:"week",defaultPriority:"medium",sortMode:"manual",weekStart:"monday",snoozeMinutes:60,pushEnabled:false,notificationSound:true};
export function parsePreferences(form:FormData):{ok:true;values:PreferenceValues}|{ok:false;error:string}{
 const defaultList=form.get("defaultList"),defaultPriority=form.get("defaultPriority"),weekStart=form.get("weekStart"),sortMode=form.get("sortMode");
 if(!isFlexibleList(defaultList)||(defaultPriority!=="low"&&defaultPriority!=="medium"&&defaultPriority!=="high")||(weekStart!=="monday"&&weekStart!=="sunday")||(sortMode!=="manual"&&sortMode!=="priority"))return {ok:false,error:"Los valores de configuración no son válidos."};
 const raw=form.get("snooze"),custom=raw==="custom";
 const minutes=Number(custom?form.get("customSnooze"):raw);
 if(!Number.isInteger(minutes)||minutes<1||minutes>10080||(!custom&&!snoozeOptions.some(value=>value===minutes)))return {ok:false,error:"La posposición debe ser entre 1 minuto y 7 días."};
 return {ok:true,values:{defaultList,defaultPriority,sortMode,weekStart,snoozeMinutes:minutes,pushEnabled:form.get("pushEnabled")==="on",notificationSound:form.get("notificationSound")==="on"}};
}
