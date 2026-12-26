(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartMailDiff = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function tokenize(text) {
    if (!text) return [];
    // Split into words, punctuation, and whitespace tokens for accurate inline diff
    return text.match(/\S+|\s+/g) || [];
  }

  function computeWordDiff(originalText, rewrittenText) {
    const a = tokenize(originalText);
    const b = tokenize(rewrittenText);
    const m = a.length;
    const n = b.length;

    // Fallback for extremely large texts to keep UI responsive
    if (m * n > 250000) {
      return {
        ops: [
          { type: 'removed', value: originalText },
          { type: 'added', value: rewrittenText }
        ],
        addedWords: b.filter((t) => /\S/.test(t)).length,
        removedWords: a.filter((t) => /\S/.test(t)).length
      };
    }

    const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i -= 1) {
      for (let j = n - 1; j >= 0; j -= 1) {
        if (a[i] === b[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
    }

    const rawOps = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        rawOps.push({ type: 'same', value: a[i] });
        i += 1;
        j += 1;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        rawOps.push({ type: 'removed', value: a[i] });
        i += 1;
      } else {
        rawOps.push({ type: 'added', value: b[j] });
        j += 1;
      }
    }
    while (i < m) {
      rawOps.push({ type: 'removed', value: a[i] });
      i += 1;
    }
    while (j < n) {
      rawOps.push({ type: 'added', value: b[j] });
      j += 1;
    }

    // Merge consecutive ops of the same type for cleaner rendering
    const ops = [];
    let addedWords = 0;
    let removedWords = 0;

    for (const op of rawOps) {
      if (op.type === 'added' && /\S/.test(op.value)) addedWords += 1;
      if (op.type === 'removed' && /\S/.test(op.value)) removedWords += 1;

      const prev = ops[ops.length - 1];
      if (prev && prev.type === op.type) {
        prev.value += op.value;
      } else {
        ops.push({ ...op });
      }
    }

    return {
      ops,
      addedWords,
      removedWords
    };
  }

  return {
    computeWordDiff
  };
}));
