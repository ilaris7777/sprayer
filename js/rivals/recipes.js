// Written by tools/aical.mjs --recipes. Do not edit by hand.
// WALL: how much a wall lifts or drops a rival's score compared with the buff wall the writers were measured on (expect.js).
// RECIPES: tested plans of the career's fixed battles and jams: { mission: { writer: [[style, hand, seed, score], ...] } }.
// Each was painted on the mission's own wall and judged there, so no draw is a collapse or a spike.
export const WALL = {"wagon":-1.45,"container":-1.04,"kaappi":-0.67,"yotiili":-0.33,"blocks":-0.19,"render":0.58,"brick":0.67,"wood":-0.31};
export const RECIPES = {
  'op-2-2': {"kiisu":[["s-kuplat",0.18,3131,5.6],["s-kuplat",0.2,3262,6],["s-kuplat",0.19,3393,6.2]],"sirkka":[["s-oneliner",0.4,3917,5.3],["s-tagi",0.29,3524,5.1],["s-oneliner",0.4,4048,5.1]],"kuura":[["s-oldenglish",0.68,3131,5.3],["s-kuplat",0.18,3262,5.7],["s-kuplat",0.21,3655,6.2]]},
  'c1-12': {"rosti":[["s-hollow",0.52,3262,4.8],["s-tagi",0.3,3917,4.9],["s-tagi",0.3,4048,4.8]]},
};
