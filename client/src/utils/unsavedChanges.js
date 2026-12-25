/**
 * Asks "save before you leave?" for every form in the app, so that pages need no code of their own.
 *
 * - Every <form> is watched. An editor that is not a form gets data-unsaved, and its save button data-save.
 * - data-changed on a form means it holds something unsaved that is not in a field, such as a chosen file.
 * - data-untracked switches this off, for example for the login and the chat box.
 */
const AREA = 'form, [data-unsaved]';
const FIELDS = 'input:not([type=file], [type=button], [type=submit]), select, textarea';
const TABS = [
  '.subtab-bar button',
  '.pf-subtabs button',
  '.pf-progress-sections button',
  '.module-header .tab-pills button',
  '.db-table-list button',
  '.onboarding-list-item',
]
  .map((selector) => `${selector}:not(.active)`)
  .join(', ');

const saves = new EventTarget();
const areas = new Map(); // area -> { before: Map(field -> value), touched, saving }
let askUser = null;
let passing = false;

/** Called for every request that changes data: 'saving', then 'saved' or 'failed'. */
export function reportSave(state) {
  saves.dispatchEvent(new Event(state));
}

const isTick = (field) => field.type === 'checkbox' || field.type === 'radio';
const valueOf = (field) => (isTick(field) ? field.checked : field.value);
const pause = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

function areaOf(element) {
  if (!(element instanceof Element) || element.closest('[data-untracked]')) return null;
  return element.closest(AREA);
}

/** Remembers how the fields were before the person changes them. */
function remember(event) {
  const area = areaOf(event.target);
  if (!area) return;
  if (!areas.has(area)) areas.set(area, { before: new Map(), touched: false, saving: false });
  const { before } = areas.get(area);
  for (const field of area.querySelectorAll(FIELDS)) {
    if (!before.has(field) && areaOf(field) === area) before.set(field, valueOf(field));
  }
}

function changedFields(area) {
  const state = areas.get(area);
  if (!state?.touched) return [];
  return [...state.before].filter(([field, value]) => field.isConnected && valueOf(field) !== value);
}

function unsavedAreas(root = document) {
  for (const area of areas.keys()) if (!area.isConnected) areas.delete(area);
  const found = new Set(root.querySelectorAll('[data-changed]'));
  for (const area of areas.keys()) if (root.contains(area) && changedFields(area).length) found.add(area);
  return [...found];
}

/** For a save that does not come from the area's own save button. */
export function noteSaving(area) {
  if (areas.has(area)) areas.get(area).saving = true;
}

const saveButton = (area) => area.querySelector(area.matches('form') ? '[type=submit]' : '[data-save]');

/** The words of the form's own button, because for some forms saving means sending. */
export const saveLabel = (area) => saveButton(area)?.innerText.trim() || 'Save';
export const areaTitle = (area) =>
  area.dataset.unsaved || area.closest('.modal-box, .hrms-card')?.querySelector('h3')?.innerText.trim() || '';

/** 'saved', 'failed' (the page has already told why) or 'incomplete' (nothing was sent). */
export async function saveArea(area) {
  if (area.matches('form') && !area.reportValidity()) return 'incomplete';

  const result = new Promise((resolve) => {
    const wait = new AbortController();
    const finish = (state) => {
      wait.abort();
      resolve(state);
    };
    const notSent = setTimeout(() => finish('incomplete'), 1000);
    saves.addEventListener('saving', () => clearTimeout(notSent), { signal: wait.signal });
    for (const state of ['saved', 'failed']) saves.addEventListener(state, () => finish(state), { signal: wait.signal });
  });
  if (area.matches('form')) area.requestSubmit();
  else saveButton(area).click();

  const state = await result;
  await pause(50); // the page finishes its own work, such as closing the form
  return state;
}

/** Puts the old values back, because some pages keep the typed text after a change of tab. */
export async function discardArea(area) {
  await pause();
  for (const [field, value] of changedFields(area)) {
    if (isTick(field)) field.click();
    else {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value').set.call(field, value);
      field.dispatchEvent(new Event(field.matches('select') ? 'change' : 'input', { bubbles: true }));
    }
    await pause();
  }
  areas.delete(area);
}

/** Runs the action at once, or after the person has decided about unsaved changes. */
export function leaveSafely(action) {
  const unsaved = askUser ? unsavedAreas() : [];
  if (unsaved.length) askUser({ areas: unsaved, action });
  else action();
}

/** Tabs, and closing a popup with its cross or a click beside it. */
function onClick(event) {
  if (passing || !(event.target instanceof Element)) return;
  const { target } = event;

  const save = target.closest('[data-save]');
  if (save) noteSaving(save.closest('[data-unsaved]'));

  const cross = target.closest('.modal-head button');
  const popup = cross?.closest('.modal-backdrop') || (target.matches('.modal-backdrop') && target);
  const tab = !target.closest('.btn-danger-ghost') && target.closest(TABS);
  const control = cross || popup || tab;
  if (!control) return;

  const unsaved = unsavedAreas(popup || document);
  if (!unsaved.length) return;
  event.preventDefault();
  event.stopPropagation();
  askUser({
    areas: unsaved,
    action: () => {
      if (!control.isConnected) return;
      passing = true;
      control.click();
      passing = false;
    },
  });
}

/** Starts watching. `ask` receives { areas, action } when something is unsaved. Returns the function that stops it. */
export function watchUnsavedChanges(ask) {
  askUser = ask;
  const stop = new AbortController();
  const capture = { capture: true, signal: stop.signal };

  for (const type of ['focusin', 'pointerdown', 'keydown', 'beforeinput']) document.addEventListener(type, remember, capture);
  for (const type of ['input', 'change']) {
    document.addEventListener(type, (e) => areas.has(areaOf(e.target)) && (areas.get(areaOf(e.target)).touched = true), capture);
  }
  document.addEventListener('submit', (e) => noteSaving(e.target), capture);
  document.addEventListener('click', onClick, capture);

  saves.addEventListener('saved', () => {
    for (const [area, state] of areas) if (state.saving) areas.delete(area);
  }, { signal: stop.signal });
  saves.addEventListener('failed', () => {
    for (const state of areas.values()) state.saving = false;
  }, { signal: stop.signal });

  // Closing or reloading the browser tab: the browser shows its own question.
  window.addEventListener('beforeunload', (e) => unsavedAreas().length && e.preventDefault(), { signal: stop.signal });

  return () => {
    stop.abort();
    areas.clear();
    askUser = null;
  };
}
