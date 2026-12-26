(() => {
  const toneButtons = Array.from(document.querySelectorAll('#tone-group .seg-btn'));
  const recipientSelect = document.getElementById('recipient-select');
  const privacyToggle = document.getElementById('privacy-toggle');
  const privacyToggleLabel = document.getElementById('privacy-toggle-label');

  const originalInput = document.getElementById('original-email');
  const rewrittenOutput = document.getElementById('rewritten-email');
  const subjectOutput = document.getElementById('generated-subject');

  const rewriteBtn = document.getElementById('rewrite-btn');
  const retryBtn = document.getElementById('retry-btn');
  const resetBtn = document.getElementById('reset-btn');
  const sampleBtn = document.getElementById('sample-btn');
  const copyOriginalBtn = document.getElementById('copy-original-btn');
  const copyRewrittenBtn = document.getElementById('copy-rewritten-btn');
  const copySubjectBtn = document.getElementById('copy-subject-btn');

  const originalMeta = document.getElementById('original-meta');
  const rewrittenMeta = document.getElementById('rewritten-meta');
  const detectedToneBadge = document.getElementById('detected-tone-badge');
  const riskWarningsBox = document.getElementById('risk-warnings-box');
  const copyGuardNote = document.getElementById('copy-guard-note');

  const firewallStatusPill = document.getElementById('firewall-status-pill');
  const firewallBody = document.getElementById('firewall-body');

  const privacyStatusPill = document.getElementById('privacy-status-pill');
  const privacyMaskedCount = document.getElementById('privacy-masked-count');
  const privacyIntegrityState = document.getElementById('privacy-integrity-state');
  const privacyDetailText = document.getElementById('privacy-detail-text');

  const simRiskPill = document.getElementById('sim-risk-pill');
  const simulatorBody = document.getElementById('simulator-body');

  const diffStats = document.getElementById('diff-stats');
  const diffOutput = document.getElementById('diff-output');
  const diffExplanations = document.getElementById('diff-explanations');
  const diffExplanationsList = document.getElementById('diff-explanations-list');

  const modelBadge = document.getElementById('model-badge');
  const apiStatusBadge = document.getElementById('api-status-badge');
  const configBanner = document.getElementById('config-banner');
  const errorBanner = document.getElementById('error-banner');

  let selectedTone = 'Professional';
  let lastPlaceholderIntegrity = { isValid: true, missingPlaceholders: [], unknownPlaceholders: [] };
  let lastChangeExplanations = [];
  let hasRewrittenResult = false;

  const SAMPLE_EMAIL =
    'Hey! Why has invoice #4821 for $1,450.00 STILL not been paid?! The due date was March 15, 2026 and nobody answered billing@acme-corp.com or called +1 (555) 234-8910. Fix this immediately or we are canceling your account!';

  function countStats(text) {
    const trimmed = text.trim();
    const chars = text.length;
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    return `${chars} chars · ${words} words`;
  }

  function showError(message) {
    if (!message) {
      errorBanner.classList.add('hidden');
      errorBanner.textContent = '';
      return;
    }
    errorBanner.textContent = message;
    errorBanner.classList.remove('hidden');
  }

  function setLoading(loading) {
    rewriteBtn.disabled = loading;
    retryBtn.disabled = loading;
    rewriteBtn.textContent = loading ? 'Analyzing & Rewriting...' : 'Rewrite Email';
  }

  function updateOriginalMeta() {
    originalMeta.textContent = countStats(originalInput.value);
  }

  function updatePrivacyToggleUI() {
    const enabled = privacyToggle.checked;
    privacyToggleLabel.textContent = enabled ? 'ON (Local Masking)' : 'OFF (Direct Send)';
    privacyStatusPill.textContent = enabled ? 'Active' : 'Bypassed';
    privacyStatusPill.className = enabled ? 'status-pill pill-ok' : 'status-pill pill-warn';
    if (!hasRewrittenResult) {
      privacyIntegrityState.textContent = enabled ? 'Standby' : 'Bypassed';
    }
  }

  function renderDetectedTone(tone) {
    if (!tone) {
      detectedToneBadge.textContent = 'Tone: Waiting';
      detectedToneBadge.className = 'tone-pill tone-idle';
      return;
    }
    detectedToneBadge.textContent = `Tone: ${tone}`;
    detectedToneBadge.className = 'tone-pill tone-detected';
  }

  function renderRiskWarnings(warnings) {
    riskWarningsBox.innerHTML = '';
    if (!warnings || warnings.length === 0) {
      riskWarningsBox.className = 'inline-note note-ok';
      riskWarningsBox.textContent = 'No rude, aggressive, or inappropriate language detected.';
      return;
    }

    riskWarningsBox.className = 'inline-note note-danger';
    const title = document.createElement('strong');
    title.textContent = `Language Warnings (${warnings.length}):`;
    riskWarningsBox.appendChild(title);

    const ul = document.createElement('ul');
    ul.className = 'warning-list';
    for (const warning of warnings) {
      const li = document.createElement('li');
      li.textContent = warning;
      ul.appendChild(li);
    }
    riskWarningsBox.appendChild(ul);
  }

  function updateIntegrityBar(score) {
    const el = document.getElementById('score-integrity');
    const bar = document.getElementById('bar-integrity');
    if (score === null) {
      el.textContent = '—';
      bar.style.width = '0%';
      return;
    }
    el.textContent = `${score}%`;
    bar.style.width = `${score}%`;
    bar.style.background =
      score === 100
        ? 'linear-gradient(90deg, #22d3ee, #4ade80)'
        : 'linear-gradient(90deg, #f59e0b, #f87171)';
  }

  function renderIntelligenceDashboard(origScores, rewScores, integrityScore) {
    const pairs = [
      { key: 'professionalism', orig: origScores?.professionalism, rew: rewScores?.professionalism },
      { key: 'politeness', orig: origScores?.politeness, rew: rewScores?.politeness },
      { key: 'clarity', orig: origScores?.clarity, rew: rewScores?.clarity },
      { key: 'risk', orig: origScores?.communicationRisk, rew: rewScores?.communicationRisk }
    ];

    for (const item of pairs) {
      const numEl = document.getElementById(`score-${item.key}`);
      const origBar = document.getElementById(`bar-orig-${item.key}`);
      const rewBar = document.getElementById(`bar-rew-${item.key}`);

      if (typeof item.orig !== 'number' || typeof item.rew !== 'number') {
        numEl.textContent = '—';
        origBar.style.width = '0%';
        rewBar.style.width = '0%';
      } else {
        numEl.textContent = `${item.orig}% → ${item.rew}%`;
        origBar.style.width = `${item.orig}%`;
        rewBar.style.width = `${item.rew}%`;
      }
    }

    updateIntegrityBar(integrityScore);
  }

  function renderReactionSimulator(sim) {
    simulatorBody.innerHTML = '';
    if (!sim) {
      simRiskPill.textContent = 'Risk: —';
      simRiskPill.className = 'status-pill pill-idle';
      const p = document.createElement('p');
      p.className = 'muted-copy';
      p.textContent =
        'Run a rewrite to view an AI estimate of how your selected recipient may perceive the email.';
      simulatorBody.appendChild(p);
      return;
    }

    const level = sim.communicationRisk || 'Low';
    simRiskPill.textContent = `Risk: ${level}`;
    simRiskPill.className =
      level === 'High'
        ? 'status-pill pill-danger'
        : level === 'Medium'
        ? 'status-pill pill-warn'
        : 'status-pill pill-ok';

    const roleLine = document.createElement('div');
    roleLine.innerHTML = '';
    const strong = document.createElement('strong');
    strong.textContent = `Estimated ${sim.recipient || recipientSelect.value} Perception: `;
    const span = document.createElement('span');
    span.textContent = sim.estimatedReaction || '';
    roleLine.appendChild(strong);
    roleLine.appendChild(span);
    simulatorBody.appendChild(roleLine);

    if (Array.isArray(sim.suggestions) && sim.suggestions.length > 0) {
      const sugTitle = document.createElement('strong');
      sugTitle.textContent = 'Actionable Suggestions:';
      simulatorBody.appendChild(sugTitle);

      const ul = document.createElement('ul');
      ul.className = 'warning-list';
      for (const s of sim.suggestions) {
        const li = document.createElement('li');
        li.textContent = s;
        ul.appendChild(li);
      }
      simulatorBody.appendChild(ul);
    }

    const disc = document.createElement('p');
    disc.className = 'disclaimer-note';
    disc.textContent = 'AI Estimate only — intended as communication guidance, not an actual prediction.';
    simulatorBody.appendChild(disc);
  }

  function renderVisualDiff(originalText, rewrittenText, explanations) {
    diffOutput.innerHTML = '';
    diffExplanationsList.innerHTML = '';

    if (!rewrittenText.trim()) {
      diffStats.textContent = 'No diff yet';
      diffOutput.className = 'diff-surface muted-copy';
      diffOutput.textContent = 'Word-level additions and removals will appear here after rewriting.';
      diffExplanations.classList.add('hidden');
      return;
    }

    const diff = window.SmartMailDiff.computeWordDiff(originalText, rewrittenText);
    diffStats.textContent = `+${diff.addedWords} added · -${diff.removedWords} removed`;
    diffOutput.className = 'diff-surface';

    const frag = document.createDocumentFragment();
    for (const op of diff.ops) {
      if (op.type === 'removed') {
        const del = document.createElement('del');
        del.className = 'diff-removed';
        del.textContent = op.value;
        frag.appendChild(del);
      } else if (op.type === 'added') {
        const ins = document.createElement('ins');
        ins.className = 'diff-added';
        ins.textContent = op.value;
        frag.appendChild(ins);
      } else {
        frag.appendChild(document.createTextNode(op.value));
      }
    }
    diffOutput.appendChild(frag);

    if (Array.isArray(explanations) && explanations.length > 0) {
      for (const exp of explanations) {
        const li = document.createElement('li');
        li.textContent = exp;
        diffExplanationsList.appendChild(li);
      }
      diffExplanations.classList.remove('hidden');
    } else {
      diffExplanations.classList.add('hidden');
    }
  }

  function evaluateFirewallAndCopyLock() {
    const orig = originalInput.value.trim();
    const rew = rewrittenOutput.value.trim();
    const hasSubject = Boolean(subjectOutput.value.trim());

    copySubjectBtn.disabled = !hasSubject;

    if (!rew) {
      firewallStatusPill.textContent = 'Standby';
      firewallStatusPill.className = 'status-pill pill-idle';
      firewallBody.innerHTML =
        '<p class="muted-copy">Extracts and compares dates, amounts, numbers, emails, and phone numbers before &amp; after rewriting. Blocks copying on any mismatch.</p>';
      copyRewrittenBtn.disabled = true;
      copyRewrittenBtn.classList.remove('btn-blocked');
      copyRewrittenBtn.textContent = 'Copy Email';
      retryBtn.classList.add('hidden');
      copyGuardNote.className = 'inline-note note-muted';
      copyGuardNote.textContent = 'AI Hallucination Firewall unlocks copying after deterministic validation passes.';
      updateIntegrityBar(null);
      return;
    }

    const fw = window.SmartMailValidator.compareProtectedInfo(orig, rew);
    const placeholderOk = lastPlaceholderIntegrity.isValid;
    const allPassed = fw.isValid && placeholderOk;
    const effectiveIntegrity = placeholderOk ? fw.integrityScore : Math.min(fw.integrityScore, 50);

    updateIntegrityBar(effectiveIntegrity);
    firewallBody.innerHTML = '';

    if (allPassed) {
      firewallStatusPill.textContent = 'Passed';
      firewallStatusPill.className = 'status-pill pill-ok';

      const msg = document.createElement('p');
      msg.textContent =
        fw.totalChecked > 0
          ? `Verified ${fw.totalChecked} protected value(s) across dates, amounts, numbers, emails, and phone numbers.`
          : 'No protected values present; validation passed cleanly.';
      firewallBody.appendChild(msg);

      copyRewrittenBtn.disabled = false;
      copyRewrittenBtn.classList.remove('btn-blocked');
      copyRewrittenBtn.textContent = 'Copy Email';
      retryBtn.classList.add('hidden');

      copyGuardNote.className = 'inline-note note-ok';
      copyGuardNote.textContent = `Firewall Passed (${effectiveIntegrity}% integrity) — Safe to copy final email.`;
    } else {
      firewallStatusPill.textContent = 'BLOCKED';
      firewallStatusPill.className = 'status-pill pill-danger';

      const alertP = document.createElement('p');
      alertP.textContent =
        'Copy blocked: deterministic validation detected altered, missing, or hallucinated data.';
      firewallBody.appendChild(alertP);

      const chips = document.createElement('div');
      chips.className = 'mismatch-chips';

      const allMissing = [];
      const allAdded = [];
      for (const cat of Object.values(fw.details)) {
        allMissing.push(...cat.missing);
        allAdded.push(...cat.added);
      }

      for (const val of allMissing) {
        const c = document.createElement('span');
        c.className = 'mismatch-chip';
        c.textContent = `Missing/Modified: ${val}`;
        chips.appendChild(c);
      }
      for (const val of allAdded) {
        const c = document.createElement('span');
        c.className = 'mismatch-chip';
        c.textContent = `Introduced: ${val}`;
        chips.appendChild(c);
      }
      if (!placeholderOk) {
        for (const p of lastPlaceholderIntegrity.missingPlaceholders) {
          const c = document.createElement('span');
          c.className = 'mismatch-chip';
          c.textContent = `Dropped Placeholder: ${p}`;
          chips.appendChild(c);
        }
        for (const p of lastPlaceholderIntegrity.unknownPlaceholders) {
          const c = document.createElement('span');
          c.className = 'mismatch-chip';
          c.textContent = `Invalid Placeholder: ${p}`;
          chips.appendChild(c);
        }
      }
      firewallBody.appendChild(chips);

      const ul = document.createElement('ul');
      ul.className = 'warning-list';
      for (const w of fw.warnings) {
        const li = document.createElement('li');
        li.textContent = w;
        ul.appendChild(li);
      }
      firewallBody.appendChild(ul);

      copyRewrittenBtn.disabled = true;
      copyRewrittenBtn.classList.add('btn-blocked');
      copyRewrittenBtn.textContent = 'Copy Blocked';
      retryBtn.classList.remove('hidden');

      copyGuardNote.className = 'inline-note note-danger';
      copyGuardNote.textContent =
        'Copying is locked by the AI Hallucination Firewall. Fix the highlighted value(s) or click Retry Rewrite.';
    }

    renderVisualDiff(orig, rew, lastChangeExplanations);
  }

  function renderPrivacyStatus(maskedInfo, placeholderIntegrity, privacyUsed) {
    if (!privacyUsed) {
      privacyMaskedCount.textContent = '0';
      privacyIntegrityState.textContent = 'Bypassed';
      privacyDetailText.textContent =
        'Privacy Shield was turned OFF for this rewrite; raw text was sent directly to the LLM API.';
      return;
    }

    privacyMaskedCount.textContent = String(maskedInfo.maskedCount);
    if (maskedInfo.maskedCount === 0) {
      privacyIntegrityState.textContent = 'None Detected';
      privacyDetailText.textContent =
        'No emails, phone numbers, amounts, dates, or reference IDs were detected to mask.';
      return;
    }

    const parts = [];
    if (maskedInfo.breakdown.emails) parts.push(`${maskedInfo.breakdown.emails} email`);
    if (maskedInfo.breakdown.phones) parts.push(`${maskedInfo.breakdown.phones} phone`);
    if (maskedInfo.breakdown.amounts) parts.push(`${maskedInfo.breakdown.amounts} amount`);
    if (maskedInfo.breakdown.dates) parts.push(`${maskedInfo.breakdown.dates} date`);
    if (maskedInfo.breakdown.references) parts.push(`${maskedInfo.breakdown.references} ref ID`);

    if (placeholderIntegrity.isValid) {
      privacyIntegrityState.textContent = 'Restored Locally';
      privacyDetailText.textContent = `Masked ${maskedInfo.maskedCount} item(s) (${parts.join(', ')}) before transmission and restored all original values locally.`;
    } else {
      privacyIntegrityState.textContent = 'Placeholder Mismatch';
      privacyDetailText.textContent = `Masked ${maskedInfo.maskedCount} item(s) (${parts.join(', ')}), but the LLM altered/dropped a placeholder. Copy is blocked — click Retry Rewrite.`;
    }
  }

  async function copyToClipboard(text, button, defaultLabel) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied!';
      setTimeout(() => {
        if (!button.classList.contains('btn-blocked')) {
          button.textContent = defaultLabel;
        }
      }, 1500);
    } catch {
      showError('Clipboard copy failed. Please copy the text manually.');
    }
  }

  async function loadHealth() {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      modelBadge.textContent = `Model: ${data.model || 'unknown'}`;
      if (data.apiKeyConfigured) {
        apiStatusBadge.textContent = 'Groq API: Ready';
        apiStatusBadge.className = 'badge badge-ok';
        configBanner.classList.add('hidden');
      } else {
        apiStatusBadge.textContent = 'Groq API: Key Missing';
        apiStatusBadge.className = 'badge badge-warn';
        configBanner.classList.remove('hidden');
      }
    } catch {
      apiStatusBadge.textContent = 'Server Offline';
      apiStatusBadge.className = 'badge badge-warn';
    }
  }

  async function handleRewrite() {
    showError('');
    const rawEmail = originalInput.value.trim();
    if (!rawEmail) {
      showError('Please enter an original email before rewriting.');
      originalInput.focus();
      return;
    }

    const usePrivacy = privacyToggle.checked;
    const maskedInfo = usePrivacy
      ? window.SmartMailPrivacy.maskSensitiveData(rawEmail)
      : { maskedText: rawEmail, mapping: {}, maskedCount: 0, breakdown: {} };

    setLoading(true);
    rewrittenMeta.textContent = usePrivacy
      ? `Masking ${maskedInfo.maskedCount} item(s) & calling Groq...`
      : 'Calling Groq LLM...';

    try {
      const res = await fetch('/api/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: maskedInfo.maskedText,
          tone: selectedTone,
          recipient: recipientSelect.value
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.code === 'MISSING_API_KEY') {
          configBanner.classList.remove('hidden');
          apiStatusBadge.textContent = 'Groq API: Key Missing';
          apiStatusBadge.className = 'badge badge-warn';
        }
        throw new Error(data.error || 'Failed to rewrite email.');
      }

      let finalEmail = data.rewrittenEmail || '';
      let finalSubject = data.subject || '';
      let placeholderIntegrity = { isValid: true, missingPlaceholders: [], unknownPlaceholders: [] };

      if (usePrivacy && maskedInfo.maskedCount > 0) {
        const restoredBody = window.SmartMailPrivacy.restoreSensitiveData(finalEmail, maskedInfo.mapping);
        const restoredSubj = window.SmartMailPrivacy.restoreSensitiveData(finalSubject, maskedInfo.mapping);
        finalEmail = restoredBody.restoredText;
        finalSubject = restoredSubj.restoredText;
        placeholderIntegrity = restoredBody.integrity;
      }

      hasRewrittenResult = true;
      lastPlaceholderIntegrity = placeholderIntegrity;
      lastChangeExplanations = data.changeExplanations || [];

      subjectOutput.value = finalSubject;
      rewrittenOutput.value = finalEmail;
      rewrittenMeta.textContent = `${countStats(finalEmail)} · ${selectedTone} for ${recipientSelect.value}`;

      renderDetectedTone(data.detectedTone);
      renderRiskWarnings(data.riskWarnings);
      renderPrivacyStatus(maskedInfo, placeholderIntegrity, usePrivacy);
      renderReactionSimulator(data.reactionSimulator);

      const fw = window.SmartMailValidator.compareProtectedInfo(rawEmail, finalEmail);
      const effectiveIntegrity = placeholderIntegrity.isValid
        ? fw.integrityScore
        : Math.min(fw.integrityScore, 50);
      renderIntelligenceDashboard(data.originalScores, data.rewrittenScores, effectiveIntegrity);

      evaluateFirewallAndCopyLock();
    } catch (err) {
      rewrittenMeta.textContent = 'Rewrite failed';
      showError(err.message || 'An unexpected error occurred.');
      retryBtn.classList.remove('hidden');
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    showError('');
    hasRewrittenResult = false;
    lastPlaceholderIntegrity = { isValid: true, missingPlaceholders: [], unknownPlaceholders: [] };
    lastChangeExplanations = [];

    originalInput.value = '';
    rewrittenOutput.value = '';
    subjectOutput.value = '';
    rewrittenMeta.textContent = 'Ready to rewrite';

    updateOriginalMeta();
    renderDetectedTone(null);

    riskWarningsBox.className = 'inline-note note-muted';
    riskWarningsBox.textContent = 'Language & risk warnings will appear here after analysis.';

    privacyMaskedCount.textContent = '0';
    updatePrivacyToggleUI();
    privacyDetailText.textContent =
      'Detected emails, phone numbers, amounts, dates, and reference IDs are replaced locally with placeholders before transmission. Mapping never leaves your browser.';

    renderIntelligenceDashboard(null, null, null);
    renderReactionSimulator(null);
    renderVisualDiff('', '', []);
    evaluateFirewallAndCopyLock();
    originalInput.focus();
  }

  toneButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      toneButtons.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedTone = btn.dataset.tone;
    });
  });

  privacyToggle.addEventListener('change', updatePrivacyToggleUI);
  originalInput.addEventListener('input', () => {
    updateOriginalMeta();
    if (rewrittenOutput.value.trim()) {
      evaluateFirewallAndCopyLock();
    }
  });
  rewrittenOutput.addEventListener('input', () => {
    rewrittenMeta.textContent = countStats(rewrittenOutput.value);
    evaluateFirewallAndCopyLock();
  });

  rewriteBtn.addEventListener('click', handleRewrite);
  retryBtn.addEventListener('click', handleRewrite);
  resetBtn.addEventListener('click', handleReset);

  sampleBtn.addEventListener('click', () => {
    showError('');
    originalInput.value = SAMPLE_EMAIL;
    updateOriginalMeta();
    originalInput.focus();
  });

  copyOriginalBtn.addEventListener('click', () => {
    copyToClipboard(originalInput.value, copyOriginalBtn, 'Copy');
  });

  copyRewrittenBtn.addEventListener('click', () => {
    if (copyRewrittenBtn.disabled) return;
    copyToClipboard(rewrittenOutput.value, copyRewrittenBtn, 'Copy Email');
  });

  copySubjectBtn.addEventListener('click', () => {
    copyToClipboard(subjectOutput.value, copySubjectBtn, 'Copy Subject');
  });

  updateOriginalMeta();
  updatePrivacyToggleUI();
  evaluateFirewallAndCopyLock();
  loadHealth();
})();
