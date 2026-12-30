// The Schedule lists product names, not a complete excipient or allergy database.
const medsafe = 'https://www.medsafe.govt.nz/DbSearch/InfoSearch';
const bpac = 'https://bpac.org.nz/antibiotics/bpacnz-antibiotics-guide.pdf#page=3';
const ibuprofen = 'https://www.medsafe.govt.nz/profs/Datasheet/i/IbuprofenRelieveTab.pdf#page=2';
const product = id => 'https://www.medsafe.govt.nz/DbSearch/ProductDetail?Product_id=' + id;
const supplemental = [
  ['Amoxicillin', 'Amoxil', product(4362)],
  ['Paracetamol', 'Panadol', product(8657)],
  ['Paracetamol with caffeine', 'Panadol Extra', product(8711)],
  ['Paracetamol with codeine', 'Panadeine', product(455)],
  ['Ibuprofen', 'Brufen', 'https://www.medsafe.govt.nz/profs/datasheet/b/brufentab.pdf'],
  ['Ibuprofen', 'Nurofen 400 DS', 'https://www.medsafe.govt.nz/Profs/Datasheet/n/nurofendoublestrengthtab.pdf'],
  ['Ibuprofen with codeine', 'Nurofen Plus', 'https://www.medsafe.govt.nz/profs/datasheet/n/nurofenplustab.pdf'],
  ['Trimethoprim with sulphamethoxazole [Co-trimoxazole]', 'Bactrim', product(2599)]
];
const aliases = {
  amoxycillin:'amoxicillin', cephalexin:'cefalexin', acetaminophen:'paracetamol',
  'acetylsalicylic acid':'aspirin', asa:'aspirin', lignocaine:'lidocaine',
  sulfamethoxazole:'sulphamethoxazole', 'clavulanate':'clavulanic acid',
  'co amoxiclav':'amoxicillin with clavulanic acid', amoxiclav:'amoxicillin with clavulanic acid',
  'co trimoxazole':'trimethoprim with sulphamethoxazole [Co-trimoxazole]',
  cotrimoxazole:'trimethoprim with sulphamethoxazole [Co-trimoxazole]',
  'penicillin g':'benzylpenicillin', 'penicillin v':'phenoxymethylpenicillin',
  'amoxicillin clavulanate':'amoxicillin with clavulanic acid',
  'amoxicillin clavulanic acid':'amoxicillin with clavulanic acid',
  'amoxycillin clavulanate':'amoxicillin with clavulanic acid',
  'amoxycillin clavulanic acid':'amoxicillin with clavulanic acid',
  'trimethoprim sulfamethoxazole':'trimethoprim with sulphamethoxazole [Co-trimoxazole]',
  'trimethoprim sulphamethoxazole':'trimethoprim with sulphamethoxazole [Co-trimoxazole]',
  'paracetamol codeine':'paracetamol with codeine',
  'ibuprofen codeine':'ibuprofen with codeine'
};
const penicillins = ['amoxicillin','benzylpenicillin','flucloxacillin','phenoxymethylpenicillin'];
const cephalosporins = ['cefalexin','cefaclor','cefazolin','cefuroxime','ceftriaxone'];
const nsaids = ['aspirin','ibuprofen','diclofenac','naproxen','celecoxib','indometacin','meloxicam','ketoprofen','parecoxib'];
const groups = [
  ['Penicillins', ['penicillin','penicillins','penicillin allergy'], penicillins],
  ['Cephalosporins', ['cephalosporin','cephalosporins'], cephalosporins],
  ['Beta-lactam antibiotics', ['beta lactam','beta lactams','beta lactam antibiotics'], [...penicillins,...cephalosporins]],
  ['NSAIDs', ['nsaid','nsaids','non steroidal anti inflammatory drugs'], nsaids],
  ['Sulfonamide antibiotics', ['sulfa','sulpha','sulfonamide','sulphonamide','sulfonamides','sulphonamides','sulfonamide antibiotics'], ['sulphamethoxazole','sulfadiazine']]
];

function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

function ingredients(name) {
  return [...new Set(name.replace(/\s*\[[^\]]+\]|\s*\(.*?\)/g,'').split(/ with | and |, /i)
    .map(normalize).map(part => part.replace(/ (hydrochloride|sodium|potassium|sulphate|sulfate|phosphate|monohydrate|axetil|nitrate|tartrate|citrate|acetate|maleate|bromide|mesilate|dihydrate|ethyl succinate|silver)$/,''))
    .map(part => part.replace(/^benzathine benzylpenicillin$/, 'benzylpenicillin'))
    .filter(Boolean))];
}

