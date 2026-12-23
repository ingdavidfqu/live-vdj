const CHANNEL_NAME = 'live-vdj';

export function createSync({ onHello, onSnapshot, onPatch, onAudio } = {}) {
  if (typeof BroadcastChannel === 'undefined') {
    return {
      hello() {},
      snapshot() {},
      patch() {},
      audio() {},
      close() {},
    };
  }

  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event) => {
    const message = event.data;
    if (!message || typeof message !== 'object') return;
    if (message.type === 'hello') onHello?.();
    if (message.type === 'snapshot') onSnapshot?.(message.state);
    if (message.type === 'patch') onPatch?.(message.patch);
    if (message.type === 'audio') onAudio?.(message.audio);
  };

  return {
    hello() {
      channel.postMessage({ type: 'hello' });
    },
    snapshot(state) {
      channel.postMessage({ type: 'snapshot', state });
    },
    patch(patch) {
      channel.postMessage({ type: 'patch', patch });
    },
    audio(audio) {
      channel.postMessage({ type: 'audio', audio });
    },
    close() {
      channel.close();
    },
  };
}
