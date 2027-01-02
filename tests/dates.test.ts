import assert from "node:assert/strict";
import test from "node:test";
import { weekDates, shiftDate, datesBetween, weekLabel, monthGrid, shiftMonth, relativeDayLabel, navigationDayLabel } from "../src/lib/tasks/dates";
test("semana cruza mes y año, respeta inicio de semana y bisiestos",()=>{
 assert.deepEqual(weekDates("2027-01-01"),["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"]);
 assert.deepEqual(weekDates("2027-01-01","sunday"),["2026-12-27","2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02"]);
 assert.equal(shiftDate("2027-01-01",-7),"2026-12-25");
 assert.equal(shiftDate("2027-01-01",7),"2027-01-08");
 assert.deepEqual(datesBetween("2028-02-28","2028-03-01"),["2028-02-28","2028-02-29","2028-03-01"]);
 assert.match(weekLabel("2026-12-28","2027-01-03"),/2026.*2027/);
 assert.throws(()=>datesBetween("2027-01-01","2027-04-01"));
});

test("calendario mensual: columnas correctas, meses de 28/29/30/31 días y días vecinos",()=>{
 const days=monthGrid("2026-12-30");
 assert.equal(days[0],"2026-11-30");assert.equal(days.at(-1),"2027-01-03");assert.equal(days.length,35);
 const leap=monthGrid("2028-02-19","sunday");
 assert.equal(leap[0],"2028-01-30");assert.equal(leap.at(-1),"2028-03-04");assert.ok(leap.includes("2028-02-29"));
 assert.equal(shiftMonth("2027-01-31",1),"2027-02-28");assert.equal(shiftMonth("2027-12-31",1),"2028-01-31");
 assert.equal(monthGrid("2027-05-05").length,42);
});

test("día navegable: hoy, mañana, próximo día, distancia futura y días pasados",()=>{
 const today="2027-01-01";
 assert.equal(relativeDayLabel(today,today),"Hoy");
 assert.equal(relativeDayLabel(today,"2027-01-02"),"Mañana");
 assert.equal(relativeDayLabel(today,"2027-01-05"),"Próximo martes");
 assert.equal(relativeDayLabel(today,"2027-01-08"),"Próximo viernes");
 assert.equal(relativeDayLabel(today,"2027-01-09"),"En 8 días");
 assert.equal(relativeDayLabel(today,"2027-01-11"),"En 10 días");
 assert.equal(relativeDayLabel(today,"2026-12-31"),"Hace 1 día");
 assert.equal(relativeDayLabel(today,"2026-12-27"),"Hace 5 días");
 assert.equal(relativeDayLabel("2028-02-28","2028-02-29"),"Mañana");
 assert.match(navigationDayLabel(today,"2026-12-31"),/2026/);
 assert.throws(()=>relativeDayLabel(today,"2027-02-30"));
});
