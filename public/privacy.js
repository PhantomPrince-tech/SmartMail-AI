(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartMailPrivacy = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const PHONE_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,4}\b/g;
  const AMOUNT_RE = /(?:[$€£¥₹]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|INR|CAD|AUD|JPY)\b)/gi;
  const DATE_NUMERIC_RE = /\b\d{1,4}[/-]\d{1,2}[/-]\d{1,4}\b/g;
  const MONTH_NAMES = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
  const DATE_TEXT_RE = new RegExp(
    `\\b(?:(?:${MONTH_NAMES})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{2,4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTH_NAMES})(?:,?\\s+\\d{2,4})?)\\b`,
    'gi'
  );
  const REF_ID_RE = /(?:(?:#|ID[:\s-]?|INV[-_#]?|REF[-_#]?)\d{3,}|\b\d{4,}\b)/gi;
  const ANY_PLACEHOLDER_RE = /\[(?:EMAIL|PHONE|AMOUNT|DATE|REF)_\d+\]/g;

  function maskSensitiveData(text) {
    const source = typeof text === 'string' ? text : '';
    const mapping = {};
    const valueToToken = new Map();
    const counts = {
      EMAIL: 0,
      PHONE: 0,
      AMOUNT: 0,
      DATE: 0,
      REF: 0
    };

    function getOrCreateToken(prefix, originalValue) {
      const key = `${prefix}::${originalValue}`;
      if (valueToToken.has(key)) {
        return valueToToken.get(key);
      }
      counts[prefix] += 1;
      const token = `[${prefix}_${counts[prefix]}]`;
      valueToToken.set(key, token);
      mapping[token] = originalValue;
      return token;
    }

    // Mask in strict specificity order so phone/dates/amounts never collide
    let masked = source.replace(EMAIL_RE, (m) => getOrCreateToken('EMAIL', m));

    masked = masked.replace(PHONE_RE, (m) => {
      if (m.replace(/\D/g, '').length < 7 || /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(m.trim())) {
        return m;
      }
      return getOrCreateToken('PHONE', m);
    });

    masked = masked.replace(AMOUNT_RE, (m) => getOrCreateToken('AMOUNT', m));
    masked = masked.replace(DATE_NUMERIC_RE, (m) => getOrCreateToken('DATE', m));
    masked = masked.replace(DATE_TEXT_RE, (m) => getOrCreateToken('DATE', m));
    masked = masked.replace(REF_ID_RE, (m) => getOrCreateToken('REF', m));

    const placeholders = Object.keys(mapping);
    return {
      maskedText: masked,
      mapping,
      placeholders,
      maskedCount: placeholders.length,
      breakdown: {
        emails: counts.EMAIL,
        phones: counts.PHONE,
        amounts: counts.AMOUNT,
        dates: counts.DATE,
        references: counts.REF
      }
    };
  }

  function validatePlaceholderIntegrity(rewrittenText, mapping) {
    const text = typeof rewrittenText === 'string' ? rewrittenText : '';
    const expectedTokens = Object.keys(mapping || {});
    const missingPlaceholders = [];

    for (const token of expectedTokens) {
      if (!text.includes(token)) {
        missingPlaceholders.push(token);
      }
    }

    const foundTokens = text.match(ANY_PLACEHOLDER_RE) || [];
    const unknownPlaceholders = [...new Set(foundTokens.filter((t) => !(t in (mapping || {}))))];

    return {
      isValid: missingPlaceholders.length === 0 && unknownPlaceholders.length === 0,
      missingPlaceholders,
      unknownPlaceholders
    };
  }

  function restoreSensitiveData(text, mapping) {
    const source = typeof text === 'string' ? text : '';
    const safeMap = mapping || {};
    const integrity = validatePlaceholderIntegrity(source, safeMap);

    let restored = source;
    for (const [token, originalValue] of Object.entries(safeMap)) {
      restored = restored.split(token).join(originalValue);
    }

    return {
      restoredText: restored,
      integrity
    };
  }

  return {
    maskSensitiveData,
    validatePlaceholderIntegrity,
    restoreSensitiveData
  };
}));
