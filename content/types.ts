export type Scene = {
  tag: string;          // phase label, e.g. SETUP
  n: string;            // short name for the scene stepper
  t: string;            // scene title
  stats: [string, string][]; // four live stat tiles
  say: string;          // narration (also the caption + explain text)
  key: string;          // key idea (may contain <b> and <code>)
  cmd: string;          // example terminal command; lines starting with $ are input
  svg: () => string;    // animated diagram on a 720x390 canvas
};
export type Lesson = {
  id: string; t: string; min: number;
  lvl: 'Beginner' | 'Intermediate' | 'Interview prep';
  will?: string[];
  scenes?: Scene[];     // no scenes = planned lesson ("soon")
};
export type Track = { id: string; name: string; blurb: string; color: string; tint: [string, string]; lessons: Lesson[] };
