// Play screen: events, timer, computer opponent, sounds.
import { gameApi } from './api.js';
import { renderNav } from './auth.js';
import { sound } from './sound.js';
import {
  $,
  setStats,
  showFeedback,
  clearFeedback,
  setLoading,
  showPuzzleImage,
  showPlaceholder,
} from './ui.js';

let puzzleActive = false;
let timerId = null;
let remaining = 0;

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

function paintTimer() {
  const el = $('#timer');
  if (!el) return;
  el.textContent = `${remaining}s`;
  el.classList.toggle('warn', remaining <= 10 && remaining > 5);
  el.classList.toggle('late', remaining <= 5);
}

function startTimer(seconds) {
  stopTimer();
  remaining = seconds;
  paintTimer();
  timerId = setInterval(async () => {
    remaining -= 1;
    paintTimer();
    if (remaining <= 0) {
      stopTimer();
      sound.timeout();
      await submitAnswer(true);
    }
  }, 1000);
}

function selectedDifficulty() {
  return $('#difficulty')?.dataset.value || 'medium';
}

function vsComputer() {
  return Boolean($('#vs-computer')?.checked);
}

async function beginAndLoad() {
  sound.unlock();
  sound.click();
  clearFeedback();
  setLoading(true);
  showPlaceholder();
  puzzleActive = false;
  stopTimer();
  try {
    await gameApi.begin(selectedDifficulty(), vsComputer());
    const data = await gameApi.newPuzzle();
    showPuzzleImage(data.question);
    setStats(data.stats);
    puzzleActive = true;
    $('#answer').value = '';
    $('#answer').focus();
    startTimer(data.timeLimitSec);
    showFeedback('info', `Puzzle ready · ${data.timeLimitSec}s · ${data.difficulty}`);
  } catch (error) {
    if (error.status === 401) location.href = '/pages/login.html';
    showFeedback('error', error.message || 'Could not load a puzzle.');
  } finally {
    setLoading(false);
  }
}

async function nextPuzzle() {
  sound.click();
  clearFeedback();
  setLoading(true);
  stopTimer();
  try {
    const data = await gameApi.newPuzzle();
    showPuzzleImage(data.question);
    setStats(data.stats);
    puzzleActive = true;
    $('#answer').value = '';
    $('#answer').focus();
    startTimer(data.timeLimitSec);
    showFeedback('info', 'New puzzle ready.');
  } catch (error) {
    showFeedback('error', error.message);
  } finally {
    setLoading(false);
  }
}

async function submitAnswer(timedOut = false, event) {
  event?.preventDefault();
  if (!puzzleActive) {
    showFeedback('error', 'Start a game first.');
    return;
  }
  const raw = $('#answer').value.trim();
  if (!timedOut && (raw === '' || !/^-?\d+$/.test(raw))) {
    showFeedback('error', 'Please enter a whole number.');
    return;
  }
  stopTimer();
  setLoading(true);
  puzzleActive = false;
  try {
    const data = await gameApi.submitAnswer(timedOut ? 0 : Number(raw), timedOut);
    setStats(data.stats);
    const bot = data.botCorrect == null ? '' : data.botCorrect ? ' Computer scored.' : ' Computer missed.';
    if (data.timedOut) showFeedback('error', `Time’s up. Solution ${data.solution}.${bot}`);
    else if (data.correct) {
      sound.correct();
      showFeedback('success', `Correct! +${data.pointsAwarded}.${bot}`);
    } else {
      sound.wrong();
      showFeedback('error', `Not quite. Solution ${data.solution}.${bot}`);
    }
  } catch (error) {
    showFeedback('error', error.message);
  } finally {
    setLoading(false);
  }
}

async function endGame() {
  sound.click();
  stopTimer();
  setLoading(true);
  try {
    const data = await gameApi.end();
    puzzleActive = false;
    showPlaceholder();
    setStats(data.summary);
    sound.complete();
    const reward = data.summary.dailyReward?.awarded
      ? ` Daily reward +${data.summary.dailyReward.coins} coins.`
      : '';
    showFeedback('info', `Game over — ${data.summary.score} points.${reward}`);
    loadDaily();
  } catch (error) {
    showFeedback('error', error.message);
  } finally {
    setLoading(false);
  }
}

async function loadDaily() {
  const box = $('#daily-status');
  if (!box) return;
  try {
    const data = await gameApi.daily();
    const d = data.daily;
    box.innerHTML = `<strong>${d.title}</strong><p class="hint">Reward: ${d.coins} coins · ${d.claimed ? 'Claimed today' : 'Not claimed yet'}</p>`;
  } catch {
    box.textContent = 'Could not load daily challenge.';
  }
}

function bindDifficulty() {
  document.querySelectorAll('[data-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-level]').forEach((el) => el.classList.remove('active'));
      btn.classList.add('active');
      $('#difficulty').dataset.value = btn.dataset.level;
    });
  });
}

async function init() {
  const user = await renderNav({ requireAuth: true });
  if (!user) return;
  bindDifficulty();
  $('#btn-new')?.addEventListener('click', beginAndLoad);
  $('#btn-next')?.addEventListener('click', nextPuzzle);
  $('#answer-form')?.addEventListener('submit', (event) => submitAnswer(false, event));
  $('#btn-end')?.addEventListener('click', endGame);
  document.addEventListener('click', () => sound.unlock(), { once: true });
  loadDaily();
}

document.addEventListener('DOMContentLoaded', init);
