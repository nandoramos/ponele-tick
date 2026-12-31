import assert from "node:assert/strict";
import test from "node:test";
import {localDate} from "../src/lib/tasks/input";
import {defaultRule,recurrenceDates,parseRecurrence,recurrenceSummary} from "../src/lib/recurrence/rules";
test("semanal independiente, mensual ordinal, meses inexistentes, bisiestos y finales",()=>{
 const start="2027-01-04";
 const weekly={...defaultRule(start),frequency:"weekly" as const,weekdays:[0,2,4],end:{type:"count" as const,count:4}};
 assert.deepEqual(recurrenceDates(weekly,start,start,"2027-01-20"),["2027-01-04","2027-01-06","2027-01-08","2027-01-11"]);
 const monthly={...defaultRule("2027-01-31"),frequency:"monthly" as const};
 assert.deepEqual(recurrenceDates(monthly,"2027-01-31","2027-01-01","2027-04-30"),["2027-01-31","2027-03-31"]);
 const ordinal={...defaultRule("2027-01-02"),frequency:"monthly" as const,monthMode:"ordinal" as const,ordinal:1,ordinalWeekday:5};
 assert.deepEqual(recurrenceDates(ordinal,"2027-01-02","2027-01-01","2027-03-31"),["2027-01-02","2027-02-06","2027-03-06"]);
 assert.deepEqual(recurrenceDates({...ordinal,ordinal:-1,ordinalWeekday:4},"2027-01-01","2027-01-01","2027-03-31"),["2027-01-29","2027-02-26","2027-03-26"]);
 const annual={...defaultRule("2024-02-29"),frequency:"yearly" as const};
 assert.deepEqual(recurrenceDates(annual,"2024-02-29","2024-01-01","2030-12-31"),["2024-02-29","2028-02-29"]);
 const daily={...defaultRule(start),interval:2,end:{type:"date" as const,date:"2027-01-08"}};
 assert.deepEqual(recurrenceDates(daily,start,start,"2027-01-09"),["2027-01-04","2027-01-06","2027-01-08"]);
 const form=new FormData();form.set("recurrence","weekly");assert.equal(parseRecurrence(form,start).ok,false);form.append("weekdays","0");form.append("weekdays","2");
 const result=parseRecurrence(form,start);assert.ok(result.ok&&result.rule);assert.match(recurrenceSummary(result.rule),/lunes, miércoles/);
});

test("las fechas locales no se desplazan al cambiar el horario de verano",()=>{
 const start="2027-03-12";
 const rule=defaultRule(start);
 assert.deepEqual(recurrenceDates(rule,start,start,"2027-03-16"),["2027-03-12","2027-03-13","2027-03-14","2027-03-15","2027-03-16"]);
 assert.equal(localDate("America/New_York",new Date("2027-03-14T04:00:00Z")),"2027-03-13");
 assert.equal(localDate("America/New_York",new Date("2027-03-15T04:00:00Z")),"2027-03-15");
});
