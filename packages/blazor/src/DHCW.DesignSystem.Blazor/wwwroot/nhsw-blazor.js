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
