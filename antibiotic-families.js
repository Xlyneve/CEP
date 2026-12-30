// WHO ATC groups. These labels describe medicines only and do not infer allergy.
const families = [
  ['Penicillin · beta-lactam', 'J01C', ['amoxicillin','amoxycillin','amoxil','alphamox','ibiamox','benzylpenicillin','penicillin g','penicillin v','phenoxymethylpenicillin','bicillin la','benzetacil','cilicaine vk','flucloxacillin','flucloxin','flucil','staphlex']],
  ['Penicillin + beta-lactamase inhibitor', 'J01CR', ['augmentin','amoxiclav','co amoxiclav','curam duo','amoxicillin with clavulanic acid','amoxicillin clavulanate','amoxycillin clavulanate','amoxicillin clavulanic acid','amoxycillin clavulanic acid']],
  ['First-generation cephalosporin · beta-lactam', 'J01DB', ['cefalexin','cephalexin','cefazolin']],
  ['Second-generation cephalosporin · beta-lactam', 'J01DC', ['cefaclor','cefuroxime']],
  ['Third-generation cephalosporin · beta-lactam', 'J01DD', ['ceftriaxone']],
  ['Macrolide', 'J01FA', ['azithromycin','zithromax','erythromycin','e mycin','erythrocin','eritrotex','clarithromycin','klacid','klaricid']],
  ['Tetracycline', 'J01AA', ['doxycycline','doxine','minocycline','minomycin','mino tabs','tetracycline']],
  ['Lincosamide', 'J01FF', ['clindamycin','dalacin c']],
  ['Fluoroquinolone', 'J01MA', ['ciprofloxacin','norfloxacin','moxifloxacin','moximed']],
  ['Aminoglycoside', 'J01GB', ['gentamicin','cidomycin','tobramycin','tobrex','framycetin','soframycin','neomycin']],
  ['Nitrofuran', 'J01XE', ['nitrofurantoin','macrobid']],
  ['Nitroimidazole', 'J01XD', ['metronidazole','flagyl','metronidamed']],
  ['Trimethoprim · antifolate', 'J01EA', ['trimethoprim','tmp']],
  ['Sulfonamide + trimethoprim', 'J01EE', ['co trimoxazole','cotrimoxazole','bactrim','trisul','deprim','trimethoprim with sulphamethoxazole','trimethoprim sulphamethoxazole','trimethoprim sulfamethoxazole','sulphamethoxazole trimethoprim','sulfamethoxazole trimethoprim']],
  ['Sulfonamide antibiotic', 'J01E', ['sulfamethoxazole','sulphamethoxazole','sulfadiazine','sulphadiazine']],
  ['Glycopeptide', 'J01XA', ['vancomycin']],
  ['Amphenicol', 'J01BA', ['chloramphenicol','chlorafast']],
  ['Fosfomycin · phosphonic acid derivative', 'J01XX01', ['fosfomycin','urofos']],
  ['Oxazolidinone', 'J01XX08', ['linezolid','zyvox']]
];

const names = families.flatMap(([label, code, aliases]) =>
  aliases.map(name => ({name, label, url:'https://atcddd.fhi.no/atc_ddd_index/?code=' + code}))
).sort((a,b) => b.name.length - a.name.length);

export function antibioticFamilies(text) {
  let remaining = ' ' + text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const matches = new Map();
  for (const family of names) {
    const term = ' ' + family.name + ' ';
    if (!remaining.includes(term)) continue;
    matches.set(family.label, family);
    remaining = remaining.replace(term,' ');
  }
  return [...matches.values()];
}

export function labelAntibiotics(card) {
  card.querySelector('.antibiotic-family')?.remove();
  const title = card.querySelector('.med-name');
  const families = antibioticFamilies(title.textContent);
  if (!families.length) return;
  const label = document.createElement('div');
  label.className = 'antibiotic-family';
  label.textContent = families.map(family => family.label).join(' / ');
  title.closest('.med-card-main').before(label);
}
