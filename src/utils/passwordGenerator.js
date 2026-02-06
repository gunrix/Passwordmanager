const WORDS = [
    "apple", "beach", "cloud", "dance", "eagle", "forest", "grape", "house", "island", "juice",
    "koala", "lemon", "mountain", "night", "ocean", "piano", "quartz", "river", "sunset", "tiger",
    "umbrella", "valley", "winter", "xylophone", "yacht", "zebra", "amber", "bright", "crystal", "desert",
    "energy", "flavor", "garden", "harvest", "indigo", "jungle", "kingdom", "lunar", "magic", "nature",
    "orbit", "planet", "quilt", "rocket", "silver", "theory", "unique", "velvet", "wisdom", "xenon"
];

const CHARS = {
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lower: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?"
};

export const generatePassword = (options = {}) => {
    const {
        length = 16,
        useUpper = true,
        useLower = true,
        useNumbers = true,
        useSymbols = true
    } = options;

    let charset = "";
    if (useUpper) charset += CHARS.upper;
    if (useLower) charset += CHARS.lower;
    if (useNumbers) charset += CHARS.numbers;
    if (useSymbols) charset += CHARS.symbols;

    if (!charset) charset = CHARS.lower;

    let password = "";
    for (let i = 0; i < length; i++) {
        password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
};

export const generatePassphrase = (options = {}) => {
    const {
        wordCount = 4,
        separator = "-",
        capitalize = false
    } = options;

    const chosenWords = [];
    for (let i = 0; i < wordCount; i++) {
        let word = WORDS[Math.floor(Math.random() * WORDS.length)];
        if (capitalize) {
            word = word.charAt(0).toUpperCase() + word.slice(1);
        }
        chosenWords.push(word);
    }

    return chosenWords.join(separator);
};