export function createIndex(schedule) {
  const products = schedule.products.map(([name, brands]) => ({
    name, brands:brands.map(label => ({label, url:schedule.source})), ingredients:ingredients(name)
  }));
  for (const [name, label, url] of supplemental) {
    let item = products.find(row => row.name === name);
    if (!item) {
      item = {name, brands:[], ingredients:ingredients(name)};
      products.push(item);
    }
    item.brands.push({label, url});
  }
  const lookup = new Map();
  // A supplier name by itself is insufficient to identify a product.
  const supplierNames = new Set(['sandoz','aft','pfizer','noumed','ethics','multichem','baxter','accord','hikma','hameln','martindale','viatris','rosemont','wockhardt','medsurge','hospira','amdipharm']);
  const add = (name, item) => {
    const key = normalize(name);
    if (!key) return;
    if (!lookup.has(key)) lookup.set(key, []);
    const list = lookup.get(key);
    if (!list.some(match => match.name === item.name)) list.push(item);
  };
  const substances = new Map();
  for (const item of products) {
    add(item.name, item);
    for (const brand of item.brands) {
      if (!supplierNames.has(normalize(brand.label))) add(brand.label, item);
    }
    for (const key of item.ingredients) {
      if (!substances.has(key)) substances.set(key, {name:key, ingredients:[key]});
    }
  }
  for (const [key, substance] of substances) {
    if (!lookup.has(key)) add(key, substance);
  }
  for (const [alias, name] of Object.entries(aliases)) {
    const target = lookup.get(normalize(name));
    if (target) target.forEach(item => add(alias,item));
  }
  for (const [name, names, members] of groups) {
    const group = {name, ingredients:members, group:true};
    for (const alias of names) add(alias, group);
  }
  // Brand families require a formulation choice when more than one product fits.
  for (const [term, match] of [['nurofen','Nurofen 400 DS'], ['nurofen','Nurofen Plus'],
    ['alphamox','Alphamox 125'], ['curam duo','Curam Duo 500/125'], ['amoxiclav','Amoxiclav Devatis Forte']]) {
    lookup.get(normalize(match))?.forEach(item => add(term,item));
  }
  const names = [...lookup.keys()].sort((a,b) => b.length - a.length);
  function suggest(text) {
    const key = normalize(text);
    if (!key || supplierNames.has(key)) return [];
    const exact = lookup.get(key);
    if (exact) return exact;
    const matches = new Map();
    for (const name of names) {
      if (!name.includes(key)) continue;
      for (const item of lookup.get(name)) matches.set(item.name, item);
    }
    return [...matches.values()].slice(0,12);
  }
  function identifyCard(title) {
    const text = ' ' + normalize(title) + ' ';
    const found = new Set();
    let remaining = text;
    for (const name of names) {
      if (name.length < 3 || !remaining.includes(' ' + name + ' ')) continue;
      const matches = lookup.get(name);
      if (matches.length > 1) {
        found.add({name, ingredients:[...new Set(matches.flatMap(item => item.ingredients))], ambiguous:true});
      } else found.add(matches[0]);
      remaining = remaining.replace(' ' + name + ' ', ' ');
    }
    return [...found];
  }
  return {products, suggest, identifyCard, source:schedule.source};
}

export function assess(allergy, medicine) {
  const {item, selected, reaction, timing} = allergy;
  const ingredients = medicine.ingredients;
  const confirmed = selected && !item.group ? [selected] : item.ingredients;
  const direct = ingredients.filter(key => confirmed.includes(key));
  const allergic = ['anaphylaxis','hives','severe','rash','confirmed'].includes(reaction);
  const penicillin = confirmed.some(key => penicillins.includes(key));
  const cephalosporin = ingredients.some(key => cephalosporins.includes(key));
  const beta = ingredients.some(key => penicillins.includes(key) || cephalosporins.includes(key));
  const result = (level, reason, url = medsafe) => ({level, reason, url, allergy:allergy.label});
  if (medicine.ambiguous && direct.length) {
    return result('Review', 'Ambiguous product name. Confirm whether it contains ' + direct.join(', ') + '.');
  }
  if (reaction === 'severe' && penicillin && beta) {
    return result('Avoid', 'Severe cutaneous reaction to a penicillin. Avoid beta-lactams and seek specialist advice.', bpac);
  }
  if (direct.length) {
    if (reaction === 'intolerance') return result('Review', 'Reported adverse effect. Clarify the reaction and tolerability.');
    if (item.group) {
      const definite = allergic && item.name !== 'Sulfonamide antibiotics' && item.name !== 'NSAIDs';
      return result(definite ? 'Avoid' : 'Review', 'Reported class: ' + item.name + '. Confirm the culprit and reaction.', penicillin ? bpac : medsafe);
    }
    if (item.ingredients.length > 1 && !selected) {
      const same = item.ingredients.every(key => ingredients.includes(key));
      return result(same && allergic ? 'Avoid' : 'Review', 'Combination reaction. Possible ingredient: ' + direct.join(', ') + '. Culprit uncertain.');
    }
    if (medicine.group) return result('Review', 'Class heading. Check the exact medicine for ' + direct.join(', ') + '.');
    return result(allergic ? 'Avoid' : 'Review', 'Contains ' + direct.join(', ') + '. ' + (allergic ? 'Reported allergy.' : 'Clarify the reaction.'));
  }
  if (reaction === 'intolerance') return null;
  if (penicillin && beta) {
    if (!cephalosporin && allergic && (reaction === 'anaphylaxis' || reaction === 'hives' || timing === 'immediate')) {
      return result('Avoid', 'Reported immediate penicillin allergy. Check the specific product contraindications.', bpac);
    }
    if (cephalosporin && timing === 'immediate' && allergic &&
        ingredients.some(key => ['cefalexin','cefaclor'].includes(key))) {
      return result('Avoid', 'Immediate penicillin reaction. Higher cross-reactivity with cefalexin and cefaclor.', bpac);
    }
    return result('Review', 'Related beta-lactam. Check reaction history, side chains and the product data sheet.', bpac);
  }
  if (confirmed.some(key => cephalosporins.includes(key)) && beta) {
    return result('Review', 'Related beta-lactam. Check the culprit, reaction and side chains.', bpac);
  }
  if (confirmed.some(key => nsaids.includes(key)) && ingredients.some(key => nsaids.includes(key))) {
    if (ingredients.includes('ibuprofen') && allergic && ['anaphylaxis','hives'].includes(reaction)) {
      return result('Avoid', 'Reported hypersensitivity to aspirin or another NSAID. See the ibuprofen contraindications.', ibuprofen);
    }
    return result('Review', 'Possible NSAID cross-reaction. Check the specific product and reaction history.', ibuprofen);
  }
  return null;
}
