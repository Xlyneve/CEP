(() => {
  const methods = [
    'Copper IUD', 'Levonorgestrel IUD', 'Implant', 'DMPA injection',
    'Progestogen-only pill (POP)', 'Combined pill, patch or ring (CHC)'
  ];
  const meanings = [
    '', 'This condition places no restriction on using the method.', 'The benefits of using this method generally outweigh the risks.',
    'Risks usually outweigh the benefits. Seek expert clinical judgement or specialist advice. Usually avoid this method unless suitable alternatives are unavailable or unacceptable.',
    'Unacceptable health risk. Do not use this method.'
  ];

  // UKMEC 2025, pages 4–13. Each row follows the six method columns above.
  // A second string gives continuation ratings when they differ from initiation.
  const groups = [
    [4, 'Pregnancy and childbirth', [
      ['Pregnant or pregnancy possible'],
      ['Under 3 weeks postpartum, with other VTE risks', '111314'],
      ['Under 3 weeks postpartum, without other VTE risks', '111213'],
      ['3 to under 6 weeks postpartum, with other VTE risks', '111313'],
      ['3 to under 6 weeks postpartum, without other VTE risks', '111112'],
      ['Over 48 hours to under 4 weeks after birth (IUD timing)', '331111'],
      ['Postpartum sepsis', '441111'],
      ['Breastfeeding, under 6 weeks postpartum', '111214'],
      ['Primarily breastfeeding, 6 weeks to under 6 months postpartum', '111112'],
      ['Second trimester abortion', '221111'],
      ['Post-abortion sepsis', '441111'],
      ['First trimester abortion, without sepsis', '111111'],
      ['Past ectopic pregnancy or pelvic surgery', '111111']
    ]],
    [5, 'Smoking and weight', [
      ['Currently smoking, under 15 cigarettes per day', age => age < 35 ? '111112' : '111113'],
      ['Currently smoking, 15 or more cigarettes per day', age => age < 35 ? '111112' : '111114'],
      ['Age 35 or older, quit smoking under a year ago', '111113'],
      ['Age 35 or older, quit smoking at least a year ago', '111112'],
      ['Vaping or e-cigarettes'],
      ['BMI 30 to under 35', '111112'],
      ['BMI 35 or higher', '111213'],
      ['Complicated organ transplant', '332223', '222223'],
      ['Uncomplicated organ transplant', '222222'],
      ['Previous bariatric surgery, BMI under 30', '111111'],
      ['BMI under 30', '111111']
    ]],
    [6, 'Blood pressure and cardiovascular risk', [
      ['Controlled hypertension', '111213'],
      ['Stage 1 hypertension (clinic 140–159/90–99 or home 135–149/85–94)', '111213'],
      ['Stage 2 or 3 hypertension (clinic ≥160/100 or home ≥150/95)', '111214'],
      ['Hypertension with vascular disease', '122324'],
      ['Previous high blood pressure during pregnancy', '111112'],
      ['Dyslipidaemia', '122222'],
      ['Multiple cardiovascular risks (e.g. smoking, diabetes, hypertension, obesity or dyslipidaemia)', '122323'],
      ['Ischaemic heart disease', '122324', '133334'],
      ['Stroke or TIA', '122324', '123334']
    ]],
    [7, 'Blood clots and heart conditions', [
      ['Previous VTE or current VTE on anticoagulants', '122324'],
      ['Known thrombogenic mutation', '122324'],
      ['First-degree relative with VTE', '111213'],
      ['Immobility', '111213'],
      ['Major surgery', '112324', '112224'],
      ['Multiple VTE risks (e.g. previous VTE, high BMI, cancer, recent surgery or immobility)', '111314'],
      ['Superficial venous thrombosis', '111212'],
      ['Uncomplicated valvular or congenital heart disease', '111112'],
      ['Complicated valvular or congenital heart disease', '221114'],
      ['Cardiomyopathy with impaired cardiac function', '222224'],
      ['Cardiomyopathy with normal cardiac function', '111112'],
      ['Atrial fibrillation', '122224'],
      ['Long QT syndrome', '331212', '111212'],
      ['Varicose veins', '111111'],
      ['Current VTE without anticoagulation or uncertain treatment']
    ]],
    [8, 'Headaches and neurological conditions', [
      ['Non-migraine headaches', '111111', '111112'],
      ['Migraine without aura', '122212', '122223'],
      ['Migraine with aura', '122224'],
      ['Migraine with aura only in the past, at least 5 years ago', '122223'],
      ['Idiopathic intracranial hypertension', '111112'],
      ['Epilepsy', '111111'],
      ['Multiple sclerosis with prolonged immobility', '111213'],
      ['Multiple sclerosis without prolonged immobility', '111211'],
      ['Anxiety or mood disorder']
    ]],
    [9, 'Bleeding, gynaecology and breast conditions', [
      ['Irregular bleeding without heavy bleeding', '112221'],
      ['Heavy or prolonged bleeding', '212221', '222221'],
      ['Unexplained bleeding suspicious for serious disease', '443322', '223322'],
      ['Endometriosis or severe dysmenorrhoea', '211111'],
      ['Cervical intraepithelial neoplasia', '121212'],
      ['Cervical cancer awaiting treatment', '442212', '222212'],
      ['Undiagnosed breast mass or symptoms', '122223', '122222'],
      ['High-risk breast cancer gene carrier', '122223'],
      ['Currently receiving breast cancer treatment', '144444'],
      ['Completed breast cancer treatment', '133333'],
      ['Gestational trophoblastic disease, decreasing hCG', '331111'],
      ['Gestational trophoblastic disease, persistently elevated hCG or malignancy', '441111'],
      ['Cervical cancer after radical trachelectomy', '332212'],
      ['Benign breast condition, family history of breast cancer, cervical ectropion or benign ovarian cyst', '111111'],
      ['Gestational trophoblastic disease with undetectable hCG', '111111']
    ]],
    [10, 'Uterine conditions and infections', [
      ['Epithelial ovarian cancer', '111212'],
      ['Endometrial cancer', '441212', '221212'],
      ['Fibroids or other abnormality distorting the uterine cavity', '331111'],
      ['Current pelvic inflammatory disease', '441111', '221111'],
      ['Chlamydia, gonorrhoea or Mycoplasma genitalium with signs or symptoms', '441111', '221111'],
      ['Chlamydia, gonorrhoea or Mycoplasma genitalium without signs or symptoms', '331111', '221111'],
      ['Other current STI (excluding HIV and hepatitis) or vaginitis', '221111'],
      ['HIV, clinically well on treatment', '221111'],
      ['HIV, clinically unwell and untreated', '331111', '221111'],
      ['Pelvic tuberculosis', '441111', '331111'],
      ['Fibroids without cavity distortion or past PID with no current STI risk', '111111'],
      ['Other uterine anatomical abnormality without cavity distortion', '221111'],
      ['High HIV risk or non-pelvic tuberculosis', '111111'],
      ['HIV with other or uncertain treatment status']
    ]],
    [11, 'Diabetes, kidneys and liver', [
      ['Diabetes without vascular complications', '122222'],
      ['Diabetes with kidney, eye, nerve or vascular complications', '122223'],
      ['Nephrotic syndrome or dialysis', '222324'],
      ['Gallbladder disease, asymptomatic or treated with cholecystectomy', '122222'],
      ['Symptomatic gallbladder disease, current or medically treated', '122223'],
      ['Previous cholestasis in pregnancy', '111112'],
      ['Previous cholestasis on combined oral contraception', '122223'],
      ['Acute hepatitis or flare', '111113', '111112'],
      ['Decompensated cirrhosis, hepatocellular adenoma or carcinoma', '133334'],
      ['Focal nodular hyperplasia', '122222'],
      ['Past gestational diabetes only', '111111'],
      ['Thyroid disorder (simple goitre, hyperthyroidism or hypothyroidism)', '111111'],
      ['Chronic hepatitis, carrier status or uncomplicated compensated cirrhosis', '111111'],
      ['Other kidney disease or acute kidney injury']
    ]],
    [13, 'Blood, bowel and autoimmune conditions', [
      ['Inflammatory bowel disease', '111222'],
      ['Thalassaemia or iron deficiency anaemia', '211111'],
      ['Sickle cell disease', '211212'],
      ['Sickle cell trait'],
      ['Rheumatoid arthritis or lupus without antiphospholipid antibodies', '122222'],
      ['Lupus with antiphospholipid antibodies', '122324'],
      ['Lupus with unknown antiphospholipid antibody status']
    ]]
  ];

  const dialog = document.getElementById('ukmec');
  const form = document.getElementById('ukmecForm');
  const view = document.getElementById('ukmecView');
  const next = document.getElementById('ukmecNext');
  const back = document.getElementById('ukmecBack');
  const questions = [
    ['Which method are you assessing?', methods],
    ['Starting or continuing this method?', ['Starting', 'Continuing']],
    ['How old is the patient today?'],
    ...groups.map(([, title, rows]) => [title, [...rows.map(row => row[0]), 'None of these'], true]),
    ['Any other conditions or uncertainty?', ['No', 'Yes or unsure']],
    ['Taking any medication or supplements?', ['No', 'Yes or unsure']],
    ['Has the patient had their first period?', ['Yes', 'No or unsure']],
    ['Which progestogen-only pill?', ['Drospirenone', 'Another POP', 'Unsure']]
  ];
  const periodStep = questions.length - 2;
  const pillStep = questions.length - 1;
  let step = 0;
  let order = [];

  function setOrder() {
    order = [0, 1, 2, periodStep];
    if (answers[0] === 4) order.push(pillStep);
    for (let index = 3; index < periodStep; index++) order.push(index);
  }
  let answers = [];

  function add(tag, text, parent = view) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
  }

  function showGuide() {
    const guide = add('details', '');
    add('summary', 'What do the categories mean?', guide);
    for (let category = 1; category <= 4; category++) {
      const row = add('p', '', guide);
      add('strong', 'Category ' + category + '  ', row);
      row.append(meanings[category]);
    }
    const source = add('a', 'UKMEC 2025 definitions · page 14', guide);
    source.href = 'UKMEC_2025_Summary_Tables.pdf#page=14';
    source.target = '_blank';
    source.rel = 'noopener';
  }

  function showResult() {
    const [method, continuing, age] = answers;
    const factors = [];
    const review = [];
    const record = (label, page, codes) => {
      if (!codes) review.push(label);
      else factors.push({ label, page, score: Number(codes[method]) });
    };
    if (answers[periodStep] || (age > 50 && method === 5)) {
      review.push(answers[periodStep] ? 'First period has not occurred or is uncertain' : 'CHC above age 50 needs separate guidance');
    } else if (age < 40) record('Age', 4, age < 18 ? '221211' : age < 20 ? '221111' : '111111');
    else record('Age', 4, age > 45 ? '111212' : '111112');

    groups.forEach(([page, , rows], index) => {
      for (const choice of answers[index + 3]) {
        const row = rows[choice];
        if (!row) continue;
        const [label, start, followUp] = row;
        const codes = continuing && followUp ? followUp : start;
        if (page === 11 && choice === 2 && method === 4 && answers[pillStep] !== 1) {
          review.push('Kidney disease: the POP category excludes drospirenone. Check renal function, potassium risk and the product guidance.');
          continue;
        }
        const sourcePage = page === 4 && choice >= 9 ? 5
          : page === 7 && [11, 12].includes(choice) ? 8
          : page === 9 && choice >= 8 && choice <= 9 ? 10
          : page === 10 && (choice >= 7 && choice <= 9 || choice >= 12) ? 11
          : page === 11 && choice === 10 ? 11
          : page === 11 && [8, 9, 12].includes(choice) ? 13
          : page === 11 ? 12 : page;
        record(label, sourcePage, typeof codes === 'function' ? codes(age) : codes);
      }
    });
    const [pregnancy, smoking, pressure, clots, , breast, uterine, diabetes, blood] = answers.slice(3);
    const hasAny = (choices, indices) => indices.some(index => choices.includes(index));
    const cvdRisks = [
      hasAny(smoking, [0, 1]), hasAny(smoking, [5, 6]), hasAny(pressure, [0, 1, 2, 3]),
      pressure.includes(5), hasAny(diabetes, [0, 1])
    ];
    if (cvdRisks.filter(Boolean).length > 1 && !pressure.includes(6)) {
      record('Multiple cardiovascular risks', 6, '122323');
    }
    const vteRisks = [
      clots.includes(0), clots.includes(1) || blood.includes(5), clots.includes(2), clots.includes(3),
      clots.includes(4), hasAny(smoking, [5, 6]), hasAny(pregnancy, [1, 2, 3, 4, 5, 6]),
      hasAny(breast, [5, 8]) || hasAny(uterine, [0, 1]), blood.includes(0)
    ];
    if ((vteRisks.filter(Boolean).length > 1 || hasAny(pregnancy, [1, 3])) && !clots.includes(5)) {
      record('Multiple VTE risks', 7, '111314');
    }
    if (pregnancy.includes(0)) {
      add('h2', 'Pregnancy needs assessment');
      add('p', 'UKMEC categories do not apply to pregnancy. Establish pregnancy status before assessing contraception.');
      return;
    }
    if (pregnancy.filter(index => index >= 1 && index <= 4).length > 1) {
      review.push('Conflicting postpartum intervals or risk answers');
    }
    if (pregnancy.includes(5) && !hasAny(pregnancy, [1, 2, 3, 4])) {
      review.push('Confirm the postpartum interval and other VTE risks');
    }
    if (hasAny(pregnancy, [2, 4]) && vteRisks.filter(Boolean).length > 1) {
      review.push('Recheck postpartum VTE risks');
    }
    if (factors.some(factor => factor.label.startsWith('Multiple ')) ||
        factors.filter(factor => factor.score === 3).length > 1 ||
        factors.filter(factor => factor.score === 2).length > 1) {
      review.push('Review combined risks and whether they relate to the same outcome');
    }
    if (smoking.filter(index => index < 4).length > 1 || (smoking.includes(9) && hasAny(smoking, [5, 6]))) {
      review.push('Check conflicting smoking or BMI answers');
    }
    if (answers[periodStep - 2]) review.push('Other conditions or uncertain history');
    if (answers[periodStep - 1]) review.push('Check medication interactions separately');
    if (smoking.includes(4) && method === 5) review.push('Vaping: consider alternatives to CHC');
    if (blood.includes(3) && method === 5) review.push('Sickle cell trait: consider alternatives to CHC');
    const highest = factors.length ? Math.max(...factors.map(factor => factor.score)) : 0;
    add('small', methods[method] + ' · ' + (continuing ? 'Continuing' : 'Starting'));
    const title = add('h2', review.length ? 'Clinical review needed' : 'UKMEC category ' + highest);
    title.dataset.category = review.length && highest !== 4 ? 'review' : highest;
    if (review.length) {
      add('p', review.join(' · '));
      if (factors.length) add('strong', 'Highest rated answer: UKMEC ' + highest);
    }
    if (!review.length || highest >= 3) add('p', meanings[highest]);
    for (const factor of factors.sort((a, b) => b.score - a.score)) {
      const link = add('a', factor.label + ' · Category ' + factor.score, add('p', ''));
      link.href = 'UKMEC_2025_Summary_Tables.pdf#page=' + factor.page;
      link.target = '_blank';
      link.rel = 'noopener';
    }
    add('small', 'Based on the answers entered. Consider combined risks and check the full guidance before prescribing.');
  }

  function showBmiCalculator() {
    const panel = add('details', '');
    panel.id = 'ukmecBmi';
    add('summary', 'Calculate BMI from height and weight', panel);
    const fields = add('div', '', panel);
    const measurement = (label, unit) => {
      const field = add('label', label + ' (' + unit + ')', fields);
      const input = add('input', '', field);
      input.type = 'number';
      input.step = 'any';
      input.inputMode = 'decimal';
      input.min = 0;
      return input;
    };
    const height = measurement('Height', 'cm');
    const weight = measurement('Weight', 'kg');
    const result = add('p', '', panel);
    result.setAttribute('aria-live', 'polite');
    const apply = add('button', 'Use this BMI', panel);
    apply.type = 'button';
    apply.disabled = true;
    let range;
    const calculate = () => {
      const cm = height.valueAsNumber;
      const kg = weight.valueAsNumber;
      const bmi = kg / (cm / 100) ** 2;
      apply.disabled = !(cm > 0 && kg > 0 && Number.isFinite(bmi));
      if (apply.disabled) {
        result.textContent = 'Enter a positive height and weight.';
        return;
      }
      range = bmi < 30 ? 10 : bmi < 35 ? 5 : 6;
      const label = groups[1][2][range][0];
      const rounded = bmi.toFixed(2);
      const display = Number(rounded) >= 30 && bmi < 30 ? '<30'
        : Number(rounded) >= 35 && bmi < 35 ? '<35' : rounded;
      result.textContent = 'BMI ' + display + ' kg/m² · ' + label;
    };
    height.oninput = weight.oninput = calculate;
    apply.onclick = () => {
      const choice = view.querySelector('input[value="' + range + '"]');
      choice.checked = true;
      choice.onchange();
      choice.focus();
    };
  }

  function render() {
    view.replaceChildren();
    view.scrollTop = 0;
    back.hidden = step === 0;
    setOrder();
    next.textContent = step === order.length ? 'Start again' : step === order.length - 1 ? 'Show result' : 'Next';
    if (step === order.length) {
      showResult();
      showGuide();
      return;
    }
    showGuide();
    const [title, options, multiple] = questions[order[step]];
    add('small', 'Question ' + (step + 1) + ' of ' + order.length);
    const progress = add('progress', '');
    progress.max = order.length;
    progress.value = step + 1;
    const heading = add('h2', title);
    heading.id = 'ukmecQuestion';
    if (!options) {
      const hint = add('p', 'Enter their age at their last birthday. For example, if they are 27 and had their first period at 12, enter 27.');
      hint.id = 'ukmecAgeHint';
      const input = add('input', '');
      input.setAttribute('aria-describedby', hint.id);
      input.type = 'number';
      input.min = 1;
      input.max = 120;
      input.required = true;
      input.value = answers[order[step]] ?? '';
      input.setAttribute('aria-labelledby', heading.id);
      input.focus();
      return;
    }
    if (multiple) add('small', 'Select all that apply.');
    if (order[step] === 3) add('p', 'For recent births, select the postpartum interval, any applicable IUD timing and breastfeeding options.');
    if (order[step] === 6) add('p', 'Consider all VTE risks, including recent trauma, cancer, pregnancy, high BMI and inflammatory conditions.');
    if (order[step] === 5) add('p', 'Use consistently elevated measurements. Choose the higher stage if either systolic or diastolic pressure qualifies.');
    options.forEach((label, index) => {
      if (order[step] === 4 && index === 5) showBmiCalculator();
      if (order[step] === 4 && answers[2] < 35 && [2, 3].includes(index)) return;
      const choice = add('label', '');
      const input = add('input', '', choice);
      input.type = multiple ? 'checkbox' : 'radio';
      input.name = 'answer';
      input.value = index;
      input.checked = multiple ? answers[order[step]]?.includes(index) : answers[order[step]] === index;
      choice.append(label);
      if (multiple) input.onchange = () => {
        if (!input.checked) return;
        for (const other of view.querySelectorAll('input')) {
          if (order[step] === 4 && [5, 6, 10].includes(index) && [5, 6, 10].includes(Number(other.value))) {
            other.checked = false;
          }
          if (index === options.length - 1 || Number(other.value) === options.length - 1) other.checked = false;
        }
        input.checked = true;
      };
    });
    add('p', '').setAttribute('role', 'alert');
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (step === order.length) {
      step = 0;
      answers = [];
    } else {
      const selected = Array.from(view.querySelectorAll('input:checked, #ukmecView > input[type=number]'), input => Number(input.value));
      if (!selected.length) {
        view.querySelector('[role=alert]').textContent = 'Select an answer to continue.';
        return;
      }
      answers[order[step]] = questions[order[step]][2] ? selected : selected[0];
      step++;
    }
    render();
  });
  back.onclick = () => {
    step--;
    render();
  };
  document.getElementById('ukmecBtn').onclick = () => {
    step = 0;
    answers = [];
    document.querySelector('.ohcon-action-toggle[aria-expanded="true"]')?.click();
    dialog.showModal();
    render();
  };
  document.getElementById('ukmecClose').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    answers = [];
    view.replaceChildren();
  });
})();
