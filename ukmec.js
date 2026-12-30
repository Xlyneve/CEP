(() => {
  const topics = [
    [2, 'Category definitions', 'guide safety'],
    [3, 'Multiple risks and drug interactions', 'medications'],
    [4, 'Age, pregnancy, parity, postpartum, breastfeeding', 'postnatal lactation'],
    [5, 'Smoking, obesity, abortion, pelvic surgery, transplant', 'BMI weight bariatric vaping ectopic'],
    [6, 'Hypertension, cardiovascular disease, stroke', 'BP blood pressure CVD TIA heart ischaemic ischemic'],
    [7, 'VTE, thrombophilia, heart disease', 'DVT PE clot pulmonary embolism thrombosis venous thromboembolism cardiomyopathy valve'],
    [8, 'Migraine, headaches, epilepsy, mood, arrhythmias', 'aura anxiety depression MS multiple sclerosis IIH'],
    [9, 'Bleeding, endometriosis, breast and cervical conditions', 'cancer CIN dysmenorrhoea ovarian tumours'],
    [10, 'Fibroids, pelvic infection, STI, ovarian and endometrial cancer', 'PID STD uterus uterine'],
    [11, 'HIV, tuberculosis, diabetes', 'TB DM'],
    [12, 'Thyroid, kidney, gallbladder, hepatitis', 'CKD renal cholestasis'],
    [13, 'Liver, bowel, blood and autoimmune conditions', 'IBD Crohn colitis cirrhosis sickle cell anaemia anemia lupus SLE rheumatoid arthritis thalassaemia']
  ];
  const dialog = document.getElementById('ukmec');
  const search = document.getElementById('ukmecSearch');
  const pages = document.getElementById('ukmecPage');
  const view = document.getElementById('ukmecView');
  const link = document.getElementById('ukmecLink');

  function showPage() {
    const page = pages.value;
    view.replaceChildren();
    link.href = 'UKMEC_2025_Summary_Tables.pdf#page=' + (page || 1);
    if (!page) return;
    const frame = document.createElement('iframe');
    frame.title = 'UKMEC 2025, page ' + page;
    frame.src = link.href + '&view=FitH';
    view.append(frame);
  }

  function filter() {
    const query = search.value.trim().toLowerCase();
    const matches = topics.filter(([, label, aliases]) =>
      (label + ' ' + aliases).toLowerCase().includes(query)
    );
    pages.replaceChildren(...matches.map(([page, label]) => new Option(page + ' · ' + label, page)));
    pages.disabled = !matches.length;
    if (!matches.length) pages.add(new Option('No match. Try another term', ''));
    if (!query) pages.value = '4';
    showPage();
  }

  document.getElementById('ukmecBtn').addEventListener('click', () => {
    dialog.showModal();
    filter();
  });
  document.getElementById('ukmecClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => view.replaceChildren());
  pages.addEventListener('change', showPage);
  search.addEventListener('input', filter);
})();
