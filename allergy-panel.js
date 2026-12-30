import { createIndex, assess } from './allergy-checker.js?v=1';

const dialog = document.getElementById('allergyDialog');
const form = dialog.querySelector('form');
const search = form.elements.medicine;
const matches = document.getElementById('allergyMatches');
const choice = document.getElementById('allergyChoice');
const ingredient = form.elements.ingredient;
const error = document.getElementById('allergyError');
const list = document.getElementById('allergyList');
const results = document.getElementById('allergyResults');
const trigger = document.getElementById('allergyButton');
const entries = [];
let index;
let selected;
let lookup;

function add(parent, tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

function link(parent, label, href) {
  const node = add(parent, 'a', label);
  node.href = href;
  node.rel = 'noopener noreferrer';
  node.target = '_blank';
}

function clearChoice() {
  selected = null;
  choice.hidden = true;
  matches.replaceChildren();
  error.textContent = '';
}

function choose(item) {
  selected = item;
  matches.replaceChildren();
  choice.hidden = false;
  choice.querySelector('strong').textContent = item.name;
  choice.querySelector('small').textContent = item.unverified
    ? 'Unverified name. Review manually before prescribing.'
    : item.group ? 'Class check covers selected medicines only.' : 'Check the exact product and ingredients.';
  const needsIngredient = !item.group && item.ingredients.length > 1;
  ingredient.parentElement.hidden = !needsIngredient;
  ingredient.replaceChildren(new Option('Combination or unsure', ''));
  if (needsIngredient) {
    for (const name of item.ingredients) ingredient.add(new Option(name, name));
  }
  error.textContent = '';
}

function suggest() {
  clearChoice();
  const value = search.value.trim();
  if (!value || !index) return;
  const options = index.suggest(value);
  if (!options.length) {
    error.textContent = 'No match. Check the spelling and verify the product with Medsafe.';
    const unknown = add(matches, 'button', 'Record as unverified');
    unknown.type = 'button';
    unknown.onclick = () => choose({name:value, ingredients:[], unverified:true});
    return;
  }
  for (const item of options) {
    const names = item.brands?.map(brand => brand.label) || [];
    const button = add(matches, 'button', item.name);
    button.type = 'button';
    if (names.length) add(button, 'small', names.join(' · '));
    button.onclick = () => choose(item);
  }
}

function resetForm() {
  form.reset();
  clearChoice();
  search.focus();
}

function flagCard(card) {
  card.querySelector('.allergy-flag')?.remove();
  if (!entries.length || !index) return;
  const name = card.querySelector('.med-name');
  if (!name) return;
  const medicines = index.identifyCard(name.textContent);
  const warnings = medicines.flatMap(item => entries.map(allergy => assess(allergy, item)).filter(Boolean));
  for (const entry of entries) {
    if (entry.item.unverified && name.textContent.toLowerCase().includes(entry.label.toLowerCase())) {
      warnings.push({level:'Review', allergy:entry.label, reason:'Unverified medicine name. Check the ingredients manually.'});
    }
  }
  if (!warnings.length) return;
  const level = warnings.some(w => w.level === 'Avoid') ? 'Avoid' : 'Review';
  const badge = document.createElement('button');
  badge.type = 'button';
  badge.className = 'allergy-flag ' + level.toLowerCase();
  badge.textContent = level + ' · ' + [...new Set(warnings.map(w => w.allergy))].join(', ');
  badge.title = warnings.map(w => w.reason).join(' ');
  badge.onclick = event => {
    event.stopPropagation();
    dialog.showModal();
    results.scrollIntoView({block:'start'});
  };
  name.closest('.med-card-main').before(badge);
}

function update() {
  list.replaceChildren();
  results.replaceChildren();
  const alerts = [];
  trigger.textContent = entries.length ? 'Allergies (' + entries.length + ')' : 'Allergy checker';
  trigger.classList.toggle('active', entries.length > 0);
  entries.forEach((entry, i) => {
    const row = add(list, 'div', '', 'allergy-entry');
    const summary = add(row, 'div', '');
    add(summary, 'strong', entry.label);
    add(summary, 'small', entry.reactionLabel + ' · ' + entry.timeLabel);
    const remove = add(row, 'button', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove ' + entry.label);
    remove.onclick = () => {
      entries.splice(i, 1);
      update();
    };
  });
  if (entries.length) {
    for (const item of index.products) {
      const warnings = entries.map(entry => assess(entry,item)).filter(Boolean);
      if (warnings.length) alerts.push({item, warnings, avoid:warnings.some(w => w.level === 'Avoid')});
    }
    add(results, 'h3', 'Medicines to check');
    for (const entry of entries.filter(entry => entry.item.unverified)) {
      add(results, 'p', 'Unverified allergy: ' + entry.label + '. No ingredient or cross-reaction check was possible.', 'review');
    }
    add(results, 'p', 'Matches use the December 2026 NZ community schedule and selected Medsafe products. Check the exact formulation and excipients. An unflagged medicine may still be unsuitable.');
    for (const avoid of [true, false]) {
      const rows = alerts.filter(row => row.avoid === avoid);
      if (!rows.length) continue;
      add(results, 'h4', (avoid ? 'Avoid' : 'Needs review') + ' · ' + rows.length, avoid ? 'avoid' : 'review');
      for (const {item, warnings} of rows) {
        const card = add(results, 'article', '');
        add(card,'strong', item.name);
        const brands = add(card, 'div', '', 'allergy-brands');
        for (const brand of item.brands) link(brands, brand.label, brand.url);
        for (const warning of warnings) {
          const line = add(card, 'p', warning.allergy + ' · ' + warning.reason + ' ');
          link(line, warning.url.includes('bpac') ? 'bpacnz' : 'Medsafe', warning.url);
        }
      }
    }
    if (!alerts.length) add(results, 'p', 'No matching products in this index. Verify the medicine and its ingredients manually.');
  }
  document.querySelectorAll('#cardContainer .med-card').forEach(flagCard);
}

trigger.onclick = async () => {
  dialog.showModal();
  if (!lookup) {
    search.disabled = true;
    error.textContent = 'Loading NZ medicine names…';
    lookup = fetch('nz-medicine-index.json?v=2026-12').then(response => {
      if (!response.ok) throw Error('Unavailable');
      return response.json();
    }).then(createIndex);
  }
  try {
    index = await lookup;
    search.disabled = false;
    error.textContent = '';
    search.focus();
  } catch {
    lookup = null;
    error.textContent = 'Could not load the medicine index. Close and try again.';
  }
};

search.addEventListener('input', suggest);
form.addEventListener('submit', event => {
  event.preventDefault();
  if (!selected) {
    error.textContent = 'Choose a medicine or class from the matches first.';
    return;
  }
  const reaction = form.elements.reaction;
  const timing = form.elements.timing;
  if (reaction.value === 'severe' && timing.value === 'immediate') {
    error.textContent = 'Please check the timing for the severe skin reaction.';
    return;
  }
  const name = search.value.trim();
  const label = name.toLowerCase() === selected.name.toLowerCase() ? name : name + ' · ' + selected.name;
  const culprit = ingredient.value ? label + ' · ' + ingredient.value : label;
  entries.push({item:selected, selected:ingredient.value, label:culprit,
    reaction:reaction.value, timing:timing.value,
    reactionLabel:reaction.selectedOptions[0].textContent, timeLabel:timing.selectedOptions[0].textContent});
  resetForm();
  update();
  results.scrollIntoView({block:'start'});
});

document.getElementById('allergyClose').onclick = () => dialog.close();
document.getElementById('allergyClear').onclick = () => {
  entries.length = 0;
  resetForm();
  update();
};
window.addEventListener('pagehide', () => {
  entries.length = 0;
  form.reset();
  clearChoice();
  update();
  if (dialog.open) dialog.close();
});
const container = document.getElementById('cardContainer');
new MutationObserver(records => {
  if (!entries.length) return;
  const changed = new Set();
  for (const record of records) {
    if (record.target === container) {
      for (const node of record.addedNodes) if (node.matches?.('.med-card')) changed.add(node);
    } else if (record.target.parentElement?.closest('.med-name') || record.target.closest?.('.med-name')) {
      changed.add(record.target.parentElement.closest('.med-card'));
    }
  }
  changed.forEach(card => { if (card?.isConnected) flagCard(card); });
}).observe(container, {childList:true, subtree:true, characterData:true});
