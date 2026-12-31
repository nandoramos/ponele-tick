import assert from "node:assert/strict";
import test from "node:test";
import { initialPreferences,parsePreferences } from "../src/lib/preferences/input";
import { parseTaskInput } from "../src/lib/tasks/input";
import { weekDates } from "../src/lib/tasks/dates";

test("preferencias válidas, posposición personalizada y contexto explícito de creación",()=>{
 assert.deepEqual([initialPreferences.defaultList,initialPreferences.defaultPriority,initialPreferences.weekStart,initialPreferences.snoozeMinutes],["week","medium","monday",60]);
 const form=new FormData();
 for(const [key,value] of Object.entries({defaultList:"month",defaultPriority:"high",sortMode:"priority",weekStart:"sunday",snooze:"custom",customSnooze:"45",pushEnabled:"on"}))form.set(key,value);
 const result=parsePreferences(form);assert.ok(result.ok);assert.equal(result.values.snoozeMinutes,45);assert.equal(result.values.pushEnabled,true);assert.equal(result.values.notificationSound,false);
 const task=new FormData();task.set("title","Ejemplo");
 const defaults=parseTaskInput(task,result.values,true);assert.ok(defaults.ok);assert.deepEqual(defaults.planning,{list:"month"});assert.equal(defaults.task.priority,"high");
 task.set("planning","date");task.set("date","2027-01-01");
 const explicit=parseTaskInput(task,result.values,true);assert.ok(explicit.ok);assert.deepEqual(explicit.planning,{date:"2027-01-01"});
 assert.equal(weekDates("2027-01-01",result.values.weekStart)[0],"2026-12-27");
 form.set("customSnooze","0");assert.equal(parsePreferences(form).ok,false);
 form.set("snooze","60");assert.ok(parsePreferences(form).ok);
 form.set("snooze","5");assert.equal(parsePreferences(form).ok,false);
});
