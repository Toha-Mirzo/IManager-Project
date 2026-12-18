import * as L from "../src/lib/logic.ts";
import assert from "node:assert/strict";

assert.equal(L.letterForPct(80).letter, "A");
assert.equal(L.letterForPct(79.5).letter, "A-");
assert.equal(L.letterForPct(50).letter, "C");
assert.equal(L.letterForPct(34.9).letter, "F");
const p = L.courseProgress([{weight_pct:20,score_pct:70},{weight_pct:30,score_pct:80},{weight_pct:50,score_pct:null}]);
assert.equal(p.earned, 38); assert.equal(p.gradedWeight, 50); assert.equal(p.currentPct, 76); assert.equal(p.remainingWeight, 50);
assert.equal(L.neededOnRemaining(38, 50, 75), 74);
assert.equal(L.gpa([{credit_hours:3,points:4},{credit_hours:3,points:3}]), 3.5);
assert.equal(L.combinedCgpa(3.0, 30, [{credit_hours:3,points:4}]).toFixed(4), ((90+12)/33).toFixed(4));
assert.equal(L.combinedCgpa(null, null, [{credit_hours:3,points:2}]), 2);
assert.equal(L.standing(1.8).tone, "warn"); assert.equal(L.standing(1.5).tone, "danger"); assert.equal(L.standing(3.6).tone, "great");
const now = new Date("2026-12-18T08:00:00Z");
assert.equal(L.suggestTriage({type:"final",weight_pct:40,due_at:null}, now), "must");
assert.equal(L.suggestTriage({type:"quiz",weight_pct:2,due_at:"2026-12-10T00:00:00Z"}, now), "minimum");
assert.equal(L.suggestTriage({type:"assignment",weight_pct:0,due_at:"2026-12-10T00:00:00Z"}, now), "skip");
assert.equal(L.suggestTriage({type:"lecture",weight_pct:null,due_at:"2026-12-10T00:00:00Z"}, now), "minimum");
assert.equal(L.isoDate(L.mondayOf(now)), "2026-12-14");
const plan = L.buildPlan([
 {id:"a",type:"final",weight_pct:40,due_at:"2027-01-10T00:00:00Z",est_hours:null,triage:"must"},
 {id:"b",type:"assignment",weight_pct:10,due_at:"2026-12-20T00:00:00Z",est_hours:4,triage:"must"},
 {id:"c",type:"lecture",weight_pct:null,due_at:"2026-12-01T00:00:00Z",est_hours:null,triage:"minimum"},
 {id:"d",type:"quiz",weight_pct:0,due_at:null,est_hours:null,triage:"skip"},
], 8, now, 3);
assert.equal(plan.assignments.length, 3);
assert.equal(plan.assignments.find(x=>x.id==="b").week, "2026-12-14");
assert.equal(plan.totalHours, 4+10+0.5);
assert.equal(plan.overflowHours, 0);
assert.equal(L.localInputToIso("2026-12-20T23:59","Asia/Kuala_Lumpur"), "2026-12-20T15:59:00.000Z");
assert.equal(L.isoToLocalInput("2026-12-20T15:59:00.000Z","Asia/Kuala_Lumpur"), "2026-12-20T23:59");
console.log("all logic tests passed", plan.weeks);
