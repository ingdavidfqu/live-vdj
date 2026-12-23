function parseMessage(data) {
  if (!data || data.length < 3) return null;
  const status = data[0];
  const command = status & 0xf0;
  const channel = status & 0x0f;
  const number = data[1];
  const value = data[2];
  if (command === 0x90 && value > 0) return { type: 'note', channel, number, value };
  if (command === 0x80 || (command === 0x90 && value === 0)) {
    return { type: 'note', channel, number, value: 0 };
  }
  if (command === 0xb0) return { type: 'cc', channel, number, value };
  return null;
}

export async function createMidiEngine({ onDevices, onMessage }) {
  if (!navigator.requestMIDIAccess) {
    throw new Error('Este navegador no expone Web MIDI.');
  }
  const access = await navigator.requestMIDIAccess({ sysex: false });

  function bindInputs() {
    const devices = [];
    for (const input of access.inputs.values()) {
      devices.push(input.name || 'MIDI');
      input.onmidimessage = (event) => {
        const message = parseMessage(event.data);
        if (message) onMessage?.(message, input.name || 'MIDI');
      };
    }
    onDevices?.(devices);
  }

  access.onstatechange = bindInputs;
  bindInputs();
  return access;
}
