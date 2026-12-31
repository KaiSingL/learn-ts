// Deterministically shuffle each question's options so the correct answer
// is not predictably in the same slot, while keeping the order stable
// across reloads for the same question.
export function shuffleQuizItems(items, seedText) {
  return items.map(function (item, itemIndex) {
    const options = item.choices.map(function (option, optionIndex) {
      return { option: option, isAnswer: optionIndex === item.answer };
    });

    let seed = 1779033703 ^ seedText.length;
    const seedSource =
      seedText + "|" + itemIndex + "|" + item.q + "|" + item.choices.join("|");
    for (let i = 0; i < seedSource.length; i += 1) {
      seed = Math.imul(seed ^ seedSource.charCodeAt(i), 3432918353);
      seed = (seed << 13) | (seed >>> 19);
    }

    function nextRandom() {
      seed = (seed + 0x6d2b79f5) | 0;
      let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    }

    for (let i = options.length - 1; i > 0; i -= 1) {
      const swapIndex = Math.floor(nextRandom() * (i + 1));
      const optionToSwap = options[i];
      options[i] = options[swapIndex];
      options[swapIndex] = optionToSwap;
    }

    return {
      ...item,
      choices: options.map(function (entry) {
        return entry.option;
      }),
      answer: options.findIndex(function (entry) {
        return entry.isAnswer;
      }),
    };
  });
}

// Migrate picks stored against the old unshuffled order: old index -> the
// choice text it pointed at -> that text's index in the shuffled order.
// Duplicate choice texts match by occurrence so identical labels do not
// collapse onto the first copy.
export function migrateQuizPicks(sourceItems, shuffledItems, oldPicks) {
  const migrated = {};
  if (!oldPicks || typeof oldPicks !== "object") return migrated;
  Object.keys(oldPicks).forEach(function (key) {
    const questionIndex = Number(key);
    const oldChoiceIndex = oldPicks[key];
    const source = sourceItems[questionIndex];
    const shuffled = shuffledItems[questionIndex];
    if (!source || !shuffled) return;
    if (!Number.isInteger(oldChoiceIndex) || oldChoiceIndex < 0 || oldChoiceIndex >= source.choices.length) return;
    const text = source.choices[oldChoiceIndex];
    let occurrence = 0;
    for (let i = 0; i < oldChoiceIndex; i += 1) {
      if (source.choices[i] === text) occurrence += 1;
    }
    let seen = 0;
    for (let i = 0; i < shuffled.choices.length; i += 1) {
      if (shuffled.choices[i] !== text) continue;
      if (seen === occurrence) {
        migrated[questionIndex] = i;
        return;
      }
      seen += 1;
    }
  });
  return migrated;
}
