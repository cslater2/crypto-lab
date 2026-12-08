
// Web Worker: a script that runs in a background thread (separate from the page)
// Lesson 3 starts two of these at once (one per attacker) so they actually race side by side

// load files we need
importScripts('wordlist.js', 'helpers.js');

// onmessage runs when the page sends worker a job.
//   { mode: 'sha256', hash }                       for attacker 1
//   { mode: 'pbkdf2', hash, salt, iterations }     for attacker 2
// "hash" is the leaked hash we're trying to crack
// worker only has the leaked database entry
onmessage = async (e) => {
  const job = e.data;
  const total = WORDLIST.length;   // 1,000 guesses
  const start = performance.now(); // high-precision timer (in milliseconds)
  let lastReport = 0;              // when we last sent a progress update

  // try every password in the wordlist in order
  for (let i = 0; i < total; i++) {
    const guess = WORDLIST[i];

    // hash the guess the same way the website did
    // SHA-256: one fast hash
    // PBKDF2: same salt and iteration count as the leaked entry (the salt is stored next to the hash, so attackers have it)
    const hash = job.mode === 'sha256'
      ? await sha256(guess)
      : await pbkdf2(guess, job.salt, job.iterations);

    const now = performance.now();
    const seconds = (now - start) / 1000;  // convert ms to seconds

    // does guess's hash match leaked hash (cracked)
    if (bytesEqual(hash, job.hash)) {
      // postMessage sends data back to the page (lesson3.js)
      postMessage({ tried: i + 1, total, seconds, done: true, found: guess });
      return; 
    }

    // send a progress update about 10 times per second
    if (now - lastReport > 100) {
      lastReport = now;
      postMessage({ tried: i + 1, total, seconds, done: false });
    }
  }

  // got through the whole list without a match (password not in list)
  postMessage({ tried: total, total, seconds: (performance.now() - start) / 1000, done: true, found: null });
};