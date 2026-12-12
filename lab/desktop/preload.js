// Мост приложения для компьютера. Игра узнаёт, что запущена на компьютере
// (window.LabDesktop): подсказки и руководство говорят о клавишах, а не о
// жестах. Голоса компьютера приходят тем же мостом LabTTS, что в приложении
// для Android: speak, stop, status, getVoices, setVoice, isSpeaking.
//
// Окно игры ничего не ждёт от главного процесса: состояние голосов (готовы
// ли, какие, почему нет) и то, говорит ли мост сейчас, хранятся здесь и
// обновляются сами — главный процесс присылает их, как только они меняются.
// Синхронный вопрос — один, при открытии окна. Прежде каждый такой вопрос
// останавливал игру, пока главный процесс не ответит, а он в это время мог
// читать настройки NVDA и JAWS с диска: при быстрых действиях игра подвисала.
const { contextBridge, ipcRenderer } = require('electron');

let tts = { state: 'init', voices: [], diag: '' };
try { tts = ipcRenderer.sendSync('lab-tts-info') || tts; } catch (_) { tts = { state: 'failed', voices: [], diag: '' }; }
let speakingId = null; // фраза, которую мост говорит сейчас (её конец придёт сам)
let endHandler = null, pendingEnd = null;

// Первую фразу отправляем сразу. При быстрой прокрутке отменяем ещё не
// отправленные пункты здесь, чтобы не забивать системный голос парами stop/speak.
let pendingSpeech = null, interruptedAt = -Infinity;
function stopSpeech() {
  if (speakingId !== null) {
    interruptedAt = performance.now();
    if (pendingSpeech !== null) clearTimeout(pendingSpeech);
    else ipcRenderer.send('lab-tts-stop');
  }
  pendingSpeech = null;
  speakingId = null;
  pendingEnd = null;
}

const log = m => ipcRenderer.send('lab-log', String(m));
const quit = () => ipcRenderer.send('lab-quit');

contextBridge.exposeInMainWorld('LabDesktop', {
  version: 'Альфа 7.0', platform: process.platform,
  exit: quit, log: log,
  // (2.2) окно без фокуса, а звук в фоне выключен — свернуть окно
  minimize: () => ipcRenderer.send('lab-minimize'),
  // (3.0) игра в фоне без звука — окну можно спать: Chromium редит таймеры и не рисует кадры
  bgThrottle: on => ipcRenderer.send('lab-bg-throttle', !!on),
  // Голоса компьютера: почему не видно голосов и повторная попытка.
  ttsDiag: () => String(tts.diag || ''),
  ttsRestart: () => ipcRenderer.invoke('lab-tts-restart')
});

contextBridge.exposeInMainWorld('LabTTS', {
  speak: (text, rate, volume, id) => {
    if (speakingId !== null) stopSpeech();
    const token = speakingId = String(id);
    pendingEnd = null;
    const send = () => {
      if (speakingId !== token) return;
      pendingSpeech = null;
      ipcRenderer.send('lab-tts-speak', String(text), Number(rate), Number(volume), token);
    };
    const delay = 75 - (performance.now() - interruptedAt);
    if (delay > 0) pendingSpeech = setTimeout(send, delay);
    else send();
  },
  stop: stopSpeech,
  onEnd: fn => {
    endHandler = fn;
    const ended = pendingEnd;
    pendingEnd = null;
    if (ended) endHandler(ended.kind, ended.id);
  },
  status: () => String(tts.state || 'failed'),
  isSpeaking: () => speakingId !== null,
  hasRussian: () => (tts.voices || []).some(v => /^ru/i.test(String(v.lang || ''))),
  getVoices: () => JSON.stringify(tts.voices || []),
  setVoice: name => ipcRenderer.send('lab-tts-voice', String(name || '')),
  vibrate: () => { },
  log: log,
  exitApp: quit
});

// Конец фразы (сказана, снята, сбой) — мост больше не говорит её.
ipcRenderer.on('lab-tts-end', (e, kind, id) => {
  id = String(id);
  if (id !== speakingId) return;
  speakingId = null;
  if (kind === 'cancel') return;
  if (endHandler) endHandler(kind, id);
  else pendingEnd = { kind, id };
});
// Голоса поднялись, появились или пропали (запустили или закрыли NVDA, JAWS,
// «Перечитать голоса») — игра берёт их на лету.
ipcRenderer.on('lab-tts-state', (e, s) => {
  if (s && typeof s === 'object') tts = s;
  const fire = () => { try { window.dispatchEvent(new Event('lab-tts-ready')); } catch (_) { } };
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', fire, { once: true }); else fire();
});
