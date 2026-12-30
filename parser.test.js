const test = require('node:test');
const assert = require('node:assert');
const { parseLine, parseList } = require('./parser.js');

test('real listed company', () => {
  const r = parseLine('L17110MH1973PLC019786');
  assert.deepStrictEqual([r.valid, r.listing, r.state, r.year, r.visibility],
    [true, 'Listed', 'Maharashtra', 1973, 'Public']);
});
test('lowercase, spaces and trailing comma', () => {
  assert.ok(parseLine('  u72900ka2010ptc086596, ').valid);
});
test('LLPIN with and without hyphen', () => {
  assert.strictEqual(parseLine('ACC-0023').kind, 'LLP');
  assert.strictEqual(parseLine('acb4473').value, 'ACB-4473');
});
test('wrong length', () => {
  assert.match(parseLine('L17110MH1973PLC01978').errors[0], /20 characters/);
});
test('letter O typed instead of zero', () => {
  assert.match(parseLine('L17110MH1973PLCO19786').errors[0], /16-21/);
});
test('future year and unknown type', () => {
  assert.strictEqual(parseLine('U72900KA2090XYZ086596').errors.length, 2);
});
test('unknown state is a warning, not an error', () => {
  const r = parseLine('U72900ZZ2010PTC086596');
  assert.ok(r.valid);
  assert.strictEqual(r.warnings.length, 1);
});
test('blank lines skipped, duplicates flagged', () => {
  const r = parseList('ACC-0023\n\n acc-0023 \r\n');
  assert.strictEqual(r.length, 2);
  assert.strictEqual(r[1].duplicateOf, 1);
});
test('blank lines do not change physical line numbers', () => {
  const r = parseList('ACC-0023\n\nL17110MH1973PLCO19786');
  assert.strictEqual(r[0].line, 1);
  assert.strictEqual(r[1].line, 3);
});
test('a very long list is fully processed', () => {
  const r = parseList(Array(5000).fill('L17110MH1973PLC019786').join('\n'));
  assert.strictEqual(r.length, 5000);
  assert.strictEqual(r[4999].duplicateOf, 1);
});
test('CIN listing character is enforced', () => {
  assert.match(parseLine('X17110MH1973PLC019786').errors[0], /Character 1/);
});
test('CIN industry code must be five digits', () => {
  assert.match(parseLine('U17A10MH1973PTC086596').errors[0], /industry code/);
});
test('CIN state code must be two letters', () => {
  assert.match(parseLine('U729001A2010PTC086596').errors[0], /state code/);
});
test('CIN year must be numeric', () => {
  assert.match(parseLine('U72900KA20A0PTC086596').errors[0], /year/);
});
test('CIN company type must be recognized', () => {
  assert.match(parseLine('U72900KA2010ABC086596').errors[0], /Unknown company type/);
});
test('CIN registration number must be six digits', () => {
  assert.match(parseLine('U72900KA2010PTC86A596').errors[0], /registration number/);
});
test('malformed LLPIN is reported exactly', () => {
  const r = parseLine('ABC-123');
  assert.strictEqual(r.valid, false);
  assert.strictEqual(r.kind, 'LLP');
  assert.match(r.errors[0], /3 letters followed by 4 digits/);
});
test('LLPIN is normalized and values remain case-insensitive', () => {
  const r = parseList('abc-1234\nABC1234');
  assert.strictEqual(r.length, 2);
  assert.strictEqual(r[0].value, 'ABC-1234');
  assert.strictEqual(r[1].duplicateOf, 1);
});
