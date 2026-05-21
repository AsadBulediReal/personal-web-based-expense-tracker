import aff from "../assets/dictionaries/en.aff?raw";
import dic from "../assets/dictionaries/en.dic?raw";
import nspell from "nspell";

const spell = nspell({ aff, dic });

const acceptedWords = [
  "atm",
  "careem",
  "easypaisa",
  "jazzcash",
  "payoneer",
  "pk",
  "pkr",
  "rickshaw",
  "sadapay",
  "nayapay"
];

for (const word of acceptedWords) {
  spell.add(word);
}

export function getTextSuggestions(text) {
  const suggestions = [];
  const seen = new Set();

  text.replace(/\b[a-zA-Z]{3,}\b/g, (word) => {
    if (spell.correct(word)) return word;

    const corrected = spell.suggest(word)[0];
    const key = word.toLowerCase();

    if (corrected && corrected.toLowerCase() !== key && !seen.has(key)) {
      suggestions.push({ word, corrected: preserveCase(word, corrected) });
      seen.add(key);
    }

    return word;
  });

  return suggestions.slice(0, 8);
}

export function autoCorrectText(text) {
  return getTextSuggestions(text).reduce((updatedText, suggestion) => {
    const escapedWord = suggestion.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return updatedText.replace(new RegExp(`\\b${escapedWord}\\b`, "g"), suggestion.corrected);
  }, text);
}

function preserveCase(original, replacement) {
  if (original === original.toUpperCase()) return replacement.toUpperCase();
  if (original[0] === original[0].toUpperCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}
