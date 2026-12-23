// Small browser helpers for the DHCW Blazor components. Loaded on demand as a module.

// Finds the text to scroll into view for a field: its question (legend) or its label.
// Same rule as legendOrLabelFor in the design system's own script
// (packages/web/src/js/nhsw-behaviours.js), which follows the NHS.UK and GOV.UK frontends.
// Use the legend for checkboxes and radios, and for other fields only when the legend is close
// enough that both fit on screen. Otherwise, for example for a text input low down in a long
// address fieldset, use the field's own label so the field stays in view.
function legendOrLabelFor(input) {
  const fieldset = input.closest('fieldset');
  const legend = fieldset?.getElementsByTagName('legend')[0];
  if (legend) {
    if (input instanceof HTMLInputElement && (input.type === 'checkbox' || input.type === 'radio')) {
      return legend;
    }
    const rect = input.getBoundingClientRect();
    if (rect.height && window.innerHeight) {
      const inputBottom = rect.top + rect.height;
      if (inputBottom - legend.getBoundingClientRect().top < window.innerHeight / 2) return legend;
    }
  }
  const id = input.getAttribute('id');
  return (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)) || input.closest('label');
}

// Moves focus to a field from an error summary link, the way the design system's own
// script does: scroll its question (legend or label) into view, then focus the input.
export function focusField(id) {
  const field = document.getElementById(id);
  if (!field) {
    return;
  }

  const anchor = legendOrLabelFor(field);
  if (anchor) {
    anchor.scrollIntoView();
    field.focus({ preventScroll: true });
  } else {
    field.focus();
  }
}

// Moves focus past the page's header to its main content, for the skip link. Blazor handles links
// within a page itself and only scrolls, which would leave keyboard users where they were.
export function focusMain(id) {
  const main = document.getElementById(id);
  if (!main) {
    return;
  }

  if (!main.hasAttribute('tabindex')) {
    // Focusable only for now, so clicking in the page later doesn't put a focus outline round it.
    main.setAttribute('tabindex', '-1');
    main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
  }
  main.focus();
}

// Moves focus to a filter's button after its filters change, so screen reader users hear what's now
// applied. Same rules as the design system's script: an error summary keeps focus, and focus is
// never taken from somewhere else on the page.
export function focusFilterToggle(filter, toggleId) {
  const active = document.activeElement;
  const elsewhere = active && active !== document.body && !filter?.contains(active);
  if (elsewhere || document.querySelector('.nhsw-error-summary')) {
    return;
  }
  document.getElementById(toggleId)?.focus();
}

// The design system's own scripts, running on parts of the page that Blazor draws.
// Each component has a key. The element is remembered here because Blazor has often
// removed it from the page by the time it tells us to stop.
const running = new Map();

export function start(key, element, callbacks, state) {
  stop(key);
  if (!element) {
    return;
  }

  const entry = { element, cleanups: [] };
  running.set(key, entry);

  if (callbacks && element.dataset.source === key) {
    connectSearch(key, entry, callbacks);
  }

  const isDatePicker = element.dataset.module === 'nhsw-date-picker';
  if (!window.NhswBehaviours || (isDatePicker && !window.NhswDatePicker)) {
    console.warn(
      'The DHCW Blazor components need the design system\'s scripts, nhsw-behaviours.js and ' +
        'nhsw-date-picker.js. Load them in your app\'s page, next to nhsw.css.');
  }
  window.NhswBehaviours?.initAll(element);
  window.NhswDatePicker?.initAll(element);

  if (callbacks && element.dataset.module === 'nhsw-autocomplete') {
    connectAutocomplete(entry, callbacks);
  }
  if (callbacks && isDatePicker) {
    // Fill in the boxes now, before the user can type in them.
    updateDatePicker(key, state);
    connectDatePicker(entry, callbacks);
  }
  if (callbacks && element.dataset.module === 'nhsw-filter') {
    connectFilter(entry, callbacks);
  }
}

export function stop(key) {
  const entry = running.get(key);
  if (!entry) {
    return;
  }

  running.delete(key);
  entry.cleanups.forEach((cleanup) => cleanup());
  window.NhswBehaviours?.destroy(entry.element);
  window.NhswDatePicker?.destroy(entry.element);
}

