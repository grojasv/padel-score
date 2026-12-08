// Local keyword recognition. Only spectral templates are saved by Settings.
(() => {
  'use strict';

  const teams = ['red', 'blue'];
  const playerCount = 4;
  const samplesPerPlayer = 2;
  const sampleCount = playerCount * samplesPerPlayer;
  const supported = () => !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode);
  // Four samples were enough for recordings made with Detector 2 in v0.20.0.
  const trained = (samples) => Array.isArray(samples) && (samples.length === 4 || samples.length === sampleCount) &&
    samples.every(KeywordSignal.validTemplate);
  const ready = (model) => teams.every((team) => trained(model?.[team]));

  const modules = new WeakMap();
  function capture(context, onSample, onError, { onFrame, acceptAudio } = {}) {
    let stream, source, node, closed = false;
    const detector = KeywordSignal.segmenter(onSample);
    function stop() {
      if (closed) return;
      closed = true;
      if (node) {
        node.port.onmessage = null;
        node.disconnect();
        node.port.close();
      }
      source?.disconnect();
      stream?.getTracks().forEach((track) => track.stop());
    }

    async function open() {
      try {
        // Request the stream immediately when called from a training or match button.
        stream = await navigator.mediaDevices.getUserMedia({ audio: {
          channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true,
        } });
        if (closed) { stream.getTracks().forEach((track) => track.stop()); return false; }
        if (!modules.has(context)) {
          modules.set(context, context.audioWorklet.addModule('keyword-mic.js').catch((error) => {
            modules.delete(context);
            throw error;
          }));
        }
        await modules.get(context);
        if (closed) return false;
        const lost = () => { if (!closed) { stop(); onError(new Error('audio-capture')); } };
        stream.getAudioTracks().forEach((track) => track.addEventListener('ended', lost));
        source = context.createMediaStreamSource(stream);
        node = new AudioWorkletNode(context, 'keyword-mic', { outputChannelCount: [1] });
        node.port.onmessage = ({ data }) => {
          onFrame?.();
          if (!acceptAudio || acceptAudio()) detector.push(data);
        };
        node.onprocessorerror = lost;
        // The worklet leaves its output silent. Connecting it keeps capture running.
        source.connect(node).connect(context.destination);
        return true;
      } catch (error) {
        if (!closed) {
          stop();
          // A synchronous capture failure should still reach the caller after it registers the session.
          queueMicrotask(() => onError(error));
        }
        return false;
      }
    }

    return { started: open(), stop, reset: detector.reset };
  }

  function listen(opts) {
    let held = opts.held, session, live = false, lastTeam, lastAt = 0, lastRejection = 0;
    let armed = false, inputTimer;
    const recognize = ready(opts.model) ? KeywordSignal.matcher(opts.model) : null;
    const labels = { es: ['rojo', 'verde'], ca: ['vermell', 'verd'], en: ['red', 'green'] };
    const rejected = { es: 'Sonido sin coincidencia', ca: 'So sense coincidència', en: 'Sound did not match' };
    let lang = opts.lang;
    const notify = (state) => opts.onState?.(state);
    function updateLive(next) {
      if (live !== next) { live = next; opts.onLive?.(live); }
      if (live) notify('listening');
    }

    function onSample(template) {
      if (!live || held || opts.isQuiet?.()) return;
      const { team, best, margin } = recognize(template);
      if (!team) {
        const now = Date.now();
        if (now - lastRejection >= 3000) {
          lastRejection = now;
          opts.onHeard?.({ text: `${rejected[lang] || rejected.es} · D2: ${best.toFixed(2)} / Δ ${margin.toFixed(2)}`, cmd: null, outcome: 'none' });
        }
        return;
      }
      const cmd = { cmd: 'point', team };
      const now = Date.now();
      const text = (labels[lang] || labels.es)[teams.indexOf(team)];
      if (team === lastTeam && now - lastAt < 1500) {
        opts.onHeard?.({ text, cmd, outcome: 'dup' });
        return;
      }
      lastAt = now;
      lastTeam = team;
      const outcome = opts.onCommand?.(cmd) || 'ok';
      opts.onHeard?.({ text, cmd, outcome });
    }

    function stopCapture() {
      clearTimeout(inputTimer);
      session?.stop();
      session = null;
      armed = false;
      updateLive(false);
    }

    function start() {
      if (session) return;
      if (!recognize) { notify('untrained'); return; }
      function waitForInput() {
        clearTimeout(inputTimer);
        inputTimer = setTimeout(() => {
          if (session !== current) return;
          stopCapture();
          opts.onTrace?.('D2: no mic frames');
          notify('error');
        }, 4000);
      }
      const current = capture(opts.context, onSample, (error) => {
        if (session !== current) return;
        stopCapture();
        const denied = ['NotAllowedError', 'SecurityError'].includes(error.name);
        opts.onTrace?.(error.name === 'Error' ? error.message : error.name);
        notify(denied ? 'denied' : 'error');
      }, {
        onFrame() {
          if (session !== current || armed) return;
          armed = true;
          clearTimeout(inputTimer);
          updateLive(!held);
        },
        acceptAudio: () => !held && !opts.isQuiet?.(),
      });
      session = current;
      current.started.then((ok) => {
        if (ok && session === current && !armed) waitForInput();
      });
    }

    notify('paused');
    start();
    return {
      pause() { held = true; session?.reset(); updateLive(false); notify('paused'); },
      resume() {
        if (opts.context && opts.context.state !== 'running') opts.context.resume().catch(() => {});
        if (!held) return;
        held = false;
        session?.reset();
        if (armed) updateLive(true);
      },
      retry() { stopCapture(); held = !!opts.isQuiet?.(); notify('paused'); start(); },
      stop() { stopCapture(); notify('off'); },
      setLang(value) { lang = value; },
    };
  }

  window.KeywordVoice = { supported, ready, trained, capture, listen, sampleCount, playerCount, samplesPerPlayer };
})();
