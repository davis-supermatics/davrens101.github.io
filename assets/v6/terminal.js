(() => {
  'use strict';

  const INVERT_KEY = 'dr-site-inverted';
  const MAX_HISTORY = 50;
  const MAX_LOG_ENTRIES = 120;
  const TOYS = 'Quench, Flux pinning, Cold scale, Guess the Tc, Pairing spectrum, and Cooldown.';

  function factDeck(facts) {
    let deck = [], index = 0, previous;
    return () => {
      if (index === deck.length) {
        deck = facts.slice();
        for (let i = deck.length - 1; i > 0; --i) {
          const j = Math.floor(Math.random() * (i + 1));
          [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        if (deck[0] === previous && deck.length > 1) {
          const j = 1 + Math.floor(Math.random() * (deck.length - 1));
          [deck[0], deck[j]] = [deck[j], deck[0]];
        }
        index = 0;
      }
      previous = deck[index++];
      return {fact: previous, number: index};
    };
  }

  function mountFact(root, facts) {
    const draw = factDeck(facts);
    const card = document.createElement('div');
    card.className = 'dr-fact-card';
    card.innerHTML = `
      <div class="dr-fact-meta">
        <span>Curiosity cabinet</span>
        <span class="dr-fact-count" aria-hidden="true"></span>
      </div>
      <div class="dr-fact-result" aria-live="polite" aria-atomic="true">
        <p class="dr-fact-topic"></p>
        <p class="dr-fact-text"></p>
      </div>
      <div class="dr-fact-actions">
        <a class="dr-fact-source"></a>
        <button type="button">Another one <span aria-hidden="true">↻</span></button>
      </div>`;
    const count = card.querySelector('.dr-fact-count');
    const topic = card.querySelector('.dr-fact-topic');
    const text = card.querySelector('.dr-fact-text');
    const source = card.querySelector('.dr-fact-source');
    const another = card.querySelector('button');
    const total = String(facts.length);

    function showFact() {
      const {fact, number} = draw();
      count.textContent = `${String(number).padStart(total.length, '0')} / ${total}`;
      topic.textContent = fact.topic;
      text.textContent = fact.text;
      source.textContent = `Source: ${fact.publisher}`;
      source.href = fact.url;
    }

    showFact();
    another.addEventListener('click', showFact);
    root.replaceChildren(card);
  }

  function mountTerminal(facts) {
    const draw = factDeck(facts);
    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'dr-terminal-launcher';
    launcher.textContent = '>_';
    launcher.setAttribute('aria-label', 'Open site terminal');
    launcher.setAttribute('aria-haspopup', 'dialog');
    launcher.setAttribute('aria-controls', 'dr-site-terminal');
    launcher.setAttribute('aria-keyshortcuts', '`');
    launcher.title = 'Open site terminal (backquote)';

    const dialog = document.createElement('dialog');
    dialog.id = 'dr-site-terminal';
    dialog.className = 'dr-terminal';
    dialog.setAttribute('aria-labelledby', 'dr-terminal-title');
    dialog.innerHTML = `
      <header class="dr-terminal-head">
        <span class="dr-terminal-mark" aria-hidden="true">&gt;_</span>
        <h2 id="dr-terminal-title">Site terminal</h2>
        <button class="dr-terminal-close" type="button" aria-label="Close site terminal">Close <span aria-hidden="true">×</span></button>
      </header>
      <div class="dr-terminal-log" role="log" aria-label="Command output" aria-live="polite" tabindex="0"></div>
      <form class="dr-terminal-form">
        <span class="dr-terminal-prompt" aria-hidden="true">&gt;</span>
        <input id="dr-terminal-command" type="text" aria-label="Command" aria-describedby="dr-terminal-keys"
          placeholder="Enter a command" autocomplete="off" autocapitalize="none" spellcheck="false"
          enterkeyhint="go" maxlength="120" autofocus>
        <button type="submit">Run</button>
      </form>
      <footer class="dr-terminal-footer">
        <div class="dr-terminal-quick" role="group" aria-label="Quick commands">
          <button type="button" value="help">help</button>
          <button type="button" value="fact">fact</button>
          <button type="button" value="play">play</button>
        </div>
        <p id="dr-terminal-keys">Up and Down for history. Tab completes. Escape closes.</p>
      </footer>`;
    const log = dialog.querySelector('.dr-terminal-log');
    const input = dialog.querySelector('input');
    const closeButton = dialog.querySelector('.dr-terminal-close');
    const history = [];
    let anchor, draft = '', historyIndex = 0, suggested = '';

    function appendOutput(entry) {
      log.append(entry);
      if (log.childElementCount > MAX_LOG_ENTRIES) log.firstElementChild.remove();
      // At most the scroll bottom, or the start of a longer entry such as help.
      log.scrollTop = entry.offsetTop;
    }

    function print(text, linkText, href, className) {
      const line = document.createElement('p');
      line.textContent = text;
      if (className) line.className = className;
      if (href) {
        const link = document.createElement('a');
        link.textContent = linkText;
        link.href = href;
        line.append(' ', link);
      }
      appendOutput(line);
    }

    function open() {
      if (dialog.open) return;
      anchor = document.activeElement;
      dialog.showModal();
      input.focus({preventScroll: true});
    }

    function close() {
      if (!dialog.open) return;
      dialog.close();
      const returnTo = anchor instanceof HTMLElement && anchor !== document.body && anchor.isConnected
        ? anchor : launcher;
      returnTo.focus({preventScroll: true});
    }

    function scrollTo(selector, name, keepOpen = false) {
      const target = document.querySelector(selector);
      if (!target) {
        print(`${name} is not on this page.`);
        return;
      }
      if (!keepOpen) close();
      target.scrollIntoView({block: 'start', behavior: 'instant'});
      if (keepOpen) print('Close this panel to explore the playground.');
    }

    // Biographical copy: SITE-V6-BRIEF.md, allowed Davis facts. Open source counts: scripts/portfolio.py.
    const commands = {
      help: ['Show the command list', () => {
        const list = document.createElement('dl');
        list.className = 'dr-terminal-help';
        for (const [name, [description]] of Object.entries(commands)) {
          const term = document.createElement('dt');
          const detail = document.createElement('dd');
          term.textContent = name;
          detail.textContent = description;
          list.append(term, detail);
        }
        appendOutput(list);
      }],
      whoami: ['Meet Davis', () => print('Davis Rens. UC Berkeley degrees in chemistry and physics. Open to remote AI/ML and research engineering roles.', 'See work', '/#work')],
      work: ['See selected work', () => print('Cryogenic operations and cabling at Rigetti Computing. Carbon nanotube device modeling and ML pipelines at Berkeley Lab.', 'See work', '/#work')],
      research: ['Open the research archive', () => print('Two sole-author arXiv papers and 40 Zenodo research entries.', 'Research archive', '/research/')],
      oss: ['See open source work', () => print('65 merged pull requests across 40 open source repositories.', 'GitHub', 'https://github.com/davrens101')],
      fact: ['Draw a sourced science fact', () => {
        if (!facts.length) {
          print('The curiosity cabinet is not loaded.');
          return;
        }
        const {fact} = draw();
        print(fact.text, `Source: ${fact.publisher}`, fact.url);
      }],
      cooldown: ['Jump to the cooldown toy', () => scrollTo('[data-v5="cooldown"]', 'Cooldown')],
      invert: ['Swap black and white', () => {
        const inverted = document.documentElement.classList.toggle('inverted');
        try { sessionStorage.setItem(INVERT_KEY, inverted ? '1' : '0'); } catch { /* Storage can be blocked. */ }
        print(inverted ? 'Black and white swapped.' : 'Default colors restored.');
      }],
      play: ['List toys and jump to the playground', () => {
        print(TOYS);
        scrollTo('#playground', 'The playground', true);
      }],
      clear: ['Clear the terminal output', () => log.replaceChildren()],
      exit: ['Close the terminal', close],
      'sudo make coffee': ['Request a debugging aid', () => print('Permission denied. The kettle has root.')],
      'cd /dev/null': ['Get lost on purpose', () => print('Nothing to see here. Also, not a directory.')]
    };
    const names = Object.keys(commands);

    function run(line) {
      line = line.trim();
      if (!line) return;
      if (history.at(-1) !== line) {
        history.push(line);
        if (history.length > MAX_HISTORY) history.shift();
      }
      historyIndex = history.length;
      input.value = draft = suggested = '';
      print(`> ${line}`, null, null, 'dr-terminal-echo');
      const name = line.toLowerCase().replace(/\s+/g, ' ');
      if (Object.hasOwn(commands, name)) commands[name][1]();
      else print('Unknown command. Try help.');
    }

    function complete() {
      const value = input.value.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!value || value === suggested || names.includes(value)) return false;
      const matches = names.filter(name => name.startsWith(value));
      if (!matches.length) return false;
      if (matches.length === 1) input.value = matches[0];
      else {
        suggested = value;
        print(`Matches: ${matches.join(', ')}`);
      }
      return true;
    }

    print('Type help for commands, or try fact to draw from the curiosity cabinet.');
    launcher.addEventListener('click', open);
    closeButton.addEventListener('click', close);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close();
    });
    dialog.querySelector('form').addEventListener('submit', event => {
      event.preventDefault();
      run(input.value);
      if (dialog.open) input.focus({preventScroll: true});
    });
    dialog.querySelectorAll('.dr-terminal-quick button').forEach(button => {
      button.addEventListener('click', () => run(button.value));
    });
    input.addEventListener('input', () => { suggested = ''; });
    input.addEventListener('keydown', event => {
      if (event.isComposing || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        if (!history.length) return;
        event.preventDefault();
        if (historyIndex === history.length) draft = input.value;
        const delta = event.key === 'ArrowUp' ? -1 : 1;
        historyIndex = Math.min(history.length, Math.max(0, historyIndex + delta));
        input.value = history[historyIndex] ?? draft;
        suggested = '';
      } else if (event.key === 'Tab' && complete()) {
        event.preventDefault();
      }
    });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || event.defaultPrevented) return;
      // showModal makes the underlying page inert. Wrap here to skip browser chrome too.
      const focusable = dialog.querySelectorAll('a[href], button, input, [tabindex="0"]');
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key !== '`' || event.defaultPrevented || event.isComposing || event.repeat ||
          event.ctrlKey || event.altKey || event.metaKey || dialog.open) return;
      const target = event.composedPath()[0];
      if (target instanceof HTMLElement && (target.isContentEditable ||
          target.closest('input, textarea, select, [role="textbox"]'))) return;
      event.preventDefault();
      open();
    });
    document.body.append(launcher, dialog);
  }

  function init() {
    const facts = window.DRFacts || [];
    try {
      if (sessionStorage.getItem(INVERT_KEY) === '1') document.documentElement.classList.add('inverted');
    } catch { /* The preference still works without storage. */ }
    if (facts.length) document.querySelectorAll('[data-v6="fact"]').forEach(root => mountFact(root, facts));
    mountTerminal(facts);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once: true});
  else init();
})();
