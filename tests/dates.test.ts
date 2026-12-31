import assert from "node:assert/strict";
import test from "node:test";
import { weekDates, shiftDate, datesBetween, weekLabel } from "../src/lib/tasks/dates";
test("semana cruza mes y año, respeta inicio de semana y bisiestos",()=>{
 assert.deepEqual(weekDates("2027-01-01"),["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"]);
 assert.deepEqual(weekDates("2027-01-01","sunday"),["2026-12-27","2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02"]);
 assert.equal(shiftDate("2027-01-01",-7),"2026-12-25");
 assert.equal(shiftDate("2027-01-01",7),"2027-01-08");
 assert.deepEqual(datesBetween("2028-02-28","2028-03-01"),["2028-02-28","2028-02-29","2028-03-01"]);
 assert.match(weekLabel("2026-12-28","2027-01-03"),/2026.*2027/);
 assert.throws(()=>datesBetween("2027-01-01","2027-04-01"));
});
