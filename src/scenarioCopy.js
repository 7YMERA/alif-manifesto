/** Short one-line captions for the five "why widening fails" steps, played by scroll in the #stage-widen stage.
 *  (The long versions live in simulator.js, for the congestion game on play.html.) */
export const WIDEN_STEPS = [
  { key: 'base', tone: 'on', text: '<mark class="hl">Cars cause congestion. Not people.</mark> The jam and the 750 bus are stuck together: 18 km in 40 minutes.' },
  { key: 'widen', tone: 'bad', text: 'Knock down the shophouses and add lanes? <mark class="hl hl--red">The new lanes fill with new cars</mark>, and the shops are gone.' },
  { key: 'bypass2', tone: 'bad', text: 'Bypass 2 over the shops: <mark class="hl hl--red">the street empties and the shops lose their customers.</mark>' },
  { key: 'bypass3', tone: 'bad', text: 'Bypass 3: <mark class="hl hl--red">nobody wants to live, work or run a business here.</mark> The flyovers are still full.' },
  { key: 'rail', tone: 'good', text: 'Mass rail instead: <mark class="hl hl--green">streets flow, the shops stay open</mark>, and people get where they are going.' }
];
