// reusable functions for lessons and crack worker

// crypto functions give back raw bytes
// toHex(bytes) turns each byte into 2 hex characters
function toHex(bytes) {
  // loop over every byte and convert it
  // toString(16) = convert to base 16 (hex)
  // padStart(2, '0') = make sure single digits get a leading 0
  // join('') = glue all the pieces into one string
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

// toBase64(bytes) shows bytes as text 
// base64 is shorter than hex (use for ciphertext)
function toBase64(bytes) {
  let s = '';
  // turn each byte into a character
  bytes.forEach(b => { s += String.fromCharCode(b); });
  // btoa() converts that to base64
  return btoa(s);
}

// sha256(text) hashes a string with SHA-256 and returns 32 bytes
async function sha256(text) {
  // computers hash bytes so TextEncoder turns the string into bytes (UTF-8 encoding)
  const data = new TextEncoder().encode(text);

  // crypto.subtle is the browser's built-in Web Crypto API
  // homemade crypto is almost always insecure
  const buf = await crypto.subtle.digest('SHA-256', data);

  // digest() returns an ArrayBuffer (a raw chunk of memory)
  // wrapping it in Uint8Array lets us read it byte by byte
  return new Uint8Array(buf);
}

// pbkdf2(password, salt, iterations) hashes the password over and over mixed with a salt
// slow on purpose so attackers can't guess passwords quickly
async function pbkdf2(password, salt, iterations) {
  // Web Crypto needs the password wrapped as a "key object" before PBKDF2 can use it
  // false = this key can't be exported back out
  // ['deriveBits'] = the only thing this key is allowed to do
  const baseKey = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);

  // run PBKDF2.
  // salt = random bytes so two people with the same password get different hashes
  // iterations = how many times to repeat the hashing
  // hash: 'SHA-256' = the hash function used inside PBKDF2
  // 256 = how many bits of output we want
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, baseKey, 256);

  return new Uint8Array(bits);
}

// bytesEqual(a, b) checks if two byte arrays are exactly the same. 
// crack worker uses this to check if guess's hash matches leaked one
function bytesEqual(a, b) {
  if (a.length !== b.length) return false;   // different lengths = can't match
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;         // one byte differs = no match
  }
  return true;                               // every byte matched
}