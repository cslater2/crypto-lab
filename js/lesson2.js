// Lesson 2: encryption vs. hashing, plus tamper detection

// flow:
//   passphrase + random salt --PBKDF2--> AES key
//   message + AES key + random IV --AES-GCM--> ciphertext + auth tag
(() => {

  // how many times PBKDF2 hashes the passphrase to make the key
  const ITERATIONS = 100000;

  // grab HTML elements 
  const msg = document.getElementById('encMsg');       // message to encrypt
  const encPass = document.getElementById('encPass');  // passphrase for encrypting
  const decPass = document.getElementById('decPass');  // passphrase for decrypting
  const saltEl = document.getElementById('encSalt');   // shows the salt
  const ivEl = document.getElementById('encIv');       // shows the IV
  const ctEl = document.getElementById('encCt');       // shows the ciphertext
  const result = document.getElementById('decResult'); // success/fail message

  // after encrypting, save the salt, IV, and ciphertext here
  // Decrypt and Tamper buttons can use them
  // null = nothing encrypted yet 
  let saved = null;

  // deriveKey(passphrase, salt) turns a human passphrase into a real 256-bit AES key
  async function deriveKey(passphrase, salt) {
    // wrap the passphrase bytes so Web Crypto can use them
    const baseKey = await crypto.subtle.importKey(
      'raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);

    // run PBKDF2 and output an AES-GCM key directly
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },  // we want a 256-bit AES-GCM key
      false,                             // key can't be exported
      ['encrypt', 'decrypt']             // what the key is allowed to do
    );
  }

  // setResult(text, cls) shows a message under the buttons
  // cls is 'good' (green)
  // 'bad' (red)
  // '' (normal color)
  function setResult(text, cls) {
    // textContent, not innerHTMLv (XSS protection)
    result.textContent = text;
    result.className = 'result ' + cls;
  }

  // display saved salt, IV, and ciphertext on the page
  function showSaved() {
    saltEl.textContent = toHex(saved.salt);
    ivEl.textContent = toHex(saved.iv);
    ctEl.textContent = toBase64(saved.ciphertext);
  }

  // encrypt button
  document.getElementById('encBtn').addEventListener('click', async () => {
    // salt: 16 random bytes that go into PBKDF2 
    // random so the same passphrase makes different keys
    const salt = crypto.getRandomValues(new Uint8Array(16));

    // initialization vector: 12 random bytes for AES-GCM 
    // salt and IV are new every time so encrypting the same message twice gives different ciphertext
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // make the key from the passphrase + salt
    const key = await deriveKey(encPass.value, salt);

    // encrypt
    // output is the ciphertext with a 16-byte authentication tag on the end
    const buf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv }, key, new TextEncoder().encode(msg.value));

    // save everything needed to decrypt later
    // not saving key or passphrase
    // salt and IV are safe to store in the open
    saved = { salt, iv, ciphertext: new Uint8Array(buf) };
    showSaved();
    setResult('Encrypted! The ciphertext includes a 16-byte authentication tag at the end.', '');
  });

  // decrypt button
  document.getElementById('decBtn').addEventListener('click', async () => {
    if (!saved) return setResult('Encrypt something first.', 'bad');

    try {
      // rebuild the key from the decrypt passphrase + the same salt
      // right passphrase = same key
      // wrong passphrase = different key
      const key = await deriveKey(decPass.value, saved.salt);

      // AES-GCM checks the authentication tag first
      // if key is wrong or ciphertext was changed decrypt() throws an error
      const buf = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: saved.iv }, key, saved.ciphertext);

      // turn bytes back into readable text
      setResult('Decrypted: ' + new TextDecoder().decode(buf), 'good');
    } catch {
      setResult('Decryption FAILED. Either the passphrase is wrong or the ciphertext was tampered with. AES-GCM refuses to return data it cannot verify.', 'bad');
    }
  });

  // tamber button
  // pretends to be an attacker who changes the encrypted data while it's being sent or stored
  document.getElementById('tamperBtn').addEventListener('click', () => {
    if (!saved) return setResult('Encrypt something first.', 'bad');

    // pick a random byte in the ciphertext
    const i = Math.floor(Math.random() * saved.ciphertext.length);

    // "^= 1" XORs the byte with 1, which flips its lowest bit (smallest possible change)
    saved.ciphertext[i] ^= 1;

    showSaved();
    setResult(`Flipped 1 bit in byte ${i} of the ciphertext. Now try decrypting.`, 'bad');
  });
})();