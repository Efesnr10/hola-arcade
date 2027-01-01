import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { CONVERSATION_SCENARIOS } from '../src/data/conversationData.ts';
import { COURSE_LESSONS } from '../src/data/coursePathData.ts';
import {
  EXTRA_GRAMMAR_DATA,
  EXTRA_LISTENING_DATA,
  EXTRA_SPEAKING_DATA,
  EXTRA_VOCAB_DATA,
  EXTRA_WRITING_DATA,
} from '../src/data/extraData.ts';
import {
  EXTRA2_GRAMMAR_DATA,
  EXTRA2_LISTENING_DATA,
  EXTRA2_SPEAKING_DATA,
  EXTRA2_VOCAB_DATA,
  EXTRA2_WRITING_DATA,
} from '../src/data/extraData2.ts';
import { GRAMMAR_DATA } from '../src/data/grammarData.ts';
import { LISTENING_DATA } from '../src/data/listeningData.ts';
import { PLACEMENT_QUESTIONS } from '../src/data/placementData.ts';
import { READING_PASSAGES } from '../src/data/readingData.ts';
import { SPEAKING_DATA } from '../src/data/speakingData.ts';
import { VOCAB_DATA } from '../src/data/vocabData.ts';
import { WRITING_DATA } from '../src/data/writingData.ts';

const execFileAsync = promisify(execFile);
const outDir = path.resolve('./public/audio');
await fs.mkdir(outDir, { recursive: true });

const phrases = new Set();
const add = (t) => {
  const cleaned = (t ?? '').trim();
  if (cleaned) phrases.add(cleaned);
};

// 1. Core 5 mini-games (780 items)
for (const v of [...VOCAB_DATA, ...EXTRA_VOCAB_DATA, ...EXTRA2_VOCAB_DATA]) {
  add(v.es);
  add(v.exampleEs);
}
for (const l of [...LISTENING_DATA, ...EXTRA_LISTENING_DATA, ...EXTRA2_LISTENING_DATA]) {
  add(l.audioText);
}
for (const s of [...SPEAKING_DATA, ...EXTRA_SPEAKING_DATA, ...EXTRA2_SPEAKING_DATA]) {
  add(s.es);
}
for (const g of [...GRAMMAR_DATA, ...EXTRA_GRAMMAR_DATA, ...EXTRA2_GRAMMAR_DATA]) {
  add(g.fullSentenceEs);
}
for (const w of [...WRITING_DATA, ...EXTRA_WRITING_DATA, ...EXTRA2_WRITING_DATA]) {
  add(w.expectedEs);
  if (w.type === 'dialogue_blank' && w.sentenceWithBlank) {
    add(w.sentenceWithBlank.replace('___', w.expectedEs).replace(/^—\s*/, ''));
  }
}

// 2. Placement Exam
for (const p of PLACEMENT_QUESTIONS) {
  if (p.audioText) add(p.audioText);
}

// 3. Málaga Street Conversations (including polite repeat/clarification lines)
const CLARIFICATION_LINES = [
  'Perdona, no te he entendido bien. ¿Puedes repetirme tu respuesta en español?',
  'Mmm, creo que no entendí esa respuesta. ¿Me lo puedes decir otra vez en español?',
  'Disculpa, con el ambiente de la calle no te entendí bien. ¿Puedes responderme de nuevo en español?',
];
for (const line of CLARIFICATION_LINES) {
  add(line);
}
for (const sc of CONVERSATION_SCENARIOS) {
  add(sc.closingEs);
  for (const turn of sc.turns) {
    add(turn.speakerEs);
    for (const opt of turn.options) {
      add(opt.es);
      add(opt.reactionEs);
    }
  }
}

// 4. Reading Lab (per paragraph + glossary words + title + Spanish questions)
for (const passage of READING_PASSAGES) {
  add(passage.titleEs);
  for (const para of passage.paragraphsEs) {
    add(para);
  }
  for (const g of passage.glossary) {
    add(g.word);
  }
  for (const q of passage.questions) {
    add(q.promptEs);
  }
}

// 5. Duolingo-style Course Path lessons
for (const lesson of COURSE_LESSONS) {
  for (const kv of lesson.keyVocab) {
    add(kv.es);
  }
  for (const ex of lesson.exercises) {
    if (ex.audioEs) add(ex.audioEs);
  }
}

const list = [...phrases];
console.log(`Ensuring ${list.length} unique es-ES MP3 audio clips...`);
const manifest = {};
let newlyGenerated = 0;

let idx = 0;
async function worker() {
  while (idx < list.length) {
    const myIdx = idx++;
    const text = list[myIdx];
    const hash = createHash('sha1').update(text).digest('hex').slice(0, 12);
    const filename = `es-${hash}.mp3`;
    const mp3Path = path.join(outDir, filename);
    const wavPath = path.join(os.tmpdir(), `hola-${hash}.wav`);

    try {
      await fs.access(mp3Path);
    } catch {
      await execFileAsync('pico2wave', ['-l', 'es-ES', '-w', wavPath, text]);
      await execFileAsync('lame', [
        '--silent',
        '-m',
        'm',
        '-b',
        '40',
        '--resample',
        '22.05',
        wavPath,
        mp3Path,
      ]);
      await fs.unlink(wavPath).catch(() => {});
      newlyGenerated += 1;
    }
    manifest[text] = `/audio/${filename}`;
  }
}

await Promise.all(Array.from({ length: 8 }, () => worker()));

const tsContent =
  '// Auto-generated static Castilian Spanish (es-ES) MP3 audio manifest\n' +
  'export const SPANISH_AUDIO_MANIFEST: Record<string, string> = ' +
  JSON.stringify(manifest, null, 2) +
  ';\n';

await fs.writeFile('./src/data/audioManifest.ts', tsContent, 'utf8');
console.log(`Done! Total clips: ${list.length}, newly synthesized: ${newlyGenerated}`);
