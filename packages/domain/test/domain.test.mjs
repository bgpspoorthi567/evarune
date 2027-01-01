import test from 'node:test';
import assert from 'node:assert/strict';

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function isValidDateString(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d);
}

test('countWords handles empty, whitespace, and multi-line text', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   \n\t  '), 0);
  assert.equal(countWords('One quiet morning'), 3);
  assert.equal(countWords('Line one\n\nLine   two'), 4);
});

test('entryDate format enforces YYYY-MM-DD', () => {
  assert.equal(isValidDateString('2027-01-01'), true);
  assert.equal(isValidDateString('01-01-2027'), false);
  assert.equal(isValidDateString('2027/01/01'), false);
});
