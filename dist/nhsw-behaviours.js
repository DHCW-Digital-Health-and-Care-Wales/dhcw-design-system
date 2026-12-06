(function () {
  'use strict';

  var COUNT_POLL_MS = 1000;
  var COUNT_IDLE_MS = 500;

  function findAll(scope, selector) {
    var matches = Array.prototype.slice.call(scope.querySelectorAll(selector));
    if (scope.nodeType === 1 && scope.matches(selector)) matches.unshift(scope);
    return matches;
  }

  function createCleanup() {
    var tasks = [];
    return {
      add: function (task) {
        tasks.push(task);
      },
      listen: function (target, type, handler) {
        target.addEventListener(type, handler);
        tasks.push(function () {
          target.removeEventListener(type, handler);
        });
      },
      attribute: function (element, name) {
        var original = element.getAttribute(name);
        tasks.push(function () {
          if (original === null) {
            element.removeAttribute(name);
          } else {
            element.setAttribute(name, original);
          }
        });
      },
      className: function (element, name) {
        var present = element.classList.contains(name);
        tasks.push(function () {
          element.classList.toggle(name, present);
        });
      },
      content: function (element) {
        var nodes = Array.prototype.slice.call(element.childNodes);
        var values = nodes.map(function (node) {
          return node.nodeValue;
        });
        tasks.push(function () {
          element.textContent = '';
          nodes.forEach(function (node, index) {
            if (values[index] !== null) node.nodeValue = values[index];
            element.appendChild(node);
          });
        });
      },
      run: function () {
        while (tasks.length) tasks.pop()();
      }
    };
  }

  function readText(element, name, fallback) {
    var holder = element.closest('[' + name + ']');
    return holder ? holder.getAttribute(name) : fallback;
  }

  function fill(template, values) {
    return template.replace(/\{(\w+)\}/g, function (placeholder, key) {
      return Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : placeholder;
    });
  }

  function pluralCategory(element, count) {
    var holder = element.closest('[lang]');
    try {
      return new Intl.PluralRules((holder && holder.getAttribute('lang')) || 'en').select(count);
    } catch (error) {
      return 'other';
    }
  }

  function pluralText(element, prefix, count, defaults) {
    var template = readText(element, prefix + '-' + pluralCategory(element, count), null);
    if (template === null) template = readText(element, prefix + '-other', null);
    if (template === null) template = count === 1 ? defaults.one : defaults.other;
    return fill(template, { count: count });
  }

  function initCharacterCount(field) {
    var cleanup = createCleanup();
    var maxLength = parseInt(field.getAttribute('data-max-length'), 10);
    var description = document.getElementById(field.getAttribute('data-max-length-target'));
    if (!description) return null;

    cleanup.attribute(field, 'maxlength');
    cleanup.className(description, 'nhsw-visually-hidden');
    cleanup.content(description);

    var screenReaderStatus = document.createElement('div');
    screenReaderStatus.setAttribute('aria-live', 'polite');
    screenReaderStatus.className = 'nhsw-visually-hidden nhsw-character-count__sr-status';

    var visibleStatus = document.createElement('div');
    visibleStatus.setAttribute('aria-hidden', 'true');
    visibleStatus.className = description.className + ' nhsw-character-count__status';

    description.insertAdjacentElement('afterend', screenReaderStatus);
    description.insertAdjacentElement('afterend', visibleStatus);
    description.classList.add('nhsw-visually-hidden');
    field.removeAttribute('maxlength');
    cleanup.add(function () {
      screenReaderStatus.remove();
      visibleStatus.remove();
    });

    var lastInputTimestamp = null;
    var lastInputValue = '';
    var valueChecker = null;

    function getCountMessage() {
      var remaining = maxLength - field.value.length;
      var count = Math.abs(remaining);
      if (remaining < 0) {
        return pluralText(field, 'data-nhsw-count-over', count, {
          one: 'You have {count} character too many',
          other: 'You have {count} characters too many'
        });
      }
      return pluralText(field, 'data-nhsw-count-remaining', count, {
        one: 'You have {count} character remaining',
        other: 'You have {count} characters remaining'
      });
    }

    function updateVisibleStatus() {
      var message = getCountMessage();
      visibleStatus.classList.toggle('nhsw-textarea__count--error', maxLength - field.value.length < 0);
      visibleStatus.textContent = message;
      description.textContent = message;
    }

    function updateScreenReaderStatus() {
      screenReaderStatus.textContent = getCountMessage();
    }

    function updateIfValueChanged() {
      if (field.value !== lastInputValue) {
        lastInputValue = field.value;
        updateVisibleStatus();
        updateScreenReaderStatus();
      }
    }

    cleanup.listen(field, 'input', function () {
      updateVisibleStatus();
      lastInputTimestamp = Date.now();
    });

    cleanup.listen(field, 'focus', function () {
      clearInterval(valueChecker);
      valueChecker = setInterval(function () {
        if (!lastInputTimestamp || Date.now() - COUNT_IDLE_MS >= lastInputTimestamp) {
          updateIfValueChanged();
        }
      }, COUNT_POLL_MS);
    });

    cleanup.listen(field, 'blur', function () {
      clearInterval(valueChecker);
    });

    cleanup.add(function () {
      clearInterval(valueChecker);
    });

    cleanup.listen(window, 'pageshow', function () {
      if (field.value !== field.textContent) {
        updateVisibleStatus();
        updateScreenReaderStatus();
      }
    });

    updateVisibleStatus();
    updateScreenReaderStatus();
    return cleanup;
  }

  function initConditional(input) {
    var target = document.getElementById(input.getAttribute('data-aria-controls'));
    if (!target) return null;
    var cleanup = createCleanup();
    // aria-expanded is deliberately not set here: it isn't a valid ARIA
    // attribute on the checkbox/radio role, and axe-core flags it as a
    // critical violation. aria-controls (a global attribute) is enough.
    cleanup.attribute(input, 'aria-controls');
    input.setAttribute('aria-controls', input.getAttribute('data-aria-controls'));

    var conditionalClass = Array.prototype.find.call(target.classList, function (cls) {
      return /__conditional$/.test(cls);
    });
    var hiddenClass = conditionalClass ? conditionalClass + '--hidden' : 'nhsw-checkboxes__conditional--hidden';

    function sync() {
      target.classList.toggle(hiddenClass, !input.checked);
    }
    cleanup.className(target, hiddenClass);
    sync();

    if (input.type === 'radio') {
      document.querySelectorAll('input[type="radio"][name="' + input.name + '"]').forEach(function (radio) {
        cleanup.listen(radio, 'change', sync);
      });
    } else {
      cleanup.listen(input, 'change', sync);
    }
    return cleanup;
  }

  function uncheck(input) {
    if (!input.checked) return;
    input.click();
    if (input.checked) input.checked = false;
  }

  function initExclusiveCheckbox(exclusive) {
    var cleanup = createCleanup();
    var group = document.querySelectorAll('input[name="' + exclusive.name + '"]');
    cleanup.listen(exclusive, 'change', function () {
      if (exclusive.checked) {
        group.forEach(function (input) {
          if (input !== exclusive) uncheck(input);
        });
      }
    });
    group.forEach(function (input) {
      if (input === exclusive) return;
      cleanup.listen(input, 'change', function () {
        if (input.checked) uncheck(exclusive);
      });
    });
    return cleanup;
  }

  function formatRemaining(element, totalSeconds) {
    var minutes = Math.floor(totalSeconds / 60);
    var seconds = totalSeconds % 60;
    var secondPart = pluralText(element, 'data-nhsw-timeout-seconds', seconds, {
      one: '{count} second',
      other: '{count} seconds'
    });
    if (minutes <= 0) return secondPart;
    var minutePart = pluralText(element, 'data-nhsw-timeout-minutes', minutes, {
      one: '{count} minute',
      other: '{count} minutes'
    });
    return fill(readText(element, 'data-nhsw-timeout-minutes-and-seconds', '{minutes} and {seconds}'), {
      minutes: minutePart,
      seconds: secondPart
    });
  }

  function initTimeoutCountdown(countdown) {
    var cleanup = createCleanup();
    var modal = countdown.closest('.nhsw-timeout-modal');
    var liveRegion = modal ? modal.querySelector('[data-nhsw-timeout-live]') : null;
    var remaining = parseInt(countdown.getAttribute('data-seconds'), 10);
    var tick = 0;

    cleanup.content(countdown);
    if (liveRegion) cleanup.content(liveRegion);

    var interval = setInterval(function () {
      remaining -= 1;
      tick += 1;
      if (remaining <= 0) {
        clearInterval(interval);
        return;
      }
      countdown.textContent = formatRemaining(countdown, remaining);
      if (liveRegion && tick % 15 === 0) {
        liveRegion.textContent = fill(readText(countdown, 'data-nhsw-timeout-remaining', '{time} remaining'), {
          time: formatRemaining(countdown, remaining)
        });
      }
    }, 1000);
    cleanup.add(function () {
      clearInterval(interval);
    });

    var dismissButton = modal ? modal.querySelector('[data-nhsw-timeout-dismiss]') : null;
    if (dismissButton) {
      cleanup.listen(dismissButton, 'click', function () {
        clearInterval(interval);
        if (typeof modal.close === 'function') {
          modal.close();
        } else {
          modal.removeAttribute('open');
        }
      });
    }
    return cleanup;
  }

  function initExpander(button) {
    var cleanup = createCleanup();
    cleanup.listen(button, 'click', function () {
      var target = document.getElementById(button.getAttribute('aria-controls'));
      if (!target) return;
      var expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      target.hidden = expanded;
    });
    return cleanup;
  }

  function initFileUpload(input) {
    var container = input.closest('.nhsw-file-upload');
    var status = container && container.querySelector('.nhsw-file-upload__status');
    if (!container || !status) return null;
    var cleanup = createCleanup();
    var emptyText = status.textContent;
    cleanup.content(status);
    cleanup.className(status, 'nhsw-file-upload__status--filled');
    cleanup.className(container, 'nhsw-file-upload--has-file');

    cleanup.listen(input, 'change', function () {
      var hasFile = input.files && input.files.length > 0;
      status.textContent = hasFile ? input.files[0].name : emptyText;
      status.classList.toggle('nhsw-file-upload__status--filled', hasFile);
      container.classList.toggle('nhsw-file-upload--has-file', hasFile);
    });
    return cleanup;
  }

  // Tabs behave as in the NHS.UK frontend: from the tablet breakpoint up they are
  // a tablist (Left/Right arrows switch tab, only the selected tab is a tab
  // stop). Below it the roles are removed, every panel is shown, and the tabs
  // become a list of controls that jump to their section.
  var TABS_MEDIA_QUERY = '(min-width: 40.0625em)';

  function initTabs(tabGroup) {
    var cleanup = createCleanup();
    // Scoped to direct children so a demo `.nhsw-tabs` nested inside a panel
    // (e.g. on the Tabs component doc page) doesn't get wired up twice.
    var list = tabGroup.querySelector(':scope > .nhsw-tabs__list');
    var tabs = tabGroup.querySelectorAll(':scope > .nhsw-tabs__list .nhsw-tabs__tab');
    var mediaQuery = window.matchMedia ? window.matchMedia(TABS_MEDIA_QUERY) : null;
    var tabsMode = null;

    // Remembered up front, because aria-controls is removed on small screens.
    var panelIds = Array.prototype.map.call(tabs, function (tab) {
      return tab.getAttribute('aria-controls');
    });
    var tabListeners = [];

    function panelAt(index) {
      if (!panelIds[index]) return null;
      return Array.prototype.find.call(tabGroup.querySelectorAll('[id]'), function (element) {
        return element.id === panelIds[index];
      }) || null;
    }

    function selectedIndex() {
      for (var i = 0; i < tabs.length; i++) {
        if (tabs[i].classList.contains('nhsw-tabs__tab--selected')) return i;
      }
      return 0;
    }

    function activate(index) {
      tabs.forEach(function (tab, i) {
        var selected = i === index;
        tab.classList.toggle('nhsw-tabs__tab--selected', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        var panel = panelAt(i);
        if (panel) panel.classList.toggle('nhsw-tabs__panel--hidden', !selected);
      });
    }

    function moveTo(index) {
      if (index < 0 || index >= tabs.length) return;
      activate(index);
      tabs[index].focus();
    }

    function addTabListener(tab, index, type, handler) {
      tab.addEventListener(type, handler);
      tabListeners.push({ tab: tab, type: type, handler: handler });
    }

    function removeTabListeners() {
      tabListeners.forEach(function (l) {
        l.tab.removeEventListener(l.type, l.handler);
      });
      tabListeners = [];
    }

    function setup() {
      removeTabListeners();
      if (list) {
        list.setAttribute('role', 'tablist');
        Array.prototype.forEach.call(list.children, function (item) {
          item.setAttribute('role', 'presentation');
        });
      }

      tabs.forEach(function (tab, index) {
        tab.setAttribute('role', 'tab');
        if (panelIds[index]) tab.setAttribute('aria-controls', panelIds[index]);
        var panel = panelAt(index);
        if (panel) {
          panel.setAttribute('role', 'tabpanel');
          panel.removeAttribute('tabindex');
          if (tab.id) panel.setAttribute('aria-labelledby', tab.id);
        }

        addTabListener(tab, index, 'click', function (event) {
          event.preventDefault();
          activate(index);
        });

        addTabListener(tab, index, 'keydown', function (event) {
          if (event.key === 'ArrowLeft' || event.key === 'Left') {
            event.preventDefault();
            moveTo(index - 1);
          } else if (event.key === 'ArrowRight' || event.key === 'Right') {
            event.preventDefault();
            moveTo(index + 1);
          } else if (event.key === 'Home') {
            event.preventDefault();
            moveTo(0);
          } else if (event.key === 'End') {
            event.preventDefault();
            moveTo(tabs.length - 1);
          }
        });
      });

      activate(selectedIndex());
    }

    function teardown() {
      removeTabListeners();
      if (list) {
        list.removeAttribute('role');
        Array.prototype.forEach.call(list.children, function (item) {
          item.removeAttribute('role');
        });
      }

      tabs.forEach(function (tab, index) {
        tab.removeAttribute('role');
        tab.removeAttribute('aria-selected');
        tab.removeAttribute('aria-controls');
        tab.removeAttribute('tabindex');
        var panel = panelAt(index);
        if (panel) {
          panel.removeAttribute('role');
          panel.removeAttribute('aria-labelledby');
          panel.classList.remove('nhsw-tabs__panel--hidden');
        }

        addTabListener(tab, index, 'click', function (event) {
          var target = panelAt(index);
          if (!target) return;
          event.preventDefault();
          target.setAttribute('tabindex', '-1');
          target.focus();
        });
      });
    }

    function checkMode() {
      var wide = !mediaQuery || mediaQuery.matches;
      if (wide === tabsMode) return;
      tabsMode = wide;
      if (wide) {
        setup();
      } else {
        teardown();
      }
    }

    if (list) {
      cleanup.attribute(list, 'role');
      Array.prototype.forEach.call(list.children, function (item) {
        cleanup.attribute(item, 'role');
      });
    }
    Array.prototype.forEach.call(tabs, function (tab, index) {
      ['role', 'aria-selected', 'aria-controls', 'tabindex'].forEach(function (name) {
        cleanup.attribute(tab, name);
      });
      cleanup.className(tab, 'nhsw-tabs__tab--selected');
      var panel = panelAt(index);
      if (!panel) return;
      ['role', 'aria-labelledby', 'tabindex'].forEach(function (name) {
        cleanup.attribute(panel, name);
      });
      cleanup.className(panel, 'nhsw-tabs__panel--hidden');
    });
    cleanup.add(removeTabListeners);

    if (mediaQuery) {
      if (mediaQuery.addEventListener) {
        cleanup.listen(mediaQuery, 'change', checkMode);
      } else if (mediaQuery.addListener) {
        mediaQuery.addListener(checkMode);
        cleanup.add(function () {
          mediaQuery.removeListener(checkMode);
        });
      }
    }

    checkMode();
    return cleanup;
  }

  // Site navigation: items that do not fit the available width move into a "More"
  // menu, as in the NHS.UK header, so the navigation never disappears on a small
  // screen or at high zoom. The menu button stays hidden while everything fits.
  function createMenu(nav) {
    var menu = document.createElement('li');
    menu.className = 'nhsw-site-header__menu';
    menu.setAttribute('hidden', '');
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'nhsw-site-header__menu-toggle nhsw-site-header__nav-link';
    button.setAttribute('aria-expanded', 'false');
    var label = document.createElement('span');
    var hidden = document.createElement('span');
    hidden.className = 'nhsw-visually-hidden';
    hidden.textContent = readText(nav, 'data-nhsw-menu-hidden-text', 'Browse') + ' ';
    label.appendChild(hidden);
    label.appendChild(document.createTextNode(readText(nav, 'data-nhsw-menu-text', 'More')));
    button.appendChild(label);
    menu.appendChild(button);
    return menu;
  }

  function initSiteNavigation(nav) {
    var list = nav.querySelector('.nhsw-site-header__nav-list');
    if (!list || nav.classList.contains('nhsw-site-header__nav--no-menu')) return null;

    // A navigation written without the menu item (static HTML) gets one, so every
    // navigation has the "More" menu by default
    var existingMenu = nav.querySelector('.nhsw-site-header__menu');
    var items = Array.prototype.filter.call(list.children, function (item) {
      return item !== existingMenu;
    });
    if (!items.length) return null;

    var menu = existingMenu || createMenu(nav);
    var toggle = menu.querySelector('.nhsw-site-header__menu-toggle');
    if (!toggle) return null;
    if (!existingMenu) list.appendChild(menu);

    var cleanup = createCleanup();
    cleanup.attribute(menu, 'hidden');
    cleanup.attribute(toggle, 'aria-expanded');
    cleanup.className(nav, 'nhsw-site-header__nav--enhanced');

    var menuList = document.createElement('ul');
    menuList.className = 'nhsw-site-header__menu-list';
    menuList.setAttribute('hidden', '');

    var rights = [];
    var listWidth = 0;
    var menuEnabled = false;
    var menuOpen = false;
    var updateTimer = null;
    var destroyed = false;

    nav.classList.add('nhsw-site-header__nav--enhanced');

    // Put every item back in the list and record where each one ends
    function resetNavigation() {
      items.forEach(function (item, index) {
        list.insertBefore(item, menu);
        rights[index] = item.offsetLeft + item.offsetWidth;
      });
      listWidth = list.offsetWidth;
    }

    function columnGap() {
      var gap = parseFloat(window.getComputedStyle(list).columnGap);
      return isNaN(gap) ? 0 : gap;
    }

    function closeMenu() {
      if (!menuOpen) return;
      menuOpen = false;
      menuList.setAttribute('hidden', '');
      toggle.setAttribute('aria-expanded', 'false');
      nav.style.removeProperty('border-bottom-width');
      document.removeEventListener('click', onDocumentClick, true);
      document.removeEventListener('keydown', onDocumentKeydown, true);
    }

    function openMenu() {
      if (!menuEnabled || menuOpen) return;
      menuOpen = true;
      menuList.removeAttribute('hidden');
      toggle.setAttribute('aria-expanded', 'true');
      // The menu is absolutely positioned, so make room for it below the nav
      nav.style.setProperty('border-bottom-width', menuList.offsetHeight + 'px');
      document.addEventListener('click', onDocumentClick, true);
      document.addEventListener('keydown', onDocumentKeydown, true);
    }

    function onToggleClick(event) {
      event.preventDefault();
      if (menuOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    }

    // Close when clicking outside the navigation, or on a link inside it
    function onDocumentClick(event) {
      var target = event.target;
      if (!(target instanceof Element)) return;
      if (!nav.contains(target) || (target.closest('a, button') && !toggle.contains(target))) {
        closeMenu();
      }
    }

    function onDocumentKeydown(event) {
      if (event.key !== 'Escape' || !menuOpen) return;
      var focusWasInMenu = menuList.contains(document.activeElement);
      closeMenu();
      if (focusWasInMenu) toggle.focus();
    }

    function enableMenu() {
      if (menuEnabled) return;
      menuEnabled = true;
      menu.removeAttribute('hidden');
      toggle.addEventListener('click', onToggleClick);
    }

    function disableMenu() {
      if (!menuEnabled) return;
      closeMenu();
      menuEnabled = false;
      menu.setAttribute('hidden', '');
      toggle.removeEventListener('click', onToggleClick);
    }

    function updateNavigation() {
      if (destroyed) return;
      resetNavigation();

      var overflowing = items.filter(function (item, index) {
        return rights[index] > listWidth;
      });
      if (!overflowing.length) {
        disableMenu();
        return;
      }

      if (!menuList.parentNode) menu.appendChild(menuList);
      enableMenu();

      // Leave room for the menu button, and the gap before it
      var available = listWidth - menu.offsetWidth - columnGap();
      items.forEach(function (item, index) {
        if (rights[index] > available) menuList.appendChild(item);
      });

      if (menuOpen) {
        nav.style.setProperty('border-bottom-width', menuList.offsetHeight + 'px');
      }
    }

    function updateSoon() {
      if (updateTimer && window.cancelAnimationFrame) window.cancelAnimationFrame(updateTimer);
      if (window.requestAnimationFrame) {
        updateTimer = window.requestAnimationFrame(updateNavigation);
      } else {
        updateNavigation();
      }
    }

    cleanup.listen(window, 'resize', updateSoon);
    // Text-only zoom and web fonts change the width of the items, not the list
    var observer = null;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(updateSoon);
      observer.observe(list);
    }
    cleanup.listen(window, 'load', updateNavigation);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(updateNavigation);
    }
    cleanup.listen(window, 'pageshow', function (event) {
      if (menuOpen && event.persisted) closeMenu();
    });

    cleanup.add(function () {
      destroyed = true;
      if (observer) observer.disconnect();
      if (updateTimer && window.cancelAnimationFrame) window.cancelAnimationFrame(updateTimer);
      disableMenu();
      items.forEach(function (item) {
        if (item.parentNode === menuList) list.insertBefore(item, menu);
      });
      menuList.remove();
      if (!existingMenu) menu.remove();
    });

    updateNavigation();
    return cleanup;
  }

  // Error summary, as in the NHS.UK frontend. A summary marked data-module="nhsw-error-summary"
  // takes focus when the page loads with errors, so keyboard and screen reader users are told
  // straight away (add data-disable-auto-focus="true" to switch that off). A link in any summary
  // focuses the field it points at, scrolling the field's label or legend into view.
  function legendOrLabelFor(input) {
    var fieldset = input.closest('fieldset');
    var legend = fieldset && fieldset.getElementsByTagName('legend')[0];
    if (legend) {
      if (input instanceof HTMLInputElement && (input.type === 'checkbox' || input.type === 'radio')) {
        return legend;
      }
      var rect = input.getBoundingClientRect();
      if (rect.height && window.innerHeight) {
        var inputBottom = rect.top + rect.height;
        if (inputBottom - legend.getBoundingClientRect().top < window.innerHeight / 2) return legend;
      }
    }
    var id = input.getAttribute('id');
    return (id && document.querySelector('label[for="' + id + '"]')) || input.closest('label');
  }

  function initErrorSummary(summary) {
    var cleanup = createCleanup();
    if (
      summary.getAttribute('data-module') === 'nhsw-error-summary' &&
      summary.getAttribute('data-disable-auto-focus') !== 'true'
    ) {
      cleanup.attribute(summary, 'tabindex');
      if (!summary.hasAttribute('tabindex')) summary.setAttribute('tabindex', '-1');
      summary.focus();
    }

    cleanup.listen(summary, 'click', function (event) {
      var link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || !summary.contains(link) || !link.hash) return;
      var input = document.getElementById(link.hash.replace('#', ''));
      var anchor = input && legendOrLabelFor(input);
      if (!anchor) return;
      anchor.scrollIntoView();
      input.focus({ preventScroll: true });
      event.preventDefault();
    });
    return cleanup;
  }

  // Prevent double clicks, as in the NHS.UK frontend. A button or button-styled link marked
  // data-prevent-double-click="true" ignores any further click for a second after one gets through,
  // so a form is not sent twice. Each button keeps its own timer.
  var DOUBLE_CLICK_MS = 1000;
  var recentlyClicked = new WeakSet();

  function preventDoubleClick(event) {
    var button = event.target instanceof Element ? event.target.closest('[data-prevent-double-click="true"]') : null;
    if (!button) return;
    if (recentlyClicked.has(button)) {
      event.preventDefault();
      return;
    }
    recentlyClicked.add(button);
    setTimeout(function () {
      recentlyClicked.delete(button);
    }, DOUBLE_CLICK_MS);
  }

  var COPIED_MS = 2000;

  function selectText(node) {
    var selection = window.getSelection && window.getSelection();
    if (!selection || !document.createRange) return;
    var range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function copyBySelection(text, returnFocusTo) {
    var field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.top = '0';
    field.style.left = '-9999px';
    document.body.appendChild(field);
    field.select();
    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(field);
    if (returnFocusTo) returnFocusTo.focus();
    return copied;
  }

  function copyText(text, returnFocusTo) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return copyBySelection(text, returnFocusTo);
        }
      );
    }
    return Promise.resolve(copyBySelection(text, returnFocusTo));
  }

  function initCopyCode(button) {
    var container = button.closest('.nhsw-code-example');
    var code = container && container.querySelector('code');
    if (!code) return null;

    var status = container.querySelector('[data-nhsw-copy-status]');
    var cleanup = createCleanup();
    var timer = null;
    var destroyed = false;

    cleanup.attribute(button, 'hidden');
    cleanup.content(button);
    if (status) cleanup.content(status);
    button.removeAttribute('hidden');
    var label = button.textContent;

    function announce(message) {
      if (status) status.textContent = message;
    }

    function show(buttonText, message) {
      clearTimeout(timer);
      button.textContent = buttonText;
      announce(message);
      timer = setTimeout(function () {
        button.textContent = label;
        announce('');
      }, COPIED_MS);
    }

    cleanup.listen(button, 'click', function () {
      copyText(code.textContent, button).then(function (copied) {
        if (destroyed) return;
        if (copied) {
          show(
            readText(button, 'data-nhsw-copy-done', 'Copied!'),
            readText(button, 'data-nhsw-copy-done-status', 'Code copied')
          );
        } else {
          selectText(code);
          show(label, readText(button, 'data-nhsw-copy-failed', 'Could not copy. The code is selected, so you can copy it yourself.'));
        }
      });
    });

    cleanup.add(function () {
      destroyed = true;
      clearTimeout(timer);
    });
    return cleanup;
  }

  var AUTOCOMPLETE_ANNOUNCE_MS = 500;
  var AUTOCOMPLETE_SPINNER_MS = 500;
  var AUTOCOMPLETE_TIMEOUT_MS = 10000;
  var AUTOCOMPLETE_VISIBLE_OPTIONS = 5;

  // Options whose text contains the query anywhere, ignoring case. Best matches
  // first: text that starts with it, then a later word that starts with it, then
  // the rest. Each group in alphabetical order. secondaryText is not searched.
  function autocompleteMatches(options, query) {
    var q = query.toLowerCase();
    var groups = [[], [], []];
    options.forEach(function (option) {
      var text = String(option.text).toLowerCase();
      var at = text.indexOf(q);
      if (at < 0) return;
      var rank = 2;
      while (at >= 0) {
        if (at === 0) {
          rank = 0;
          break;
        }
        if (/[\s-]/.test(text.charAt(at - 1))) rank = 1;
        at = text.indexOf(q, at + 1);
      }
      groups[rank].push(option);
    });
    function byText(a, b) {
      return String(a.text).localeCompare(String(b.text)) || String(a.secondaryText || '').localeCompare(String(b.secondaryText || ''));
    }
    return groups[0].sort(byText).concat(groups[1].sort(byText), groups[2].sort(byText));
  }

  function autocompleteOptions(list) {
    if (!Array.isArray(list)) return null;
    return list.filter(function (option) {
      return option && option.text !== undefined && option.text !== null && option.value !== undefined && option.value !== null;
    });
  }

  function initAutocomplete(group) {
    var input = group.querySelector('.nhsw-autocomplete__input');
    var listbox = group.querySelector('.nhsw-autocomplete__listbox');
    var status = group.querySelector('.nhsw-autocomplete__status');
    var valueField = group.querySelector('.nhsw-autocomplete__value');
    var live = group.querySelector('.nhsw-autocomplete__live');
    var instructions = group.querySelector('.nhsw-autocomplete__instructions');
    var optionsScript = group.querySelector('.nhsw-autocomplete__options');
    var sourceUrl = group.getAttribute('data-source-url');
    var sourceName = group.getAttribute('data-source');
    if (!input || !listbox || !status || !valueField || !live || !listbox.id) return null;
    if (!optionsScript && !sourceUrl && !sourceName) return null;

    var options = [];
    if (optionsScript) {
      try {
        options = autocompleteOptions(JSON.parse(optionsScript.textContent));
      } catch (error) {
        options = null;
      }
      if (!options) return null;
    }

    var minLength = parseInt(group.getAttribute('data-min-length'), 10);
    if (isNaN(minLength) || minLength < 1) minLength = 1;
    var searchDelay = parseInt(group.getAttribute('data-search-delay'), 10);
    if (isNaN(searchDelay) || searchDelay < 0) searchDelay = 0;

    var cleanup = createCleanup();
    var results = [];
    var active = -1;
    var sequence = 0;
    var destroyed = false;
    var searchTimer = null;
    var announceTimer = null;
    var liveTimer = null;
    var spinnerTimer = null;

    ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'aria-activedescendant', 'aria-describedby'].forEach(function (name) {
      cleanup.attribute(input, name);
    });
    cleanup.attribute(valueField, 'disabled');
    cleanup.attribute(listbox, 'hidden');
    cleanup.attribute(listbox, 'style');
    cleanup.attribute(status, 'hidden');
    cleanup.add(function () {
      destroyed = true;
      clearTimeout(searchTimer);
      clearTimeout(announceTimer);
      clearTimeout(liveTimer);
      clearTimeout(spinnerTimer);
      listbox.textContent = '';
      status.textContent = '';
      live.textContent = '';
    });

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', listbox.id);
    if (instructions && instructions.id) {
      var describedBy = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
      if (describedBy.indexOf(instructions.id) < 0) describedBy.push(instructions.id);
      input.setAttribute('aria-describedby', describedBy.join(' '));
    }
    valueField.disabled = false;

    function text(name, fallback) {
      return readText(group, 'data-nhsw-autocomplete-' + name, fallback);
    }

    function announce(message) {
      clearTimeout(announceTimer);
      clearTimeout(liveTimer);
      live.textContent = '';
      liveTimer = setTimeout(function () {
        live.textContent = message;
      }, 50);
    }

    function announceLater(message) {
      clearTimeout(announceTimer);
      announceTimer = setTimeout(function () {
        announce(message);
      }, AUTOCOMPLETE_ANNOUNCE_MS);
    }

    function setActive(index) {
      var items = listbox.children;
      for (var i = 0; i < items.length; i++) items[i].setAttribute('aria-selected', i === index ? 'true' : 'false');
      active = index;
      if (index < 0 || !items[index]) {
        active = -1;
        input.removeAttribute('aria-activedescendant');
        return;
      }
      var item = items[index];
      input.setAttribute('aria-activedescendant', item.id);
      if (item.offsetTop < listbox.scrollTop) {
        listbox.scrollTop = item.offsetTop;
      } else if (item.offsetTop + item.offsetHeight > listbox.scrollTop + listbox.clientHeight) {
        listbox.scrollTop = item.offsetTop + item.offsetHeight - listbox.clientHeight;
      }
    }

    function openList() {
      status.hidden = true;
      listbox.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      var items = listbox.children;
      var height = 0;
      for (var i = 0; i < Math.min(AUTOCOMPLETE_VISIBLE_OPTIONS, items.length); i++) height += items[i].offsetHeight;
      var border = listbox.offsetHeight - listbox.clientHeight;
      if (height) listbox.style.maxHeight = Math.min(height + border, Math.round(window.innerHeight / 2)) + 'px';
    }

    function closeList() {
      listbox.hidden = true;
      status.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
    }

    function message(content) {
      var paragraph = document.createElement('p');
      paragraph.className = 'nhsw-autocomplete__message';
      if (content) paragraph.appendChild(content);
      return paragraph;
    }

    function showStatus(kind) {
      listbox.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
      status.textContent = '';
      if (kind === 'none') {
        status.appendChild(message(document.createTextNode(text('no-results', 'No results found'))));
      } else if (kind === 'loading') {
        var paragraph = message();
        var spinner = document.createElement('span');
        spinner.className = 'nhsw-autocomplete__spinner';
        spinner.setAttribute('aria-hidden', 'true');
        paragraph.appendChild(spinner);
        paragraph.appendChild(document.createTextNode(text('loading', 'Searching')));
        status.appendChild(paragraph);
      } else {
        var warning = document.createElement('div');
        warning.className = 'nhsw-warning-text';
        var icon = document.createElement('span');
        icon.className = 'nhsw-warning-text__icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = '!';
        var strong = document.createElement('strong');
        strong.className = 'nhsw-warning-text__text';
        strong.textContent = text('failed', 'The search is not working at the moment.');
        warning.appendChild(icon);
        warning.appendChild(strong);
        var retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'nhsw-button nhsw-button--link nhsw-autocomplete__retry';
        retry.textContent = text('retry', 'Try again');
        status.appendChild(warning);
        status.appendChild(retry);
      }
      status.hidden = false;
    }

    function render(list) {
      results = list;
      clearTimeout(spinnerTimer);
      listbox.textContent = '';
      if (!list.length) {
        showStatus('none');
        announceLater(text('no-results', 'No results found'));
        return;
      }
      list.forEach(function (option, index) {
        var item = document.createElement('li');
        item.className = 'nhsw-autocomplete__option';
        item.id = listbox.id + '-' + index;
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', 'false');
        item.setAttribute('aria-posinset', String(index + 1));
        item.setAttribute('aria-setsize', String(list.length));
        var main = document.createElement('span');
        main.className = 'nhsw-autocomplete__option-text';
        main.textContent = option.text;
        item.appendChild(main);
        if (option.secondaryText) {
          var pause = document.createElement('span');
          pause.className = 'nhsw-visually-hidden';
          pause.textContent = ', ';
          var secondary = document.createElement('span');
          secondary.className = 'nhsw-autocomplete__option-secondary';
          secondary.textContent = option.secondaryText;
          item.appendChild(pause);
          item.appendChild(secondary);
        }
        listbox.appendChild(item);
      });
      listbox.style.maxHeight = '';
      listbox.scrollTop = 0;
      setActive(-1);
      openList();
      announceLater(pluralText(group, 'data-nhsw-autocomplete-results', list.length, {
        one: '1 result is available.',
        other: '{count} results are available.'
      }));
    }

    function choose(index) {
      var option = results[index];
      if (!option) return;
      input.value = option.text;
      valueField.value = option.value;
      closeList();
      announce(fill(text('selected', '{name} selected.'), { name: option.text }));
    }

    function search(query) {
      var mine = ++sequence;
      if (!sourceUrl && !sourceName) {
        render(autocompleteMatches(options, query));
        return;
      }
      var finished = false;
      var timeout = setTimeout(function () {
        done(null, new Error('timeout'));
      }, AUTOCOMPLETE_TIMEOUT_MS);
      clearTimeout(spinnerTimer);
      spinnerTimer = setTimeout(function () {
        if (mine !== sequence || destroyed) return;
        showStatus('loading');
        announce(text('loading', 'Searching'));
      }, AUTOCOMPLETE_SPINNER_MS);

      function done(list, error) {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        if (mine !== sequence || destroyed) return; // a late reply for older text is ignored
        clearTimeout(spinnerTimer);
        var valid = error ? null : autocompleteOptions(list);
        if (!valid) {
          showStatus('failed');
          announce(text('failed', 'The search is not working at the moment.') + ' ' + text('retry', 'Try again'));
          return;
        }
        render(valid);
      }

      try {
        if (sourceName) {
          var source = window[sourceName];
          if (typeof source !== 'function') throw new Error('No autocomplete source called ' + sourceName);
          source(query, done);
        } else {
          if (typeof fetch !== 'function') throw new Error('fetch is not available');
          var url = sourceUrl + (sourceUrl.indexOf('?') < 0 ? '?' : '&') + 'q=' + encodeURIComponent(query);
          fetch(url, { headers: { Accept: 'application/json' } })
            .then(function (response) {
              if (!response.ok) throw new Error('Search failed: ' + response.status);
              return response.json();
            })
            .then(function (list) {
              done(list);
            }, function (error) {
              done(null, error);
            });
        }
      } catch (error) {
        done(null, error);
      }
    }

    function update() {
      clearTimeout(searchTimer);
      clearTimeout(announceTimer);
      var query = input.value.replace(/^\s+/, '');
      if (query.length < minLength) {
        sequence++;
        clearTimeout(spinnerTimer);
        results = [];
        closeList();
        return;
      }
      if (searchDelay) {
        searchTimer = setTimeout(function () {
          search(query);
        }, searchDelay);
      } else {
        search(query);
      }
    }

    cleanup.listen(input, 'input', function () {
      if (valueField.value) valueField.value = ''; // editing clears the old choice at once
      update();
    });

    cleanup.listen(input, 'keydown', function (event) {
      var open = !listbox.hidden;
      if (event.key === 'ArrowDown') {
        if (!results.length || input.value.replace(/^\s+/, '').length < minLength) return;
        event.preventDefault();
        if (!open) openList();
        setActive(Math.min(active + 1, results.length - 1));
      } else if (event.key === 'ArrowUp') {
        if (!open) return;
        event.preventDefault();
        setActive(active > 0 ? active - 1 : -1);
      } else if (event.key === 'Enter') {
        if (open && active >= 0) {
          event.preventDefault();
          choose(active);
        }
      } else if (event.key === 'Escape') {
        if (open || !status.hidden) {
          event.preventDefault();
          closeList();
        }
      }
    });

    cleanup.listen(group, 'focusout', function (event) {
      if (!event.relatedTarget || !group.contains(event.relatedTarget)) closeList();
    });

    cleanup.listen(listbox, 'mousedown', function (event) {
      event.preventDefault();
      var item = event.target.closest('.nhsw-autocomplete__option');
      if (item) choose(Array.prototype.indexOf.call(listbox.children, item));
    });

    cleanup.listen(listbox, 'mouseover', function (event) {
      var item = event.target.closest('.nhsw-autocomplete__option');
      if (!item) return;
      var index = Array.prototype.indexOf.call(listbox.children, item);
      if (index !== active) setActive(index);
    });

    cleanup.listen(status, 'mousedown', function (event) {
      if (!event.target.closest('button')) event.preventDefault();
    });

    cleanup.listen(status, 'click', function (event) {
      if (!event.target.closest('.nhsw-autocomplete__retry')) return;
      input.focus();
      update();
    });

    return cleanup;
  }

  // Filter panel (nhswFilter, data-module="nhsw-filter"). The macro renders the toggle with
  // `hidden` and the panel shown, so without JavaScript the panel is always open. Starting shows
  // the toggle, hides the plain-text title and closes the panel unless the service set
  // data-open="true" or the panel holds an error. Closing resets the form, so choices that were not
  // applied are discarded. The script writes no text: every string is in the macro's markup.
  //
  // Focus goes to the toggle, so screen reader users hear what is now applied:
  // - after a reload whose address ends in #{id} (apply, remove a chip, clear), once per page load;
  // - in a single-page app, when the markup has data-focus-toggle="true", once per element;
  // - after destroy then initAll replaced a filter while focus was inside it, if focus has fallen to
  //   the page body.
  // An error summary on the page always keeps focus.
  var filterPageLoad = false;
  var filterFocused = new WeakSet();
  var filterRestoreToggleId = null;

  function nextFrame(callback) {
    return window.requestAnimationFrame ? window.requestAnimationFrame(callback) : setTimeout(callback, 16);
  }

  function cancelFrame(id) {
    if (window.cancelAnimationFrame) window.cancelAnimationFrame(id);
    clearTimeout(id);
  }

  function initFilter(root) {
    var toggle = root.querySelector('.nhsw-filter__toggle');
    var panel = root.querySelector('.nhsw-filter__panel');
    if (!toggle || !panel) return null;
    var title = root.querySelector('.nhsw-filter__title');
    var form = panel.querySelector('form');
    var cleanup = createCleanup();

    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    }

    cleanup.listen(toggle, 'click', function () {
      var open = toggle.getAttribute('aria-expanded') !== 'true';
      if (!open && form) {
        form.reset();
        // Put conditional reveals back in step with the reset radios and checkboxes.
        Array.prototype.forEach.call(form.querySelectorAll('[data-aria-controls]'), function (input) {
          input.dispatchEvent(new Event('change'));
        });
      }
      setOpen(open);
    });

    var reason = null;
    if (filterPageLoad && window.location.hash === '#' + root.id) {
      reason = 'reload';
    } else if (root.getAttribute('data-focus-toggle') === 'true' && !filterFocused.has(root)) {
      reason = 'requested';
    } else if (filterRestoreToggleId && filterRestoreToggleId === toggle.id) {
      reason = 'restore';
    }

    if (reason) {
      var frame = null;
      var focusToggle = function () {
        frame = nextFrame(function () {
          frame = nextFrame(function () {
            frame = null;
            var summary = document.querySelector('.nhsw-error-summary');
            if (summary) {
              // The summary keeps focus. After a reload the browser's scroll to the fragment moves it
              // off screen and can take focus from it, so bring it back and give focus back to it.
              if (reason === 'reload') {
                summary.scrollIntoView();
                var active = document.activeElement;
                if ((!active || active === document.body) && summary.getAttribute('tabindex') !== null) {
                  summary.focus({ preventScroll: true });
                }
              }
              return;
            }
            var current = document.activeElement;
            if (reason === 'restore' && current && current !== document.body) return;
            if (reason === 'requested') filterFocused.add(root);
            toggle.focus({ preventScroll: reason === 'reload' });
          });
        });
      };
      cleanup.add(function () {
        if (frame === null) return;
        cancelFrame(frame);
        frame = null;
        // Stopped before focus was restored (React starts effects twice): try again next time.
        if (reason === 'restore') filterRestoreToggleId = toggle.id;
      });
      // After a reload, wait for the browser's own scroll to the fragment.
      if (reason === 'reload' && document.readyState !== 'complete') {
        cleanup.listen(window, 'load', focusToggle);
      } else {
        focusToggle();
      }
    }

    // Changed last, so a script error leaves the no-JavaScript state.
    cleanup.attribute(toggle, 'hidden');
    cleanup.attribute(toggle, 'aria-expanded');
    cleanup.attribute(panel, 'hidden');
    if (title) cleanup.attribute(title, 'hidden');
    toggle.hidden = false;
    if (title) title.hidden = true;
    setOpen(root.getAttribute('data-open') === 'true' || !!panel.querySelector('.nhsw-form-group--error'));

    // Runs first on destroy: remember the toggle if focus was inside this filter, so the next
    // initAll can put focus back on the new toggle with the same id.
    cleanup.add(function () {
      if (toggle.id && root.contains(document.activeElement)) filterRestoreToggleId = toggle.id;
    });
    return cleanup;
  }

  var BEHAVIOURS = [
    { selector: '[data-max-length]', init: initCharacterCount },
    { selector: '[data-aria-controls]', init: initConditional },
    { selector: '[data-checkbox-exclusive]', init: initExclusiveCheckbox },
    { selector: '[data-nhsw-timeout-countdown]', init: initTimeoutCountdown },
    { selector: '.nhsw-expander__button', init: initExpander },
    { selector: '.nhsw-file-upload__input', init: initFileUpload },
    { selector: '.nhsw-tabs', init: initTabs },
    { selector: '.nhsw-site-header__nav', init: initSiteNavigation },
    { selector: '.nhsw-error-summary', init: initErrorSummary },
    { selector: '[data-nhsw-copy-code]', init: initCopyCode },
    { selector: '[data-module="nhsw-autocomplete"]', init: initAutocomplete },
    { selector: '[data-module="nhsw-filter"]', init: initFilter }
  ];

  var active = new Map();

  function initAll(scope) {
    if (scope === null) return;
    var root = scope || document;
    BEHAVIOURS.forEach(function (behaviour) {
      findAll(root, behaviour.selector).forEach(function (element) {
        var started = active.get(element) || new Map();
        if (started.has(behaviour)) return;
        var cleanup = behaviour.init(element);
        if (!cleanup) return;
        started.set(behaviour, cleanup);
        active.set(element, started);
      });
    });
    // A filter's focus record from the last destroy lasts for one initAll only.
    filterRestoreToggleId = null;
  }

  function destroy(scope) {
    if (scope === null) return;
    active.forEach(function (started, element) {
      if (scope && scope !== document && !scope.contains(element)) return;
      started.forEach(function (cleanup) {
        cleanup.run();
      });
      active.delete(element);
    });
  }

  var api = { initAll: initAll, destroy: destroy };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  window.NhswBehaviours = api;
  filterPageLoad = true;
  initAll();
  filterPageLoad = false;
  document.addEventListener('click', preventDoubleClick);
}());
