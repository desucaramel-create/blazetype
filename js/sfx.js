/**
 * sfx.js — BlazeType procedural sound effects (Web Audio API only).
 *
 * Zero external audio files: every sound is synthesized with oscillators.
 * The AudioContext is created only after a real user gesture (browser
 * autoplay rules) and only when sound is enabled. Default OFF, persisted
 * in localStorage. Every call is wrapped so a failure is always silent
 * and can never block or delay the UI.
 *
 * Exposes window.BlazeTypeSfx = { isEnabled, setEnabled, playSelect,
 * playSuper }.
 */
(function () {
  'use strict';

  var SFX_KEY = 'blazetype-sfx';
  var enabled = false;
  try {
    enabled = window.localStorage.getItem(SFX_KEY) === 'on';
  } catch (e) {
    enabled = false;
  }

  var ctx = null;
  var gestureSeen = false;

  function markGesture() {
    gestureSeen = true;
  }
  window.addEventListener('pointerdown', markGesture, { once: true });
  window.addEventListener('keydown', markGesture, { once: true });

  function ensureCtx() {
    if (!enabled || !gestureSeen) return null;
    try {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  /**
   * One short synthesized blip: oscillator + gain envelope.
   * freq — Hz, dur — seconds, type — oscillator type, gain — peak volume,
   * delay — seconds to wait before starting.
   */
  function tone(freq, dur, type, gain, delay) {
    var ac = ensureCtx();
    if (!ac) return;
    try {
      var t0 = ac.currentTime + (delay || 0);
      var osc = ac.createOscillator();
      var amp = ac.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(gain || 0.1, t0 + 0.008);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (e) {
      /* silent failure — sound must never break the UI */
    }
  }

  /** Short crisp tactile chime for a type selection. */
  function playSelect() {
    if (!enabled) return;
    tone(740, 0.07, 'triangle', 0.09, 0);
  }

  /** Brighter two-note chime for a 2x / 4x Super Effective result. */
  function playSuper() {
    if (!enabled) return;
    tone(880, 0.09, 'sine', 0.11, 0);
    tone(1318.5, 0.13, 'triangle', 0.1, 0.07);
  }

  function setEnabled(value) {
    enabled = !!value;
    try {
      window.localStorage.setItem(SFX_KEY, enabled ? 'on' : 'off');
    } catch (e) {
      /* storage unavailable — setting still applies for this visit */
    }
    if (!enabled && ctx) {
      try {
        ctx.close();
      } catch (e) {
        /* ignore */
      }
      ctx = null;
    }
  }

  window.BlazeTypeSfx = {
    isEnabled: function () {
      return enabled;
    },
    setEnabled: setEnabled,
    playSelect: playSelect,
    playSuper: playSuper,
  };
})();
