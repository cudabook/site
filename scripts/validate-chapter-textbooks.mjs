#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = { window: {} };
vm.runInNewContext(read('assets/data.js'), context, { filename: 'assets/data.js' });
vm.runInNewContext(read('assets/chapter-index.js'), context, { filename: 'assets/chapter-index.js' });

const chapters = context.window.DB.chapters;
const index = context.window.CHAPTER_TEXTBOOK_INDEX;
const selected = new Set(process.argv.slice(2).filter(argument => argument.startsWith('--chapter=')).map(argument => argument.slice(10)));
const errors = [];
const schemaFields = [
  'schemaVersion', 'chapterId', 'title', 'subtitle', 'estimatedStudyHours',
  'readingGuide', 'outcomes', 'prerequisites', 'roadmap', 'notation',
  'sections', 'chapterProject', 'references', 'editorialNote'
];

function assert(condition, message) {
  if (!condition) errors.push(message);
}

function collectFigurePaths(value, result = []) {
  if (Array.isArray(value)) {
    for (const item of value) collectFigurePaths(item, result);
  } else if (value && typeof value === 'object') {
    if (typeof value.src === 'string' && value.src.endsWith('.svg')) result.push(value.src);
    for (const item of Object.values(value)) collectFigurePaths(item, result);
  }
  return result;
}

function validateTables(value, file, location) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => validateTables(item, file, `${location}[${index}]`));
  } else if (value && typeof value === 'object') {
    if (value.headers || value.rows) {
      assert(Array.isArray(value.headers) && value.headers.length > 0, `${file}: table without headers at ${location}`);
      assert(Array.isArray(value.rows), `${file}: table without rows at ${location}`);
      for (const [index, row] of (value.rows || []).entries()) {
        assert(Array.isArray(row) && row.length === value.headers.length, `${file}: table column mismatch at ${location}.rows[${index}]`);
      }
    }
    for (const [key, item] of Object.entries(value)) validateTables(item, file, `${location}.${key}`);
  }
}

const chaptersToValidate = selected.size ? chapters.filter(chapter => selected.has(chapter.id)) : chapters;
for (const id of selected) assert(chapters.some(chapter => chapter.id === id), `Unknown chapter selector ${id}`);
if (!selected.size) assert(Object.keys(index).length === chapters.length, `Index has ${Object.keys(index).length} entries; expected ${chapters.length}`);
let totalSections = 0;
let totalCharacters = 0;

