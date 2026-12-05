// Small Todo app used as the system under test.
//
// Fault injection: `?fault=<name>` switches on one deliberate bug. The mutation
// check (scripts/mutation-check.mjs) runs the suite against every fault and
// requires the right tests to fail. Without the parameter the app is correct.
(function () {
  'use strict';

  const FAULT = new URLSearchParams(location.search).get('fault') || '';
  const KEY = 'todos-under-test';

  const input = document.querySelector('.new-todo');
  const list = document.querySelector('.todo-list');
  const footer = document.querySelector('.footer');
  const count = document.querySelector('.todo-count');
  const clear = document.querySelector('.clear-completed');
  const links = document.querySelectorAll('.filters a');

  let todos = load();

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    if (FAULT === 'no-persist') return;
    localStorage.setItem(KEY, JSON.stringify(todos));
  }

  function filter() {
    return (location.hash.replace('#/', '') || 'all');
  }

  function visible() {
    const f = filter();
    if (FAULT === 'filter-ignored' || f === 'all') return todos;
    return todos.filter((t) => (f === 'completed' ? t.completed : !t.completed));
  }

  function render() {
    list.replaceChildren(...visible().map((t) => {
      const li = document.createElement('li');
      li.dataset.testid = 'todo-item';
      if (t.completed) li.classList.add('completed');

      const box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'toggle';
      box.checked = t.completed;
      box.setAttribute('aria-label', 'Toggle ' + t.title);
      box.addEventListener('change', () => {
        if (FAULT !== 'complete-noop') t.completed = box.checked;
        save();
        render();
      });

      const label = document.createElement('label');
      label.dataset.testid = 'todo-title';
      label.textContent = t.title;

      li.append(box, label);
      return li;
    }));

    const active = todos.filter((t) => !t.completed).length + (FAULT === 'counter-off-by-one' ? 1 : 0);
    count.textContent = active + (active === 1 ? ' item left' : ' items left');
    footer.hidden = todos.length === 0;
    clear.hidden = !todos.some((t) => t.completed);
    links.forEach((a) => a.classList.toggle('selected', a.getAttribute('href') === '#/' + (filter() === 'all' ? '' : filter())));
  }

  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const title = FAULT === 'blank-items' ? input.value : input.value.trim();
    if (!title && FAULT !== 'blank-items') return;
    const todo = { id: Date.now() + Math.random(), title, completed: false };
    if (FAULT === 'wrong-order') todos.unshift(todo);
    else todos.push(todo);
    if (FAULT !== 'input-not-cleared') input.value = '';
    save();
    render();
  });

  clear.addEventListener('click', () => {
    todos = FAULT === 'clear-all' ? [] : todos.filter((t) => !t.completed);
    save();
    render();
  });

  window.addEventListener('hashchange', render);
  render();
})();
