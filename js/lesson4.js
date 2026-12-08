// Lesson 4: live proof the Content Security Policy works
// each button tries a XSS trick
// CSP meta tag in index.html blocks it (browser fires a "securitypolicyviolation" event / log it on the page)
(() => {
  const log = document.getElementById('cspLog'); // the list of results

  // addLog(text, cls) adds a line to the top of the log (cls 'good' = green)
  function addLog(text, cls) {
    const li = document.createElement('li');
    li.textContent = text;          // textContent never innerHTML
    if (cls) li.className = cls;
    log.prepend(li);               
  }

  // browser fires event every time the CSP blocks something
  // tells which rule blocked it
  document.addEventListener('securitypolicyviolation', (e) => {
    addLog(`BLOCKED by CSP rule "${e.violatedDirective}"`, 'good');
  });

  // attack 1: inject an inline <script> tag 
  // blocked by: script-src 'self' (only script files from this site run)
  document.getElementById('injScript').addEventListener('click', () => {
    addLog('Attempt: inject <script> that turns the page red...');
    const s = document.createElement('script');
    s.textContent = "document.body.style.background = 'red';";
    document.body.appendChild(s);  // without the CSP, the page would turn red
  });

  // attack 2: inject an image with an onerror handler
  // blocked by: script-src 'self' (inline event handlers count as inline scripts)
  document.getElementById('injHandler').addEventListener('click', () => {
    addLog('Attempt: inject <img src="x" onerror="alert(\'XSS\')">...');
    const img = document.createElement('img');
    img.setAttribute('onerror', "alert('XSS')");
    img.setAttribute('src', 'x');      // broken image, triggers onerror
    document.body.appendChild(img);
    setTimeout(() => img.remove(), 1000); // clean up after 1 second
  });

  // attack 3: inject an inline style
  // blocked by: style-src 'self' (only our CSS file is allowed)
  document.getElementById('injStyle').addEventListener('click', () => {
    addLog('Attempt: inject an element with an inline style...');
    const p = document.createElement('p');
    p.setAttribute('style', 'color: red; font-size: 5rem'); // would be huge red text
    p.textContent = 'HACKED';
    log.after(p);                       // you'll see plain "HACKED" with no styling
    setTimeout(() => p.remove(), 1000);
  });
})();