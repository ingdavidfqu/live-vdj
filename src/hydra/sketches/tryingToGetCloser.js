export default {
  id: 'trying-to-get-closer',
  name: 'Trying to get closer',
  kind: 'hydra',
  author: 'Ritchse',
  code: `// licensed with CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/
// trying to get closer
// by Ritchse
// instagram.com/ritchse

let pulse = 0
let phase = 0
let lastBeat = 0
const step = 1.7
update = () => {
  if (beat > lastBeat + 0.08) {
    pulse = 1
    phase = Math.PI / 2 - step
  } else {
    pulse *= 0.55
  }
  lastBeat = beat
  phase += step
}

osc(60,-0.015,0.3).diff(osc(60,0.08).rotate(Math.PI/2))
  .modulateScale(noise(3.5,0.25).modulateScale(osc(15).rotate(()=>Math.sin(time/2))),0.6)
  .color(1,0.5,0.4).contrast(1.4)
  .add(src(o0).modulate(o0, .04), .6)
  .invert().brightness(0.1).contrast(1.2)
  .modulateScale(osc(2),-0.2)
  .out(o0)
src(o0)
  .scrollX(() => Math.sin(phase) * pulse * 0.012)
  .scrollY(() => Math.sin(phase + 1.2) * pulse * 0.012)
  .scale(() => 1 + Math.sin(phase) * pulse * 0.008)
  .out(o1)
render(o1)
`,
};
