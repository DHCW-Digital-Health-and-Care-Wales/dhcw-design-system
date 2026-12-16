import { describe, it, expect, beforeEach } from 'vitest';
import { runScript } from '../support/load-script.js';

const KEY = 'nhsw_cookie_consent';
const GRANTED = ['consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }];
const BANNER = (id) => `
  <div data-module="nhsw-cookie-consent" data-clarity-id="${id}" hidden>
    <div data-cookie-prompt><button data-cookie-choice="accepted">Yes</button><button data-cookie-choice="rejected">No</button></div>
    <div data-cookie-confirmation hidden><p data-cookie-message tabindex="-1"></p><button data-cookie-hide>Hide</button></div>
  </div>`;

const start = (id = 'test-project') => {
  document.head.innerHTML = '<script></script>';
  document.body.innerHTML = BANNER(id);
  runScript('preview/assets/nhsw-cookie-consent.js');
};
const choose = (choice) => document.querySelector(`[data-cookie-choice="${choice}"]`).click();
const calls = () => (window.clarity ? window.clarity.q.map((args) => [...args]) : []);
const tags = () => document.querySelectorAll('script[src*="clarity.ms"]').length;

describe('Microsoft Clarity is told about the visitor\'s consent', () => {
  beforeEach(() => {
    localStorage.clear();
    delete window.clarity;
  });

  it('does not load Clarity before the visitor chooses, or if they reject', () => {
    start();
    expect(tags()).toBe(0);
    choose('rejected');
    expect(tags()).toBe(0);
    expect(calls()).toEqual([]);
  });

  it('sends consent for analytics, but not for advertising, when the visitor accepts', () => {
    start();
    choose('accepted');
    expect(tags()).toBe(1);
    expect(calls()).toEqual([GRANTED]);
  });

  it('sends it again on later pages', () => {
    localStorage.setItem(KEY, JSON.stringify({ choice: 'accepted', version: '1' }));
    start();
    expect(tags()).toBe(1);
    expect(calls()).toEqual([GRANTED]);
  });

  it('withdraws consent when the visitor changes their mind, and sends it again if they change back', () => {
    start();
    choose('accepted');
    choose('rejected');
    expect(calls()).toEqual([GRANTED, ['consent', false]]);
    choose('accepted');
    expect(tags()).toBe(1);
    expect(calls().at(-1)).toEqual(GRANTED);
  });

  it('does nothing without a project ID', () => {
    start('');
    choose('accepted');
    expect(tags()).toBe(0);
    expect(calls()).toEqual([]);
  });
});