for (const chapter of chaptersToValidate) {
  const file = index[chapter.id];
  assert(typeof file === 'string', `Missing index entry for ${chapter.id}`);
  if (!file) continue;

  let book;
  try {
    book = JSON.parse(read(file));
  } catch (error) {
    errors.push(`${file}: ${error.message}`);
    continue;
  }

  for (const field of schemaFields) assert(field in book, `${file}: missing ${field}`);
  assert(book.schemaVersion === 1, `${file}: unsupported schemaVersion`);
  assert(book.chapterId === chapter.id, `${file}: chapterId mismatch`);
  assert(book.title === chapter.title || book.title.startsWith(chapter.title), `${file}: chapter title mismatch`);

  assert(Array.isArray(book.sections), `${file}: sections must be an array`);
  if (!Array.isArray(book.sections)) continue;
  const expected = chapter.sections.map(section => section.n);
  const actual = book.sections.map(section => section.id);
  assert(JSON.stringify(actual) === JSON.stringify(expected), `${file}: section IDs/order mismatch`);
  totalSections += actual.length;
  totalCharacters += [...read(file)].filter(char => char.codePointAt(0) >= 0x4e00 && char.codePointAt(0) <= 0x9fff).length;

  for (const section of book.sections) {
    assert(section.title === chapter.sections.find(item => item.n === section.id)?.t, `${file}: title mismatch for ${section.id}`);
    assert(typeof section.purpose === 'string' && section.purpose.length >= 20, `${file}: insufficient purpose for ${section.id}`);
    assert(Array.isArray(section.sections) && section.sections.length >= 1, `${file}: needs teaching topics for ${section.id}`);
    assert(section.lab?.title && Array.isArray(section.lab.steps) && section.lab.steps.length >= 4, `${file}: insufficient lab for ${section.id}`);
    if (section.lab?.setup !== undefined) assert(Array.isArray(section.lab.setup), `${file}: lab setup must be an array for ${section.id}`);
    assert(Array.isArray(section.lab.acceptance) && section.lab.acceptance.length >= 3, `${file}: insufficient acceptance criteria for ${section.id}`);
    assert(Array.isArray(section.exercises) && section.exercises.length >= 2, `${file}: needs >=2 exercises for ${section.id}`);
    for (const [index, exercise] of section.exercises.entries()) {
      assert(exercise.question && exercise.answer, `${file}: incomplete exercise ${section.id}.${index + 1}`);
    }

    const topics = [];
    const visit = values => {
      for (const topic of values || []) {
        topics.push(topic);
        visit(topic.sections);
        visit(topic.subsectionsContinued);
      }
    };
    visit(section.sections);
    assert(topics.length >= 2, `${file}: missing topic content for ${section.id}`);
    assert(section.equations?.length || topics.some(topic => topic.equations?.length), `${file}: no equations in ${section.id}`);
    assert(section.workedExamples?.length || topics.some(topic => topic.workedExamples?.length), `${file}: no worked example in ${section.id}`);
    assert(section.table || section.commonErrors?.length || topics.some(topic => topic.table || topic.commonErrors?.length), `${file}: no comparison table or diagnostic errors in ${section.id}`);
    for (const topic of topics) {
      assert(typeof topic.heading === 'string' && topic.heading.length > 4, `${file}: topic without heading in ${section.id}`);
      assert(Array.isArray(topic.paragraphs) && topic.paragraphs.length >= 2, `${file}: topic ${topic.heading} needs multiple paragraphs`);
      for (const [index, paragraph] of (topic.paragraphs || []).entries()) {
        assert(typeof paragraph === 'string' && [...paragraph].length >= 70, `${file}: short paragraph ${section.id}.${topic.heading}.${index + 1}`);
      }
      for (const equation of topic.equations || []) {
        assert(equation.label && equation.mathml && equation.explanation, `${file}: incomplete equation in ${section.id}`);
      }
      for (const example of topic.workedExamples || []) {
        assert(example.title && example.given && Array.isArray(example.steps) && example.steps.length >= 2 && example.conclusion, `${file}: incomplete worked example in ${section.id}`);
      }
    }
    for (const topic of topics) {
      if (topic.figure) {
        assert(topic.figure.src && topic.figure.alt && topic.figure.caption, `${file}: incomplete figure in ${section.id}`);
      }
    }
    assert(section.lab.title && section.lab.goal, `${file}: incomplete lab context for ${section.id}`);
    if (chapter.id !== 'c01') {
      assert(Array.isArray(section.lab.setup) && section.lab.setup.length > 0 && section.lab.limitations, `${file}: incomplete lab context for ${section.id}`);
    }
    assert(section.exercises?.every(exercise => typeof exercise.question === 'string' && typeof exercise.answer === 'string'), `${file}: malformed exercise in ${section.id}`);
  }

  const chapterFigures = collectFigurePaths(book);
  for (const figure of chapterFigures) {
    assert(fs.existsSync(path.join(root, figure)), `${file}: missing local figure ${figure}`);
  }
  if (chapter.id !== 'c01') {
    const overviewPath = `assets/chapters/${chapter.id}-overview.svg`;
    assert(fs.existsSync(path.join(root, overviewPath)), `${file}: missing chapter overview SVG`);
    assert(chapterFigures.includes(overviewPath), `${file}: overview SVG is not referenced by the chapter`);
    if (fs.existsSync(path.join(root, overviewPath))) {
      const svg = read(overviewPath);
      assert(/<svg\b/.test(svg) && /viewBox=/.test(svg), `${overviewPath}: missing SVG root or viewBox`);
      assert(/<title\b/.test(svg) && /<desc\b/.test(svg), `${overviewPath}: missing accessible title/description`);
      assert(!/(?:href|src)=["']https?:\/\//i.test(svg), `${overviewPath}: external asset reference`);
      if (/<animate\b|<animateTransform\b/.test(svg)) {
        assert(/prefers-reduced-motion/.test(svg), `${overviewPath}: animation lacks reduced-motion handling`);
      }
    }
  }
  assert(Array.isArray(book.references) && book.references.length >= 2, `${file}: insufficient references`);
  for (const [index, reference] of (book.references || []).entries()) {
    assert(/^https?:\/\//.test(reference.url || ''), `${file}: invalid reference URL at ${index + 1}`);
    assert(reference.title && reference.use, `${file}: incomplete reference at ${index + 1}`);
  }
  for (const [index, resource] of (book.resources || []).entries()) {
    assert(resource.label && resource.description && resource.path, `${file}: incomplete local resource at ${index + 1}`);
    assert(fs.existsSync(path.join(root, resource.path)), `${file}: missing local resource ${resource.path}`);
  }
  assert(Array.isArray(book.notation) && book.notation.length >= 3, `${file}: insufficient notation`);
  assert(Array.isArray(book.roadmap) && book.roadmap.length >= 3, `${file}: insufficient roadmap`);
  assert(Array.isArray(book.chapterProject?.deliverables) && book.chapterProject.deliverables.length >= 3, `${file}: insufficient chapter project deliverables`);
  assert(Array.isArray(book.chapterProject?.rubric) && book.chapterProject.rubric.length >= 3, `${file}: insufficient project rubric`);
  validateTables(book, file, 'root');
}

if (errors.length) {
  console.error(errors.map(error => `ERROR ${error}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Validated ${chaptersToValidate.length} chapter files and ${totalSections} curriculum sections.`);
  console.log(`Chapter JSON total: ${totalCharacters.toLocaleString('en-US')} CJK characters.`);
}
