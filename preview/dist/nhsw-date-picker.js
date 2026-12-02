(function () {
  'use strict';

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var SHORT_WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

  var instances = new Map();

  function readText(element, name, fallback) {
    var holder = element.closest('[data-nhsw-date-' + name + ']');
    return holder ? holder.getAttribute('data-nhsw-date-' + name) : fallback;
  }

  function readList(element, name, fallback) {
    var value = readText(element, name, null);
    if (value === null) return fallback;
    var items = value.split(',').map(function (item) {
      return item.trim();
    });
    return items.length === fallback.length && items.every(Boolean) ? items : fallback;
  }

  function fill(template, values) {
    return template.replace(/\{(\w+)\}/g, function (placeholder, key) {
      return Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : placeholder;
    });
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // SVG icons — defined once and reused by _buildHTML
  var SVG_CALENDAR = '<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M6 1a1 1 0 0 1 1 1v1h6V2a1 1 0 1 1 2 0v1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h1V2a1 1 0 0 1 1-1zm7 3H7v1a1 1 0 0 1-2 0V4H4a1 1 0 0 0-1 1v2h14V5a1 1 0 0 0-1-1h-1v1a1 1 0 1 1-2 0V4zm2 5H5v6h10V9z"/></svg>';
  var SVG_PREV_YEAR  = '<svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M13.41 1.41L12 0L6 6L12 12L13.41 10.59L8.83 6L13.41 1.41ZM7.41 1.41L6 0L0 6L6 12L7.41 10.59L2.83 6L7.41 1.41Z" fill="currentColor"/></svg>';
  var SVG_PREV_MONTH = '<svg width="8" height="12" viewBox="0 0 8 12" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M7.41 10.58L2.83 6L7.41 1.41L6 0L0 6L6 12L7.41 10.58Z" fill="currentColor"/></svg>';
  var SVG_NEXT_MONTH = '<svg width="8" height="12" viewBox="0 0 8 12" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M3.43323e-05 10.58L4.58003 6L3.43323e-05 1.41L1.41003 0L7.41003 6L1.41003 12L3.43323e-05 10.58Z" fill="currentColor"/></svg>';
  var SVG_NEXT_YEAR  = '<svg width="14" height="12" viewBox="0 0 14 12" fill="none" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><path d="M3.43323e-05 1.41L1.41003 0L7.41003 6L1.41003 12L3.43323e-05 10.59L4.58003 6L3.43323e-05 1.41ZM6.00003 1.41L7.41003 0L13.41 6L7.41003 12L6.00003 10.59L10.58 6L6.00003 1.41Z" fill="currentColor"/></svg>';

  function NhswDatePicker(el) {
    if (instances.has(el)) instances.get(el).destroy();

    this.el = el;
    this.months = readList(el, 'month-names', MONTHS);
    this.shortMonths = readList(el, 'short-month-names', SHORT_MONTHS);
    this._cleanups = [];
    this.separated = el.getAttribute('data-variant') === 'separated';

    // If the developer used the minimal hook pattern (no toggle button present),
    // build and inject all the chrome before querying element references.
    var builtFromHook = !el.querySelector('.nhsw-date-picker__toggle');
    if (builtFromHook) {
      var originalNodes = Array.prototype.slice.call(el.childNodes);
      this._buildHTML();
      this._cleanups.push(function () {
        el.textContent = '';
        originalNodes.forEach(function (node) {
          el.appendChild(node);
        });
      });
    }

    this.input = el.querySelector('.nhsw-date-picker__input');
    this.parts = {
      day: el.querySelector('.nhsw-date-picker__part--day'),
      month: el.querySelector('.nhsw-date-picker__part--month'),
      year: el.querySelector('.nhsw-date-picker__part--year')
    };
    this.toggle = el.querySelector('.nhsw-date-picker__toggle');
    this.dialog = el.querySelector('.nhsw-date-picker__dialog');
    this.prevYearBtn = el.querySelector('.nhsw-date-picker__prev-year-button');
    this.prevBtn = el.querySelector('.nhsw-date-picker__prev-button');
    this.nextBtn = el.querySelector('.nhsw-date-picker__next-button');
    this.nextYearBtn = el.querySelector('.nhsw-date-picker__next-year-button');
    this.monthYearEl = el.querySelector('.nhsw-date-picker__month-year');
    this.calendarBody = el.querySelector('.nhsw-date-picker__calendar tbody');
    this.calendarTable = el.querySelector('.nhsw-date-picker__calendar');
    this.okBtn = el.querySelector('.nhsw-date-picker__ok-button');
    this.cancelBtn = el.querySelector('.nhsw-date-picker__cancel-button');

    this.isOpen = false;
    this.selectedDate = null;
    this.pendingDate = null;

    var today = new Date();
    this.viewYear = today.getFullYear();
    this.viewMonth = today.getMonth();

    if (!builtFromHook) this._rememberMarkup();
    this._bindEvents();
    instances.set(el, this);
  }

  NhswDatePicker.prototype._rememberMarkup = function () {
    var cleanups = this._cleanups;

    function rememberAttribute(element, name) {
      if (!element) return;
      var original = element.getAttribute(name);
      cleanups.push(function () {
        if (original === null) {
          element.removeAttribute(name);
        } else {
          element.setAttribute(name, original);
        }
      });
    }

    function rememberContent(element) {
      if (!element) return;
      var nodes = Array.prototype.slice.call(element.childNodes);
      cleanups.push(function () {
        element.textContent = '';
        nodes.forEach(function (node) {
          element.appendChild(node);
        });
      });
    }

    rememberAttribute(this.dialog, 'hidden');
    rememberAttribute(this.toggle, 'aria-expanded');
    rememberAttribute(this.calendarTable, 'aria-label');
    rememberContent(this.monthYearEl);
    rememberContent(this.calendarBody);
  };

  NhswDatePicker.prototype._listen = function (target, type, handler) {
    target.addEventListener(type, handler);
    this._cleanups.push(function () {
      target.removeEventListener(type, handler);
    });
  };

  NhswDatePicker.prototype.destroy = function () {
    if (instances.get(this.el) !== this) return;
    instances.delete(this.el);
    this.isOpen = false;
    while (this._cleanups.length) this._cleanups.pop()();
  };

  // Builds and injects the full date picker HTML from data-* attributes.
  // Only called when the developer uses the minimal hook pattern.
  NhswDatePicker.prototype._buildHTML = function () {
    var el = this.el;
    var self = this;

    var inputId    = el.getAttribute('data-input-id') || ('nhsw-dp-' + Math.random().toString(36).slice(2, 7));
    var inputName  = el.getAttribute('data-input-name') || inputId;
    var value      = el.getAttribute('data-value') || '';
    var disabled   = el.hasAttribute('data-disabled');
    var describedBy = el.getAttribute('data-describedby') || '';

    // Derive the human-readable label text from the <label for="inputId"> in the page
    var labelEl = Array.prototype.find.call(document.querySelectorAll('label[for]'), function (label) {
      return label.getAttribute('for') === inputId;
    });
    var legendEl = el.closest('fieldset') && el.closest('fieldset').querySelector('legend');
    var labelText = labelEl ? labelEl.textContent.trim() : legendEl ? legendEl.textContent.trim() : readText(el, 'label', 'date');

    function phrase(name, fallback) {
      return escapeHtml(fill(readText(el, name, fallback), { label: labelText }));
    }

    var weekdays = readList(el, 'weekday-names', WEEKDAYS);
    var shortWeekdays = readList(el, 'short-weekday-names', SHORT_WEEKDAYS);
    var weekdayCells = weekdays.map(function (weekday, index) {
      return '<th scope="col" abbr="' + escapeHtml(weekday) + '">' + escapeHtml(shortWeekdays[index]) + '</th>';
    }).join('');
    function navButton(modifier, name, fallback, icon) {
      return '<button class="nhsw-date-picker__nav-button nhsw-date-picker__' + modifier + '" type="button" aria-label="' +
        phrase(name, fallback) + '">' + icon + '</button>';
    }

    var disabledAttr    = disabled    ? ' disabled'                                      : '';
    var valueAttr       = value       ? ' value="' + escapeHtml(value) + '"'             : '';
    var describedByAttr = describedBy ? ' aria-describedby="' + escapeHtml(describedBy) + '"' : '';

    function partInput(part, fallback, maxLength) {
      var partValue = '';
      var parsed = value ? self._parseInputValue(value) : null;
      if (parsed) partValue = part === 'day' ? parsed.getDate() : part === 'month' ? parsed.getMonth() + 1 : parsed.getFullYear();
      return '<div class="nhsw-date-input__item">' +
        '<label class="nhsw-label nhsw-date-input__label" for="' + escapeHtml(inputId) + '-' + part + '">' + phrase(part, fallback) + '</label>' +
        '<input class="nhsw-input nhsw-date-input__input nhsw-date-input__input--' + part + ' nhsw-date-picker__part nhsw-date-picker__part--' + part + '"' +
          ' id="' + escapeHtml(inputId) + '-' + part + '"' +
          ' name="' + escapeHtml(inputName) + '-' + part + '"' +
          ' type="text" inputmode="numeric" maxlength="' + maxLength + '" autocomplete="off"' +
          (partValue !== '' ? ' value="' + partValue + '"' : '') + disabledAttr + '>' +
        '</div>';
    }

    var fields = this.separated ?
      '<div class="nhsw-date-input">' +
        partInput('day', 'Day', 2) + partInput('month', 'Month', 2) + partInput('year', 'Year', 4) +
      '</div>' :
      '<input class="nhsw-input nhsw-date-picker__input"' +
          ' id="' + escapeHtml(inputId) + '"' +
          ' name="' + escapeHtml(inputName) + '"' +
          ' type="text"' +
          ' autocomplete="off"' +
          ' placeholder="' + phrase('placeholder', 'DD-MMM-YYYY') + '"' +
          describedByAttr + valueAttr + disabledAttr + '>';

    el.innerHTML =
      '<div class="nhsw-date-picker__input-group' + (this.separated ? ' nhsw-date-picker__input-group--separated' : '') + '">' +
        fields +
        '<button class="nhsw-date-picker__toggle" type="button"' +
          ' aria-label="' + phrase('open-calendar', 'Open calendar for {label}') + '"' +
          ' aria-expanded="false"' +
          ' aria-haspopup="dialog"' + disabledAttr + '>' +
          SVG_CALENDAR +
        '</button>' +
      '</div>' +
      '<div class="nhsw-date-picker__dialog" role="dialog" aria-modal="true"' +
          ' aria-label="' + phrase('choose', 'Choose {label}') + '" hidden>' +
        '<div class="nhsw-date-picker__dialog-header">' +
          navButton('prev-year-button', 'previous-year', 'Previous year', SVG_PREV_YEAR) +
          navButton('prev-button', 'previous-month', 'Previous month', SVG_PREV_MONTH) +
          '<span class="nhsw-date-picker__month-year" aria-live="polite"></span>' +
          navButton('next-button', 'next-month', 'Next month', SVG_NEXT_MONTH) +
          navButton('next-year-button', 'next-year', 'Next year', SVG_NEXT_YEAR) +
        '</div>' +
        '<table class="nhsw-date-picker__calendar" role="grid">' +
          '<thead><tr>' + weekdayCells + '</tr></thead>' +
          '<tbody></tbody>' +
        '</table>' +
        '<div class="nhsw-date-picker__dialog-footer">' +
          '<button class="nhsw-button nhsw-button--primary nhsw-date-picker__ok-button" type="button">' + phrase('ok', 'Select') + '</button>' +
          '<button class="nhsw-button nhsw-button--secondary nhsw-date-picker__cancel-button" type="button">' + phrase('cancel', 'Close') + '</button>' +
        '</div>' +
      '</div>';
  };

  NhswDatePicker.prototype._bindEvents = function () {
    var self = this;

    this._listen(this.toggle, 'click', function () {
      if (self.toggle.disabled) return;
      if (self.isOpen) { self._close(); } else { self._open(); }
    });

    this._listen(this.prevYearBtn, 'click', function () { self._navigateYear(-1); });
    this._listen(this.prevBtn, 'click', function () { self._navigateMonth(-1); });
    this._listen(this.nextBtn, 'click', function () { self._navigateMonth(1); });
    this._listen(this.nextYearBtn, 'click', function () { self._navigateYear(1); });

    this._listen(this.okBtn, 'click', function () {
      if (self.pendingDate) { self._confirmDate(self.pendingDate); }
    });

    this._listen(this.cancelBtn, 'click', function () { self._close(); });

    this._listen(document, 'click', function (e) {
      if (self.isOpen && !self.el.contains(e.target)) { self._close(); }
    });

    this._listen(this.dialog, 'keydown', function (e) { self._handleDialogKeydown(e); });
  };

  NhswDatePicker.prototype._open = function () {
    var parsed = this._readDate();
    if (parsed) {
      this.selectedDate = parsed;
      this.pendingDate = new Date(parsed);
      this.viewYear = parsed.getFullYear();
      this.viewMonth = parsed.getMonth();
    } else {
      var today = new Date();
      this.pendingDate = new Date(today);
      this.viewYear = today.getFullYear();
      this.viewMonth = today.getMonth();
    }
    this._renderCalendar();
    this.dialog.removeAttribute('hidden');
    this.toggle.setAttribute('aria-expanded', 'true');
    this.isOpen = true;
    this._focusDate(this.pendingDate);
  };

  NhswDatePicker.prototype._close = function () {
    this.dialog.setAttribute('hidden', '');
    this.toggle.setAttribute('aria-expanded', 'false');
    this.isOpen = false;
    this.toggle.focus();
  };

  NhswDatePicker.prototype._confirmDate = function (date) {
    this.selectedDate = new Date(date);
    this._writeDate(date);
    this._close();
  };

  NhswDatePicker.prototype._readDate = function () {
    if (!this.separated) return this._parseInputValue(this.input.value);
    var day = parseInt(this.parts.day.value, 10);
    var month = parseInt(this.parts.month.value, 10);
    var year = parseInt(this.parts.year.value, 10);
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
    var date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
    return date;
  };

  NhswDatePicker.prototype._writeDate = function (date) {
    if (!this.separated) {
      this.input.value = this._formatDate(date);
      this.input.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    this.parts.day.value = date.getDate();
    this.parts.month.value = date.getMonth() + 1;
    this.parts.year.value = date.getFullYear();
    [this.parts.day, this.parts.month, this.parts.year].forEach(function (part) {
      part.dispatchEvent(new Event('change', { bubbles: true }));
    });
  };

  NhswDatePicker.prototype._formatDate = function (date) {
    var day = String(date.getDate()).padStart(2, '0');
    return day + '-' + this.shortMonths[date.getMonth()] + '-' + date.getFullYear();
  };

  NhswDatePicker.prototype._parseInputValue = function (value) {
    if (!value) return null;
    var parts = value.split('-');
    if (parts.length !== 3) return null;
    var day = parseInt(parts[0], 10);
    var monthIndex = this.shortMonths.indexOf(parts[1]);
    if (monthIndex === -1) monthIndex = SHORT_MONTHS.indexOf(parts[1]);
    var year = parseInt(parts[2], 10);
    if (isNaN(day) || monthIndex === -1 || isNaN(year)) return null;
    var d = new Date(year, monthIndex, day);
    if (d.getFullYear() !== year || d.getMonth() !== monthIndex || d.getDate() !== day) return null;
    return d;
  };

  NhswDatePicker.prototype._isSameDay = function (a, b) {
    if (!a || !b) return false;
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  };

  NhswDatePicker.prototype._navigateMonth = function (delta) {
    this.viewMonth += delta;
    if (this.viewMonth > 11) { this.viewMonth = 0; this.viewYear++; }
    else if (this.viewMonth < 0) { this.viewMonth = 11; this.viewYear--; }
    this._renderCalendar();
    var focus = (this.pendingDate && this.pendingDate.getFullYear() === this.viewYear && this.pendingDate.getMonth() === this.viewMonth)
      ? this.pendingDate
      : new Date(this.viewYear, this.viewMonth, 1);
    this._focusDate(focus);
  };

  NhswDatePicker.prototype._navigateYear = function (delta) {
    this.viewYear += delta;
    this._renderCalendar();
    var focus = (this.pendingDate && this.pendingDate.getFullYear() === this.viewYear && this.pendingDate.getMonth() === this.viewMonth)
      ? this.pendingDate
      : new Date(this.viewYear, this.viewMonth, 1);
    this._focusDate(focus);
  };

  NhswDatePicker.prototype._renderCalendar = function () {
    var year = this.viewYear;
    var month = this.viewMonth;
    var today = new Date();

    this.monthYearEl.textContent = this.months[month] + ' ' + year;
    this.calendarTable.setAttribute('aria-label', this.months[month] + ' ' + year);

    var firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7;
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var daysInPrevMonth = new Date(year, month, 0).getDate();
    var rows = Math.ceil((firstDayOfWeek + daysInMonth) / 7);

    var html = '';
    var currentDay = 1;
    var nextMonthDay = 1;

    for (var row = 0; row < rows; row++) {
      html += '<tr>';
      for (var col = 0; col < 7; col++) {
        var cellDate;
        var isOtherMonth;
        var cellIndex = row * 7 + col;

        if (cellIndex < firstDayOfWeek) {
          cellDate = new Date(year, month - 1, daysInPrevMonth - firstDayOfWeek + cellIndex + 1);
          isOtherMonth = true;
        } else if (currentDay > daysInMonth) {
          cellDate = new Date(year, month + 1, nextMonthDay++);
          isOtherMonth = true;
        } else {
          cellDate = new Date(year, month, currentDay++);
          isOtherMonth = false;
        }

        var isToday = this._isSameDay(cellDate, today);
        var isPending = this._isSameDay(cellDate, this.pendingDate);

        var classes = ['nhsw-date-picker__day'];
        if (isOtherMonth) classes.push('nhsw-date-picker__day--other-month');
        if (isToday && !isPending) classes.push('nhsw-date-picker__day--today');
        if (isPending) classes.push('nhsw-date-picker__day--pending');

        var ariaLabel = cellDate.getDate() + ' ' + this.months[cellDate.getMonth()] + ' ' + cellDate.getFullYear();
        var dataDate = cellDate.getFullYear() + '-' + String(cellDate.getMonth() + 1).padStart(2, '0') + '-' + String(cellDate.getDate()).padStart(2, '0');

        html += '<td>';
        html += '<button type="button"';
        html += ' class="' + classes.join(' ') + '"';
        html += ' tabindex="' + (isPending ? '0' : '-1') + '"';
        html += ' aria-label="' + escapeHtml(ariaLabel) + '"';
        html += ' aria-selected="' + (isPending ? 'true' : 'false') + '"';
        html += ' data-date="' + dataDate + '">';
        html += cellDate.getDate();
        html += '</button></td>';
      }
      html += '</tr>';
    }

    this.calendarBody.innerHTML = html;

    var self = this;
    this.calendarBody.querySelectorAll('.nhsw-date-picker__day').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var parts = btn.getAttribute('data-date').split('-');
        var clicked = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        self.pendingDate = clicked;
        self.calendarBody.querySelectorAll('.nhsw-date-picker__day').forEach(function (b) {
          var isThis = b === btn;
          b.classList.toggle('nhsw-date-picker__day--pending', isThis);
          b.classList.toggle('nhsw-date-picker__day--today', !isThis && self._isSameDay(
            new Date(
              parseInt(b.getAttribute('data-date').split('-')[0]),
              parseInt(b.getAttribute('data-date').split('-')[1]) - 1,
              parseInt(b.getAttribute('data-date').split('-')[2])
            ),
            new Date()
          ));
          b.setAttribute('aria-selected', isThis ? 'true' : 'false');
          b.setAttribute('tabindex', isThis ? '0' : '-1');
        });
        btn.focus();
      });
    });
  };

  NhswDatePicker.prototype._focusDate = function (date) {
    if (!date) return;

    this.viewYear = date.getFullYear();
    this.viewMonth = date.getMonth();
    // Always re-render so the --pending class and aria-selected stay in sync
    // with pendingDate on every arrow-key move, not just month/year changes.
    this._renderCalendar();

    var dataDate = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
    var btn = this.calendarBody.querySelector('[data-date="' + dataDate + '"]');
    if (btn) {
      this.calendarBody.querySelectorAll('.nhsw-date-picker__day').forEach(function (b) { b.setAttribute('tabindex', '-1'); });
      btn.setAttribute('tabindex', '0');
      btn.focus();
    }
  };

  NhswDatePicker.prototype._handleDialogKeydown = function (e) {
    if (!this.isOpen) return;

    var activeIsDayBtn = document.activeElement && document.activeElement.classList.contains('nhsw-date-picker__day');
    var newDate;

    switch (e.key) {
      case 'Escape':
        e.preventDefault();
        this._close();
        break;

      case 'Enter':
        if (activeIsDayBtn && this.pendingDate) {
          e.preventDefault();
          this._confirmDate(this.pendingDate);
        }
        break;

      case 'ArrowLeft':
        if (activeIsDayBtn && this.pendingDate) {
          e.preventDefault();
          newDate = new Date(this.pendingDate);
          newDate.setDate(newDate.getDate() - 1);
          this.pendingDate = newDate;
          this._focusDate(newDate);
        }
        break;

      case 'ArrowRight':
        if (activeIsDayBtn && this.pendingDate) {
          e.preventDefault();
          newDate = new Date(this.pendingDate);
          newDate.setDate(newDate.getDate() + 1);
          this.pendingDate = newDate;
          this._focusDate(newDate);
        }
        break;

      case 'ArrowUp':
        if (activeIsDayBtn && this.pendingDate) {
          e.preventDefault();
          newDate = new Date(this.pendingDate);
          newDate.setDate(newDate.getDate() - 7);
          this.pendingDate = newDate;
          this._focusDate(newDate);
        }
        break;

      case 'ArrowDown':
        if (activeIsDayBtn && this.pendingDate) {
          e.preventDefault();
          newDate = new Date(this.pendingDate);
          newDate.setDate(newDate.getDate() + 7);
          this.pendingDate = newDate;
          this._focusDate(newDate);
        }
        break;

      case 'Home':
        if (activeIsDayBtn && this.pendingDate) {
          e.preventDefault();
          newDate = new Date(this.pendingDate);
          newDate.setDate(newDate.getDate() - ((newDate.getDay() + 6) % 7));
          this.pendingDate = newDate;
          this._focusDate(newDate);
        }
        break;

      case 'End':
        if (activeIsDayBtn && this.pendingDate) {
          e.preventDefault();
          newDate = new Date(this.pendingDate);
          var dow = (newDate.getDay() + 6) % 7;
          newDate.setDate(newDate.getDate() + (6 - dow));
          this.pendingDate = newDate;
          this._focusDate(newDate);
        }
        break;

      case 'PageUp':
        e.preventDefault();
        if (e.shiftKey) { this._navigateYear(-1); } else { this._navigateMonth(-1); }
        break;

      case 'PageDown':
        e.preventDefault();
        if (e.shiftKey) { this._navigateYear(1); } else { this._navigateMonth(1); }
        break;
    }
  };

  function initAll(scope) {
    if (scope === null) return;
    var root = scope || document;
    var selector = '[data-module="nhsw-date-picker"]';
    var elements = Array.prototype.slice.call(root.querySelectorAll(selector));
    if (root.nodeType === 1 && root.matches(selector)) elements.unshift(root);
    elements.forEach(function (el) {
      if (!instances.has(el)) new NhswDatePicker(el);
    });
  }

  function destroy(scope) {
    if (scope === null) return;
    instances.forEach(function (picker, el) {
      if (scope && scope !== document && !scope.contains(el)) return;
      picker.destroy();
    });
  }

  NhswDatePicker.initAll = initAll;
  NhswDatePicker.destroy = destroy;
  if (typeof module === 'object' && module.exports) module.exports = NhswDatePicker;
  if (typeof document === 'undefined') return;

  window.NhswDatePicker = NhswDatePicker;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { initAll(); });
  } else {
    initAll();
  }
})();
