/**
 * Compass self-assessment and Workflow planner.
 * Results stay in the browser and join the inquiry only when requested.
 */
(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const tools = byId('tools');
  const workflowTasks = byId('workflow-tasks');
  if (!tools || !workflowTasks) return;

  const workflowResult = byId('workflow-result');
  const workflowSizing = byId('workflow-sizing');
  const workflowCount = byId('workflow-count');
  const workflowPeriod = byId('workflow-period');
  const workflowMinutes = byId('workflow-minutes');
  const workflowError = byId('workflow-error');
  const workflowTime = byId('workflow-time');
  const compassResult = byId('compass-result');
  const attachButton = byId('attach-tools');
  const attachedInput = byId('tool-results');
  const attachedNotice = byId('tool-attached');
  const attachedSummary = byId('tool-attached-summary');
  const removeButton = byId('remove-tools');
  const inquiryForm = attachedInput.form;
  const wholeNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const decimalNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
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
  const workflows = {
    questions: {
      name: 'Answering repeat questions',
      title: 'Make the useful answers easy to find.',
      copy: 'Put service details, common questions, and the next step together so inquiries can start with the specifics.',
      features: ['Service details', 'Useful FAQs', 'Clear next step']
    },
    details: {
      name: 'Collecting project details',
      title: 'Get a useful brief before you reply.',
      copy: 'Ask for the service, project details, and timing in one inquiry, then route the response to the right place.',
      features: ['Guided inquiry', 'Project details', 'Organized intake']
    },
    booking: {
      name: 'Arranging appointments',
      title: 'Give booking a clear path.',
      copy: 'Connect the service, available times, and confirmation in a consistent booking flow.',
      features: ['Service selection', 'Calendar connection', 'Confirmations']
    },
    orders: {
      name: 'Taking orders',
      title: 'Make the path to purchase clear.',
      copy: 'Bring product information, order options, and checkout into a connected customer experience.',
      features: ['Product details', 'Order options', 'Checkout']
    }
  };

  let attached = false;
  let renderTimer;
  let lastWorkflowKey = null;
  let lastTimeKey = null;
  let lastCompassKey = null;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function readCount() {
    const raw = workflowCount.value.trim();
    if (workflowCount.validity.badInput) return { status: 'invalid', reason: 'whole' };
    if (!raw) return { status: 'empty' };
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 0) return { status: 'invalid', reason: 'whole' };
    if (value > 1000000) return { status: 'invalid', reason: 'maximum' };
    return { status: 'valid', value };
  }

  // Integer tenths keep the optional workload calculation exact for one decimal place.
  function readMinutes() {
    const raw = workflowMinutes.value.trim();
    if (workflowMinutes.validity.badInput) return { status: 'invalid', reason: 'decimal' };
    if (!raw) return { status: 'empty' };
    if (raw.startsWith('-')) return { status: 'invalid', reason: 'positive' };
    if (!/^(?:\d+(?:\.\d?)?|\.\d)$/.test(raw)) return { status: 'invalid', reason: 'decimal' };
    const [whole, fraction = ''] = raw.split('.');
    const tenths = Number(whole || '0') * 10 + Number(fraction || '0');
    if (!Number.isSafeInteger(tenths) || tenths > 14400) return { status: 'invalid', reason: 'maximum' };
    return { status: 'valid', tenths };
  }

  function readWorkflow() {
    const selected = workflowTasks.querySelector('input[name="workflow-task"]:checked');
    const key = selected && Object.prototype.hasOwnProperty.call(workflows, selected.value)
      ? selected.value
      : null;
    const count = readCount();
    const minutes = readMinutes();
    const period = workflowPeriod.value === 'month' ? 'month' : 'week';
    const hasSizing = key !== null && count.status === 'valid' && minutes.status === 'valid';
    return {
      key,
      task: key === null ? null : workflows[key],
      count,
      minutes,
      period,
      hasSizing,
      totalTenths: hasSizing ? count.value * minutes.tenths : null
    };
  }

  function readCompass() {
    return areas.map((area, index) => {
      const selected = tools.querySelector(`input[name="compass-${index}"]:checked`);
      const answer = selected && Object.prototype.hasOwnProperty.call(answerLabels, selected.value)
        ? selected.value
        : null;
      return { ...area, answer };
    }).filter((area) => area.answer !== null);
  }

  function duration(tenths) {
    if (tenths === 0) return '0 min';
    if (tenths < 10) return '<1 min';
    const roundedMinutes = Math.round(tenths / 10);
    const hours = Math.floor(roundedMinutes / 60);
    const minutes = roundedMinutes % 60;
    if (!hours) return `${wholeNumber.format(minutes)} min`;
    return `${wholeNumber.format(hours)} hr${minutes ? ` ${minutes} min` : ''}`;
  }

  function markInvalid(input, invalid) {
    if (invalid) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function workloadErrors(workflow) {
    const errors = [];
    if (workflow.count.status === 'invalid') {
      errors.push(workflow.count.reason === 'maximum'
        ? 'Use 1,000,000 times or fewer.'
        : 'Enter a whole number of times, starting at 0.');
    }
    if (workflow.minutes.status === 'invalid') {
      const messages = {
        positive: 'Minutes each time must be 0 or more.',
        maximum: 'Minutes each time must be 1,440 or less.',
        decimal: 'Enter minutes with no more than one decimal place.'
      };
      errors.push(messages[workflow.minutes.reason]);
    }
    return errors;
  }

  function renderWorkflow(workflow) {
    workflowSizing.hidden = !workflow.task;
    if (!workflow.task) workflowSizing.open = false;
    if (workflow.key !== lastWorkflowKey) {
      lastWorkflowKey = workflow.key;
      const fragment = document.createDocumentFragment();
      if (workflow.task) {
        fragment.append(
          element('p', 'result-eyebrow', 'Suggested approach'),
          element('h4', 'workflow-result-title', workflow.task.title),
          element('p', 'workflow-result-copy', workflow.task.copy)
        );
        const features = element('ul', 'workflow-pills');
        workflow.task.features.forEach((feature) => features.append(element('li', '', feature)));
        fragment.append(features);
      } else {
        fragment.append(element('p', 'tool-empty', 'Choose a routine task to see a practical website approach.'));
      }
      workflowResult.replaceChildren(fragment);
    }

    const errors = workflow.task ? workloadErrors(workflow) : [];
    const errorText = errors.join(' ');
    if (workflowError.textContent !== errorText) workflowError.textContent = errorText;
    workflowError.hidden = errors.length === 0;
    markInvalid(workflowCount, Boolean(workflow.task) && workflow.count.status === 'invalid');
    markInvalid(workflowMinutes, Boolean(workflow.task) && workflow.minutes.status === 'invalid');

    const timeKey = JSON.stringify([workflow.key, workflow.count, workflow.minutes, workflow.period]);
    if (timeKey === lastTimeKey) return;
    lastTimeKey = timeKey;
    const fragment = document.createDocumentFragment();
    if (workflow.hasSizing) {
      const times = workflow.count.value === 1 ? 'time' : 'times';
      fragment.append(
        element('strong', 'workload-number', `${duration(workflow.totalTenths)} per ${workflow.period}`),
        element('span', 'workload-caption', `Current routine: ${wholeNumber.format(workflow.count.value)} ${times} per ${workflow.period} × ${decimalNumber.format(workflow.minutes.tenths / 10)} min each.`)
      );
    } else {
      fragment.append(element('span', 'workload-caption', errors.length
        ? 'Check the numbers to estimate the current workload.'
        : 'Enter both numbers to estimate the current workload.'));
    }
    workflowTime.replaceChildren(fragment);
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

  function buildAttachment(workflow, answers) {
    const sections = [];
    const summary = [];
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
    if (workflow.task) {
      const lines = [
        `Workflow focus: ${workflow.task.name}`,
        `Suggested approach: ${workflow.task.title}`,
        workflow.task.copy,
        `Possible features: ${workflow.task.features.join(', ')}`
      ];
      let summaryLine = `Workflow: ${workflow.task.name}`;
      if (workflow.hasSizing) {
        const times = workflow.count.value === 1 ? 'time' : 'times';
        lines.push(
          '',
          'Current routine (estimate):',
          `${wholeNumber.format(workflow.count.value)} ${times} per ${workflow.period}`,
          `${decimalNumber.format(workflow.minutes.tenths / 10)} minutes each time`,
          `${decimalNumber.format(workflow.totalTenths / 10)} minutes per ${workflow.period} in total`,
          'This describes the current workload, not projected time savings.'
        );
        summaryLine += ` (${duration(workflow.totalTenths)} per ${workflow.period})`;
      }
      sections.push(lines.join('\n'));
      summary.push(`${summaryLine}.`);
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
    const workflow = readWorkflow();
    const answers = readCompass();
    renderWorkflow(workflow);
    renderCompass(answers);
    syncAttachment(buildAttachment(workflow, answers));
  }

  tools.addEventListener('input', (event) => {
    if (event.target.matches('input[type="number"]')) {
      // Keep the inquiry payload current without repeatedly announcing visible results.
      syncAttachment(buildAttachment(readWorkflow(), readCompass()));
      window.clearTimeout(renderTimer);
      renderTimer = window.setTimeout(update, 180);
    }
  });
  tools.addEventListener('change', (event) => {
    if (event.target.matches('input[name="workflow-task"]') &&
        lastWorkflowKey !== null && event.target.value !== lastWorkflowKey) {
      // A different routine needs its own estimate, not the previous task's numbers.
      workflowCount.value = '';
      workflowMinutes.value = '';
    }
    if (event.target.matches('input, select')) update();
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

  // Keep attached results current even when submission follows the last keystroke.
  inquiryForm.addEventListener('submit', update, true);
  inquiryForm.addEventListener('formdata', (event) => {
    update();
    if (attached) event.formData.set(attachedInput.name, attachedInput.value);
    else event.formData.delete(attachedInput.name);
  });
  inquiryForm.addEventListener('reset', () => {
    attached = false;
    window.setTimeout(update, 0);
  });
  update();
})();
