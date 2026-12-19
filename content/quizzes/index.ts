import type { Quiz } from './_q';
import { CORE } from './core';
import { PLATFORM } from './platform';
import { CLOUD } from './cloud';

export type { Quiz, QuizQ } from './_q';
/** Three quick questions for each lesson, by lesson id. */
export const QUIZZES: Record<string, Quiz> = { ...CORE, ...PLATFORM, ...CLOUD };
