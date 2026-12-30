const $ = id => document.getElementById(id);
const PAGE = 100;
const SAMPLE = ['L17110MH1973PLC019786', 'U72900KA2010PTC086596', 'u62013mh2023ptc411571',
  'ACC-0023', 'ACB4473', 'L17110MH1973PLCO19786', 'U72900ZZ2090XYZ086596', 'ACC-0023'].join('\n');
let all = [], filter = 'All', shown = PAGE;

const FILTERS = {
  All: () => true,
  Valid: r => r.valid,
  Invalid: r => !r.valid,
  Duplicates: r => r.duplicateOf
};

// textContent only, so pasted text can never run as HTML
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function fields(r) {
  if (r.kind === 'LLP') return [['Type', 'LLP'], ['Listed', 'Not in an LLPIN'],
    ['State', 'Not in an LLPIN'], ['Year', 'Not in an LLPIN']];
  const type = r.type ? r.type + (r.visibility ? ` (${r.visibility.toLowerCase()})` : '') : 'Unknown';
  return [['Type', type], ['Listed', r.listing || 'Unknown'],
    ['State', r.state || 'Unknown'], ['Year', r.year || 'Unknown']];
}

function breakdown(value) {
  const details = el('details');
  details.append(el('summary', 'See how it breaks down'));
  const list = el('dl', null, 'parts');
  [['Listing', 0, 1], ['Industry', 1, 6], ['State', 6, 8], ['Year', 8, 12],
   ['Type', 12, 15], ['Registration', 15, 21]].forEach(([name, a, b]) => {
    const part = el('div');
    part.append(el('dd', value.slice(a, b)), el('dt', name));
    list.append(part);
  });
  details.append(list);
  return details;
}

function card(r) {
  const item = el('li', null, r.valid ? 'ok' : 'bad');
  const head = el('div', null, 'head');
  head.append(el('code', r.value), el('strong', r.valid ? 'Valid' : 'Invalid'), el('span', `Line ${r.line}`));
  item.append(head);

  if (r.kind !== 'Unknown') {
    const list = el('dl', null, 'facts');
    fields(r).forEach(([name, val]) => {
      const pair = el('div');
      pair.append(el('dt', name), el('dd', val));
      list.append(pair);
    });
    item.append(list);
  }
  r.errors.forEach(t => item.append(el('p', t, 'error')));
  r.warnings.forEach(t => item.append(el('p', t, 'warning')));
  if (r.duplicateOf) item.append(el('p', `Same as line ${r.duplicateOf}`, 'warning'));
  if (r.kind === 'Company') item.append(breakdown(r.value));
  return item;
}

function render() {
  const list = all.filter(FILTERS[filter]);
  $('filters').replaceChildren(...Object.keys(FILTERS).map(name => {
    const button = el('button', `${name} ${all.filter(FILTERS[name]).length}`);
    button.setAttribute('aria-pressed', name === filter);
    button.onclick = () => { filter = name; shown = PAGE; render(); };
    return button;
  }));
  $('results').replaceChildren(...list.slice(0, shown).map(card));
  if (!list.length) $('results').append(el('li', `No ${filter.toLowerCase()} numbers in this list.`));
  $('more').hidden = list.length <= shown;
}

function run() {
  updateCount();
  all = parseList($('input').value);
  filter = 'All';
  shown = PAGE;
  $('report').hidden = !all.length;
  $('message').textContent = all.length
    ? `Checked ${all.length} ${all.length === 1 ? 'number' : 'numbers'}${all.length > PAGE ? '. Results are shown in batches of 100.' : '.'}`
    : 'Paste at least one number, or try the sample data.';
  if (all.length) render();
}

function updateCount() {
  const text = $('input').value;
  const count = text ? text.split(/\r?\n/).filter(line => line.trim()).length : 0;
  $('count').textContent = `${count} ${count === 1 ? 'line' : 'lines'}`;
}

// Quote every cell and defuse spreadsheet formulas
const cell = v => {
  let s = String(v ?? '');
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
};

function download() {
  const rows = [['Line', 'Number', 'Valid', 'Kind', 'Listing', 'State', 'Year', 'Company type', 'Public or private', 'Notes']];
  all.forEach(r => rows.push([r.line, r.value, r.valid ? 'Yes' : 'No', r.kind, r.listing, r.state,
    r.year, r.type, r.visibility,
    [...r.errors, ...r.warnings, r.duplicateOf ? `Same as line ${r.duplicateOf}` : ''].filter(Boolean).join('; ')]));
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  link.download = 'cin-results.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

$('check').onclick = () => { clearTimeout(timer); run(); };
// Check automatically once typing or pasting pauses
let timer;
$('input').oninput = () => {
  updateCount();
  clearTimeout(timer);
  timer = setTimeout(() => {
    if ($('input').value.trim()) run();
    else { $('report').hidden = true; $('message').textContent = ''; }
  }, 500);
};
$('sample').onclick = () => { $('input').value = SAMPLE; run(); };
$('clear').onclick = () => { clearTimeout(timer); $('input').value = ''; all = []; $('report').hidden = true; $('message').textContent = ''; updateCount(); $('input').focus(); };
$('more').onclick = () => { shown += PAGE; render(); };
$('csv').onclick = download;
