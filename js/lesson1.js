// Lesson 1: hashing and the avalanche effect
// hashes two inputs live as you type (highlights the hex characters that differ)
// counts how many of the 256 bits flipped between the two hashes

(() => {

  // grab the HTML elements by their id
  const hashA = document.getElementById('hashA');       // input box A
  const hashB = document.getElementById('hashB');       // input box B
  const outA = document.getElementById('outA');         // where hash A shows
  const outB = document.getElementById('outB');         // where hash B shows
  const flipText = document.getElementById('flipText'); // "X of 256 bits..."
  const flipBar = document.getElementById('flipBar');   // the progress bar

  // counter makes sure we only display the result of the most recent hash calculation
  let latest = 0;

  // countBits(byte) ounts how many 1s are in a byte's binary form
  function countBits(byte) {
    let count = 0;
    while (byte) {            // keep going until byte is 0
      count += byte & 1;      // "& 1" checks the rightmost bit (1 or 0)
      byte >>= 1;             // shift right to look at the next bit
    }
    return count;
  }

  // showHash(el, hex, otherHex) displays a hash one character at a time
  // any character that is different from the other hash gets the "changed" CSS class (makes it yellow)
  function showHash(el, hex, otherHex) {
    el.textContent = '';  // clear out the old hash first
    for (let i = 0; i < hex.length; i++) {
      const span = document.createElement('span');
      // textContent (not innerHTML) so input is treated as plain text and can never run as code (XSS protection)
      span.textContent = hex[i];
      if (hex[i] !== otherHex[i]) span.className = 'changed';
      el.appendChild(span);
    }
  }

  // update() runs every time either input changes
  async function update() {
    const id = ++latest;  // this run's ticket number

    // hash both inputs (sha256 is in helpers.js)
    const a = await sha256(hashA.value);
    const b = await sha256(hashB.value);

    // if a newer update started while waiting, quit
    if (id !== latest) return;

    // convert to hex and display, highlighting differences
    const hexA = toHex(a);
    const hexB = toHex(b);
    showHash(outA, hexA, hexB);
    showHash(outB, hexB, hexA);

    // count flipped bits using XOR (^)
    // XOR gives a 1 wherever the two bits are different 
    let flipped = 0;
    for (let i = 0; i < a.length; i++) {
      flipped += countBits(a[i] ^ b[i]);
    }

    // turn bits into a percentage.
    const pct = (flipped / 256 * 100).toFixed(1);
    flipText.textContent = `${flipped} of 256 bits are different (${pct}%)`;
    flipBar.style.width = pct + '%';
  }

  // re-run update() whenever the user types in either box
  hashA.addEventListener('input', update);
  hashB.addEventListener('input', update);

  // run once when the page loads so the hashes show right away
  update();
})();