function listen(entry, type, handler, capture = false) {
  entry.element.addEventListener(type, handler, capture);
  entry.cleanups.push(() => entry.element.removeEventListener(type, handler, capture));
}

// The autocomplete script finds its search by the name of a global function. This one asks the
// component, which runs the app's own search in C#.
function connectSearch(key, entry, callbacks) {
  window[key] = (query, done) => {
    callbacks.invokeMethodAsync('Search', query).then((results) => done(results), (error) => done(null, error));
  };
  entry.cleanups.push(() => delete window[key]);
}

// The autocomplete script sets the chosen value without raising an event, so look at the value
// before and after each key press or click and tell the component when it changes.
function connectAutocomplete(entry, callbacks) {
  const input = entry.element.querySelector('.nhsw-autocomplete__input');
  const value = entry.element.querySelector('.nhsw-autocomplete__value');
  let before = '';

  for (const type of ['keydown', 'mousedown']) {
    listen(entry, type, () => { before = value.value; }, true);
    listen(entry, type, () => {
      if (value.value && value.value !== before) {
        callbacks.invokeMethodAsync('Chosen', value.value, input.value);
      }
    });
  }
}

// Closing a filter puts its fields back to how the page loaded, by resetting the form. The browser can't do
// that for fields Blazor has filled in: it would empty them. So stop the reset and let the component do it.
function connectFilter(entry, callbacks) {
  let closing = false;

  listen(entry, 'reset', (event) => {
    event.preventDefault();
    closing = true;
    queueMicrotask(() => { closing = false; });
    callbacks.invokeMethodAsync('Closed');
  });

  // Straight after the reset, the script tells every option with a follow-up question that it's changed. Keep
  // that from Blazor, which would take it to mean the user had chosen them.
  const keepFromBlazor = (event) => {
    if (closing && entry.element.contains(event.target)) {
      event.stopImmediatePropagation();
    }
  };
  window.addEventListener('change', keepFromBlazor, true);
  entry.cleanups.push(() => window.removeEventListener('change', keepFromBlazor, true));
}

const datePart = (picker, part) => picker.querySelector(`.nhsw-date-picker__part--${part}`);

// The date picker script draws its own boxes, so Blazor can't see them. Tell the component
// what's in them when the user types or picks a date.
function connectDatePicker(entry, callbacks) {
  const changed = (event) => {
    if (!event.target.closest('.nhsw-date-picker__input-group')) {
      return;
    }
    const input = entry.element.querySelector('.nhsw-date-picker__input');
    if (input) {
      callbacks.invokeMethodAsync('TextChanged', input.value);
    } else {
      const [day, month, year] = ['day', 'month', 'year'].map((part) => datePart(entry.element, part)?.value ?? '');
      callbacks.invokeMethodAsync('PartsChanged', day, month, year);
    }
  };
  listen(entry, 'input', changed);
  listen(entry, 'change', changed);
}

// Brings the date picker's own boxes up to date with the field, without redrawing them,
// so the user keeps their place while an error appears or clears.
export function updateDatePicker(key, state) {
  const picker = running.get(key)?.element;
  if (!picker) {
    return;
  }

  const boxes = [
    [picker.querySelector('.nhsw-date-picker__input'), state.text],
    [datePart(picker, 'day'), state.day],
    [datePart(picker, 'month'), state.month],
    [datePart(picker, 'year'), state.year],
  ];

  for (const [box, value] of boxes) {
    if (!box) {
      continue;
    }
    if (state.setValue && box.value !== (value ?? '')) {
      box.value = value ?? '';
    }
    box.disabled = state.disabled;
    box.classList.toggle('nhsw-is-invalid', state.invalid);
    setAttribute(box, 'aria-invalid', state.invalid ? 'true' : null);
    if (box.classList.contains('nhsw-date-picker__input')) {
      setAttribute(box, 'aria-describedby', state.describedBy);
    }
  }

  const toggle = picker.querySelector('.nhsw-date-picker__toggle');
  if (toggle) {
    toggle.disabled = state.disabled;
  }
}

function setAttribute(element, name, value) {
  if (value) {
    element.setAttribute(name, value);
  } else {
    element.removeAttribute(name);
  }
}
