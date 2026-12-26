(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartMailValidator = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  // Phone numbers: international +CC or separator-grouped digits (at least 7 digits total)
  const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,4}\b/g;
  const AMOUNT_RE = /(?:[$€£¥₹]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|INR|CAD|AUD|JPY)\b)/gi;
  const DATE_NUMERIC_RE = /\b\d{1,4}[/-]\d{1,2}[/-]\d{1,4}\b/g;
  const MONTH_NAMES = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
  const DATE_TEXT_RE = new RegExp(
    `\\b(?:(?:${MONTH_NAMES})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{2,4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTH_NAMES})(?:,?\\s+\\d{2,4})?)\\b`,
    'gi'
  );
  const NUMBER_RE = /\b\d[\d,]*(?::\d{2})?(?:\.\d+)?%?\b/g;

  function normalizeToken(category, raw) {
    const cleaned = raw.trim().replace(/\s+/g, ' ');
    if (category === 'emails') {
      return cleaned.toLowerCase();
    }
    if (category === 'phones') {
      return cleaned.replace(/\D/g, '');
    }
    if (category === 'amounts') {
      return cleaned.replace(/,/g, '').replace(/\s+/g, '').toUpperCase();
    }
    if (category === 'dates') {
      return cleaned.replace(/,/g, '').replace(/\s+/g, ' ').toLowerCase();
    }
    return cleaned.replace(/,/g, '');
  }

  function extractMatches(text, regex, category, extraFilter) {
    const matches = [];
    const masked = text.replace(regex, (match) => {
      if (extraFilter && !extraFilter(match)) {
        return match;
      }
      matches.push({ raw: match.trim(), norm: normalizeToken(category, match) });
      return ' '.repeat(match.length);
    });
    return { matches, masked };
  }

  function extractProtectedInfo(text) {
    const source = typeof text === 'string' ? text : '';
    const emailStep = extractMatches(source, EMAIL_RE, 'emails');
    const phoneStep = extractMatches(
      emailStep.masked,
      PHONE_RE,
      'phones',
      (m) => m.replace(/\D/g, '').length >= 7 && !/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(m.trim())
    );
    const amountStep = extractMatches(phoneStep.masked, AMOUNT_RE, 'amounts');
    const dateNumericStep = extractMatches(amountStep.masked, DATE_NUMERIC_RE, 'dates');
    const dateTextStep = extractMatches(dateNumericStep.masked, DATE_TEXT_RE, 'dates');
    const numberStep = extractMatches(dateTextStep.masked, NUMBER_RE, 'numbers');

    return {
      emails: emailStep.matches,
      phones: phoneStep.matches,
      amounts: amountStep.matches,
      dates: [...dateNumericStep.matches, ...dateTextStep.matches],
      numbers: numberStep.matches
    };
  }

  function diffCategory(origItems, rewItems) {
    const rewPool = rewItems.map((item) => ({ ...item, used: false }));
    const missing = [];

    for (const orig of origItems) {
      const matchIdx = rewPool.findIndex((item) => !item.used && item.norm === orig.norm);
      if (matchIdx !== -1) {
        rewPool[matchIdx].used = true;
      } else {
        missing.push(orig.raw);
      }
    }

    const added = rewPool.filter((item) => !item.used).map((item) => item.raw);
    return { missing, added };
  }

  function compareProtectedInfo(originalText, rewrittenText) {
    const original = extractProtectedInfo(originalText);
    const rewritten = extractProtectedInfo(rewrittenText);

    const categories = [
      { key: 'emails', label: 'Email addresses' },
      { key: 'phones', label: 'Phone numbers' },
      { key: 'dates', label: 'Dates' },
      { key: 'amounts', label: 'Amounts' },
      { key: 'numbers', label: 'Numbers' }
    ];

    const warnings = [];
    const details = {};
    let totalChecked = 0;
    let totalMissing = 0;
    let totalAdded = 0;

    for (const cat of categories) {
      totalChecked += original[cat.key].length;
      const diff = diffCategory(original[cat.key], rewritten[cat.key]);
      details[cat.key] = diff;
      totalMissing += diff.missing.length;
      totalAdded += diff.added.length;

      if (diff.missing.length > 0) {
        warnings.push(`${cat.label} missing or modified: ${diff.missing.join(', ')}`);
      }
      if (diff.added.length > 0) {
        warnings.push(`${cat.label} newly introduced or altered: ${diff.added.join(', ')}`);
      }
    }

    const denominator = totalChecked + totalAdded;
    const matchedCount = Math.max(0, totalChecked - totalMissing);
    const integrityScore = denominator === 0 ? 100 : Math.round((matchedCount / denominator) * 100);

    return {
      isValid: warnings.length === 0,
      totalChecked,
      totalMissing,
      totalAdded,
      integrityScore,
      warnings,
      details
    };
  }

  return {
    extractProtectedInfo,
    compareProtectedInfo
  };
}));
