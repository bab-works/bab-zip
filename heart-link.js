import { heartHandoffPayload } from './heart-export.js';

const DIGGING_ORIGIN = 'https://digging-me.vercel.app';
const READY = 'DIGGING_HEART_LINK_READY';
const REQUEST = 'DIGGING_HEART_LINK_REQUEST';
const DATA = 'DIGGING_HEART_LINK_DATA';
const ERROR = 'DIGGING_HEART_LINK_ERROR';

export function setupHeartLink({ canConsent, readOwnLists }) {
  const nonce = /^#digging_connect=([a-f0-9]{32})$/.exec(location.hash)?.[1];
  const opener = window.opener;
  if (!nonce || !opener || opener.closed) return;
  const dialog = document.getElementById('heartDiggingConsent');
  const allow = document.getElementById('heartDiggingAllow');
  const cancel = document.getElementById('heartDiggingCancel');
  const status = document.getElementById('heartDiggingMsg');
  if (!dialog || !allow || !cancel || !status) return;

  let requested = false, done = false, reading = false;
  const announce = (type, payload = {}) => {
    if (opener.closed) return;
    opener.postMessage({ type, nonce, ...payload }, DIGGING_ORIGIN);
  };
  function finish(code) {
    if (done) return;
    done = true;
    clearInterval(poll);
    clearTimeout(expire);
    window.removeEventListener('message', onMessage);
    window.removeEventListener('pagehide', dispose);
    if (code && requested) announce(ERROR, { code });
    if (dialog.open) dialog.close();
  }
  function dispose() { finish(); }
  function showConsent() {
    if (done || !requested || dialog.open || !canConsent() || document.querySelector('dialog[open]')) return;
    dialog.showModal();
  }
  function onMessage(event) {
    if (done || requested || event.origin !== DIGGING_ORIGIN || event.source !== opener ||
      event.data?.type !== REQUEST || event.data.nonce !== nonce) return;
    requested = true;
    showConsent();
  }

  const poll = setInterval(() => {
    if (opener.closed) finish();
    else showConsent();
  }, 250);
  const expire = setTimeout(() => finish('expired'), 3 * 60 * 1000);
  window.addEventListener('message', onMessage);
  window.addEventListener('pagehide', dispose, { once: true });
  cancel.onclick = () => finish('cancelled');
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    finish('cancelled');
  });
  allow.onclick = async (event) => {
    if (!event.isTrusted || done || reading || !requested || !dialog.open || !canConsent()) return;
    reading = true;
    allow.disabled = true;
    status.textContent = '내 취미 기록을 확인하고 있어요…';
    try {
      const lists = await readOwnLists();
      if (done || !dialog.open) return;
      if (!canConsent()) { finish('unavailable'); return; }
      const payload = heartHandoffPayload(lists);
      if (payload.code) { finish(payload.code); return; }
      announce(DATA, { file: payload.file });
      finish();
    } catch {
      finish('unavailable');
    }
  };
  announce(READY);
}
