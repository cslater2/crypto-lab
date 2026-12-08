// the "dictionary" for the dictionary attack in Lesson 3
// combine 50 common words with 20 common endings (like "123" or "!"). 50 x 20 = 1,000 guesses

const WORDLIST = (() => {

  // common base words people use in passwords
  const words = [
    'password', 'qwerty', 'dragon', 'monkey', 'letmein', 'football', 'baseball',
    'sunshine', 'princess', 'shadow', 'master', 'superman', 'batman', 'iloveyou',
    'welcome', 'admin', 'freedom', 'whatever', 'michael', 'jessica', 'ashley',
    'charlie', 'hunter', 'ranger', 'buster', 'soccer', 'hockey', 'killer', 'tigger',
    'pepper', 'ginger', 'cookie', 'summer', 'winter', 'flower', 'purple', 'orange',
    'banana', 'chocolate', 'starwars', 'pokemon', 'computer', 'internet', 'secret',
    'matrix', 'hello', 'angel', 'lovely', 'family', 'coffee'
  ];

  // common things people add to the end to "make it stronger"
  const endings = [
    '', '1', '12', '123', '1234', '!', '01', '2024', '2025', '2026',
    '69', '7', '99', '00', '11', '22', '@1', '#1', '!!', '321'
  ];

  const list = [];
  // uuter loop = endings, inner loop = words
  // list starts with all the plain words, then all words + "1", and so on
  for (const end of endings) {
    for (const word of words) {
      list.push(word + end);
    }
  }
  return list;
})();