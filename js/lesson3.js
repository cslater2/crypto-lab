// Lesson 3: crack race between SHA-256 and PBKDF2
//
// 1. pretend to be a website: store the victim's password as a SHA-256 hash and as a PBKDF2 hash (leaked database)
// 2. pretend to be two attackers: each gets one leaked hash and runs a dictionary attack in its own background worker
// 3. show live progress and compare speeds
(() => {

  // grab HTML elements
  const target = document.getElementById('target');        // victim's password box
  const itersEl = document.getElementById('iters');        // iterations dropdown
  const summary = document.getElementById('raceSummary');  // comparison at the bottom

  let workers = []; // running workers
  let rates = {};   // guesses per second for each attacker

  // stopRace() kills any running workers (so old races don't keep running)
  function stopRace() {
    workers.forEach(w => w.terminate());
    workers = [];
  }

  // formatTime(sec) turns a number of seconds into readable text
  function formatTime(sec) {
    if (sec < 60) return sec.toFixed(1) + ' seconds';
    if (sec < 3600) return (sec / 60).toFixed(1) + ' minutes';
    if (sec < 86400) return (sec / 3600).toFixed(1) + ' hours';
    return (sec / 86400).toFixed(1) + ' days';
  }

  // updateSummary() uses each attacker's measured speed to estimate how long a real-sized attack (10 million passwords) would take
  function updateSummary() {
    // need a speed from both attackers
    if (!rates.sha256 || !rates.pbkdf2) return;

    const n = 10000000; // 10 million guesses
    // time = number of guesses / guesses per second
    summary.textContent =
      `At these speeds, trying a 10 million password list would take ` +
      `${formatTime(n / rates.sha256)} against SHA-256 but ` +
      `${formatTime(n / rates.pbkdf2)} against PBKDF2. ` +
      `PBKDF2 is about ${Math.round(rates.sha256 / rates.pbkdf2).toLocaleString()}x slower to attack.`;
  }

  // startAttacker(mode, job, bar, stats) starts one worker and wires up what happens when it reports back
  //   mode  = 'sha256' or 'pbkdf2'
  //   job   = the leaked info this attacker gets
  //   bar   = that attacker's progress bar
  //   stats = that attacker's stats text
  function startAttacker(mode, job, bar, stats) {
    // create a new background worker running crack-worker.js
    const w = new Worker('js/crack-worker.js');
    workers.push(w);

    // runs every time the worker sends a progress message
    w.onmessage = (e) => {
      const m = e.data; // { tried, total, seconds, done, found }

      // fill the progress bar based on how much of the list is done
      bar.style.width = (m.tried / m.total * 100) + '%';

      // speed = guesses / time
      const rate = m.seconds > 0 ? m.tried / m.seconds : 0;
      if (rate > 0) rates[mode] = rate;

      let line = `${m.tried} / ${m.total} guesses in ${m.seconds.toFixed(2)} s ` +
                 `(about ${Math.round(rate).toLocaleString()} guesses/sec)`;

      // if this attacker is finished say whether it cracked it
      if (m.done) {
        line += m.found ? `. CRACKED: "${m.found}"` : '. Not found in the wordlist.';
      }
      stats.textContent = line;
      updateSummary();
    };

    // send the job to the worker
    w.postMessage({ mode, ...job });
  }

  // "pick a random one" button: choose a password from the list 
  document.getElementById('randomBtn').addEventListener('click', () => {
    target.value = WORDLIST[Math.floor(Math.random() * WORDLIST.length)];
  });

  // stop button
  document.getElementById('stopBtn').addEventListener('click', stopRace);

  // start the race button 
  document.getElementById('raceBtn').addEventListener('click', async () => {
    stopRace();          // stop any race already running
    rates = {};          // reset speeds
    summary.textContent = '';

    const password = target.value;
    const iterations = Number(itersEl.value); // dropdown values are text, so convert to a number

    // 1: be the website 
    // store the password two ways
    // bad website: plain SHA-256, no salt
    const shaHash = await sha256(password);
    // good website: PBKDF2 with a random salt and lots of iterations
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const pbHash = await pbkdf2(password, salt, iterations);

    // show the "leaked database" (all an attacker would see)
    document.getElementById('leakSha').textContent = toHex(shaHash);
    document.getElementById('leakSalt').textContent = toHex(salt);
    document.getElementById('leakPb').textContent = toHex(pbHash);

    // 2: reset the race display 
    const shaBar = document.getElementById('shaBar');
    const pbBar = document.getElementById('pbBar');
    const shaStats = document.getElementById('shaStats');
    const pbStats = document.getElementById('pbStats');
    shaBar.style.width = '0';
    pbBar.style.width = '0';
    shaStats.textContent = 'Starting...';
    pbStats.textContent = 'Starting...';

    // 3: release the attackers!
    // each one only gets the leaked hash (plus salt/iterations for PBKDF2 (stored in the database too))
    // neither gets the actual password
    startAttacker('sha256', { hash: shaHash }, shaBar, shaStats);
    startAttacker('pbkdf2', { hash: pbHash, salt, iterations }, pbBar, pbStats);
  });
})();