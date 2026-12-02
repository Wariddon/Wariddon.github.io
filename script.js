(window.portfolioSections ||= {})["index"] = function (listen) {
  document.querySelector('#copy-email').addEventListener('click', async () => {
    const output = document.querySelector('#copy-status');
    try { await navigator.clipboard.writeText('wrd8856@hotmail.com'); output.textContent = 'Email copied'; }
    catch { output.textContent = 'Please copy the email address above.'; }
  });
  document.querySelector('#year').textContent = String(new Date().getFullYear());

  // Bring the skills most relevant to the selected role to the top.
  const roleButtons = [...document.querySelectorAll('[data-role-focus]')];
  const toolkit = document.querySelector('.toolkit');
  const skillGroups = [...toolkit.children];
  const roleViews = {
    all: { skills: [0,1,2,3], note: 'All technical skills.' },
    backend: { skills: [0,2,3,1], note: 'Backend and cloud skills appear first.' },
    fullstack: { skills: [1,0,2,3], note: 'Frontend and integration skills appear first.' }
  };
  function applyRole(role, updateAddress = true) {
    const key = Object.hasOwn(roleViews, role) ? role : 'all';
    const view = roleViews[key];
    view.skills.forEach(i => toolkit.append(skillGroups[i]));
    roleButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.roleFocus === key)));
    document.querySelector('#focus-note').textContent = view.note;
    if (updateAddress) {
      const url = new URL(location.href);
      if (key === 'all') url.searchParams.delete('focus'); else url.searchParams.set('focus', key);
      history.replaceState(history.state, '', url);
    }
  }
  roleButtons.forEach(button => button.addEventListener('click', () => applyRole(button.dataset.roleFocus)));
  listen(window, 'popstate', () => applyRole(new URL(location.href).searchParams.get('focus'), false));
  applyRole(new URL(location.href).searchParams.get('focus'), false);

  // Keep previously shared portfolio links useful after removing the project summaries.
  const experienceAnchors = {
    work: 'experience',
    'case-redis': 'experience-scb',
    'case-reports': 'experience-scb',
    'case-orders': 'experience-inblackm',
    'case-sso': 'experience-inblackm',
    'case-erp': 'experience-inblackm',
    'case-assistant': 'experience-inblackm',
    'case-tisco': 'experience-tisco',
    'case-cat': 'experience-cat',
    'case-insurance': 'experience-thai-insurance',
  };
  function resolveExperienceAnchor() {
    const anchor = location.hash.slice(1);
    if (!Object.hasOwn(experienceAnchors, anchor)) return;
    const id = experienceAnchors[anchor];
    const section = document.getElementById(id);
    history.replaceState(history.state, '', '#' + id);
    section?.scrollIntoView();
  }
  listen(window, 'hashchange', resolveExperienceAnchor);
  resolveExperienceAnchor();
};
