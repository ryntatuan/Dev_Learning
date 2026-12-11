import { EXERCISES_DAY_01_08 } from './day01_08.js';
import { EXERCISES_DAY_09_20 } from './day09_20.js';

export const ALL_CHALLENGES = [...EXERCISES_DAY_01_08, ...EXERCISES_DAY_09_20];

export function getChallengesByDay(day) {
  const numDay = Number(day);
  return ALL_CHALLENGES.filter((c) => c.day === numDay);
}
