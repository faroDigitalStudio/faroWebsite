/**
 * Compass self-assessment and Signal cost recovery calculator.
 * All calculations stay in the browser. Results join the inquiry only on request.
 */
(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const tools = byId('tools');
  const investment = byId('signal-investment');
  const contribution = byId('signal-contribution');
  if (!tools || !investment || !contribution) return;

  const sale = byId('signal-sale');
  const cost = byId('signal-cost');
  const signalResults = byId('signal-results');
  const signalError = byId('signal-error');
  const helperResult = byId('signal-helper-result');
  const useAmount = byId('signal-use-amount');
  const compassResult = byId('compass-result');
  const attachButton = byId('attach-tools');
  const attachedInput = byId('tool-results');
  const attachedNotice = byId('tool-attached');
  const attachedSummary = byId('tool-attached-summary');
  const removeButton = byId('remove-tools');
  const inquiryForm = attachedInput.form;
  const maxCents = 100000000000; // $1 billion; safely within integer precision.
  const currency = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2
  });
  const wholeNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const answerLabels = { yes: 'Yes', work: 'Needs work', unknown: 'Not sure', na: 'Not applicable' };
  const areas = [
    {
      name: 'Website',
      work: 'Refresh outdated content and make the main action easy to find on a phone.',
      unknown: 'Open the site on a phone and follow the path from the homepage to an inquiry.'
    },
    {
      name: 'Brand',
      work: 'Bring your key pages, visuals, and customer touchpoints into a consistent identity.',
      unknown: 'Compare your website and social profiles for consistent visuals and messaging.'
    },
    {
      name: 'Inquiries',
      work: 'Give inquiries one clear path and collect the details needed to respond.',
      unknown: 'Try your contact process and check whether the inquiry arrives with useful details.'
    },
    {
      name: 'Visibility',
      work: 'Set up a simple way to see which channels bring useful inquiries.',
      unknown: 'Check whether your inquiry records or analytics show how customers found you.'
    },
    {
      name: 'Commerce',
      work: 'Connect the buying or booking steps that fit your business.',
      unknown: 'Follow a purchase or booking from start to finish and check for unnecessary steps.'
    }
  ];

  let attached = false;
  let renderTimer;
  let helperDifference = null;
  let lastSignalKey = '';
  let lastCompassKey = '';

  const money = (cents) => currency.format(cents / 100);
  const salesLabel = (count) => `${wholeNumber.format(count)} additional ${count === 1 ? 'sale' : 'sales'}`;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Read decimal text into integer cents rather than multiplying a floating point price.
  function readMoney(input, allowZero = false) {
    const raw = input.value.trim();
    if (input.validity.badInput) return { status: 'invalid', reason: 'number' };
    if (!raw) return { status: 'empty' };
    if (raw.startsWith('-')) return { status: 'invalid', reason: 'positive' };
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(raw)) {
      return { status: 'invalid', reason: 'decimal' };
    }
    const [whole, fraction = ''] = raw.split('.');
    const cents = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'));
    if (!Number.isSafeInteger(cents) || cents > maxCents) {
      return { status: 'invalid', reason: 'maximum' };
    }
    if (cents < 0 || (!allowZero && cents === 0)) {
      return { status: 'invalid', reason: 'positive' };
    }
    return { status: 'valid', cents };
  }

  function validationMessage(label, value, allowZero = false) {
    if (value.status !== 'invalid') return '';
    if (value.reason === 'maximum') return `${label} must be $1,000,000,000 or less.`;
    if (value.reason === 'positive') {
      return `${label} must be ${allowZero ? '$0 or more' : 'above $0'}.`;
    }
    return `Enter ${label.toLowerCase()} in dollars with no more than two decimal places.`;
  }

  function markInvalid(input, value) {
    if (value.status === 'invalid') input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function readSignal() {
    const project = readMoney(investment);
    const perSale = readMoney(contribution);
    return {
      project,
      perSale,
      valid: project.status === 'valid' && perSale.status === 'valid',
      count: project.status === 'valid' && perSale.status === 'valid'
        ? Math.ceil(project.cents / perSale.cents)
        : null
    };
  }

  function readCompass() {
    return areas.map((area, index) => {
      const selected = tools.querySelector(`input[name="compass-${index}"]:checked`);
      const answer = selected && Object.prototype.hasOwnProperty.call(answerLabels, selected.value) ? selected.value : null;
      return { ...area, answer };
    }).filter((area) => area.answer !== null);
  }

  function renderSignal(signal) {
    markInvalid(investment, signal.project);
    markInvalid(contribution, signal.perSale);
    const errors = [
      validationMessage('Project amount', signal.project),
      validationMessage('Amount left from one sale', signal.perSale)
    ].filter(Boolean);
    const errorText = errors.join(' ');
    if (signalError.textContent !== errorText) signalError.textContent = errorText;
    signalError.hidden = errors.length === 0;

    const key = JSON.stringify(signal);
    if (key === lastSignalKey) return;
    lastSignalKey = key;
    const fragment = document.createDocumentFragment();
    if (signal.valid) {
      fragment.append(
        element('p', 'result-eyebrow', `To cover ${money(signal.project.cents)}`),
        element('strong', 'signal-total', wholeNumber.format(signal.count)),
        element('p', 'signal-unit', `additional ${signal.count === 1 ? 'sale' : 'sales'}`),
        element('p', 'signal-explanation', `At ${money(signal.perSale.cents)} left per sale, ${salesLabel(signal.count)} ${signal.count === 1 ? 'covers' : 'cover'} the amount entered.`)
      );
    } else {
      const icon = element('i', 'bi bi-broadcast-pin signal-mark');
      icon.setAttribute('aria-hidden', 'true');
      fragment.append(icon, element('p', 'tool-empty', errors.length
        ? 'Check the amounts above to see your cost recovery target.'
        : 'Enter both amounts to see your cost recovery target.'));
    }
    signalResults.replaceChildren(fragment);
  }

  function renderHelper() {
    const saleValue = readMoney(sale);
    const costValue = readMoney(cost, true);
    markInvalid(sale, saleValue);
    markInvalid(cost, costValue);
    helperDifference = null;
    let message = 'Enter both amounts to find the difference.';
    const errors = [
      validationMessage('Typical sale', saleValue),
      validationMessage('Cost to deliver', costValue, true)
    ].filter(Boolean);

    if (errors.length) message = errors.join(' ');
    else if (saleValue.status === 'valid' && costValue.status === 'valid') {
      const difference = saleValue.cents - costValue.cents;
      if (difference > 0) {
        helperDifference = difference;
        message = `${money(difference)} left from this sale.`;
      } else message = 'This example leaves no amount to cover the project.';
    }
    if (helperResult.textContent !== message) helperResult.textContent = message;
    useAmount.disabled = helperDifference === null;
  }

  function renderCompass(answers) {
    const key = answers.map((area) => `${area.name}:${area.answer}`).join('|');
    if (key === lastCompassKey) return;
    lastCompassKey = key;
    const fragment = document.createDocumentFragment();
    if (!answers.length) {
      fragment.append(element('p', 'tool-empty', 'Choose the answers that fit your business.'));
    } else {
      fragment.append(element('p', 'compass-progress', `${answers.length} of ${areas.length} areas reviewed`));
      const nextSteps = answers.filter((area) => area.answer === 'work' || area.answer === 'unknown');
      if (nextSteps.length) {
        fragment.append(element('h4', 'compass-next-heading', 'Your next steps'));
        const list = element('ul', 'compass-steps');
        nextSteps.forEach((area) => {
          const item = element('li');
          const heading = element('div', 'step-heading');
          heading.append(
            element('strong', '', area.name),
            element('span', 'step-status', area.answer === 'work' ? 'Worth improving' : 'Worth checking')
          );
          item.append(heading, element('p', '', area[area.answer]));
          list.append(item);
        });
        fragment.append(list);
      } else if (answers.every((area) => area.answer === 'na')) {
        fragment.append(element('p', '', 'No applicable areas selected yet. Review any areas that fit your business.'));
      } else {
        fragment.append(element('p', '', answers.length === areas.length
          ? 'No changes flagged in the areas you reviewed.'
          : 'No changes flagged so far. Continue with any other areas you want to review.'));
      }
    }
    compassResult.replaceChildren(fragment);
  }

  function buildAttachment(signal, answers) {
    const sections = [];
    const summary = [];
    if (signal.valid) {
      sections.push([
        'Signal: cost recovery target',
        `Project amount: ${money(signal.project.cents)}`,
        `Amount left from one sale: ${money(signal.perSale.cents)}`,
        `Target: ${salesLabel(signal.count)}`,
        'A cost recovery target, not a prediction of new sales.'
      ].join('\n'));
      summary.push(`Signal: ${salesLabel(signal.count)}.`);
    }
    if (answers.length) {
      const lines = answers.map((area) => {
        const nextStep = area.answer === 'work' || area.answer === 'unknown'
          ? ` ${area.answer === 'unknown' ? 'Check' : 'Next step'}: ${area[area.answer]}`
          : '';
        return `${area.name}: ${answerLabels[area.answer]}.${nextStep}`;
      });
      sections.push(`Compass: ${answers.length} of ${areas.length} areas reviewed\n${lines.join('\n')}`);
      summary.push(`Compass: ${answers.length} of ${areas.length} areas reviewed.`);
    }
    return { text: sections.join('\n\n'), summary: summary.join(' ') };
  }

  function syncAttachment(result) {
    const available = Boolean(result.text);
    attachButton.disabled = !available;
    if (!available) attached = false;
    attachedInput.disabled = !attached;
    attachedInput.value = attached ? result.text : '';
    attachedNotice.hidden = !attached;
    attachedSummary.textContent = attached ? result.summary : '';
    attachButton.querySelector('span').textContent = attached
      ? 'Results added to inquiry'
      : 'Include results in my inquiry';
    attachButton.querySelector('i').className = attached
      ? 'bi bi-clipboard-check'
      : 'bi bi-clipboard-plus';
  }

  function update() {
    window.clearTimeout(renderTimer);
    const signal = readSignal();
    const answers = readCompass();
    renderSignal(signal);
    renderHelper();
    renderCompass(answers);
    syncAttachment(buildAttachment(signal, answers));
  }

  tools.addEventListener('input', (event) => {
    if (event.target.matches('input[type="number"]')) {
      window.clearTimeout(renderTimer);
      renderTimer = window.setTimeout(update, 180);
    }
  });
  tools.addEventListener('change', (event) => {
    if (event.target.matches('input')) update();
  });

  useAmount.addEventListener('click', () => {
    renderHelper();
    if (helperDifference === null) return;
    const whole = Math.floor(helperDifference / 100);
    const cents = String(helperDifference % 100).padStart(2, '0');
    contribution.value = `${whole}.${cents}`;
    update();
    contribution.focus({ preventScroll: true });
  });

  attachButton.addEventListener('click', () => {
    update();
    if (attachButton.disabled) return;
    attached = true;
    update();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    byId('inquiry-name').focus({ preventScroll: true });
    byId('contact').scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  });

  removeButton.addEventListener('click', () => {
    attached = false;
    update();
    byId('inquiry-message').focus({ preventScroll: true });
  });

  // Serialize the latest valid answers even if submission follows the last keystroke.
  inquiryForm.addEventListener('submit', update, true);
  inquiryForm.addEventListener('reset', () => {
    attached = false;
    window.setTimeout(update, 0);
  });
  update();
})();
