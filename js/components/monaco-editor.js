/**
 * Reusable Monaco Editor Wrapper (VS Code Core).
 * Loads Monaco v0.52.2 from jsDelivr CDN, provides syntax highlighting,
 * IntelliSense auto-completion, code formatting, and live theme syncing.
 */

const MONACO_CDN = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min';
let loaderPromise = null;

function loadMonacoAMD() {
  if (loaderPromise) return loaderPromise;

  loaderPromise = new Promise((resolve, reject) => {
    if (window.monaco) {
      resolve(window.monaco);
      return;
    }

    const script = document.createElement('script');
    script.src = `${MONACO_CDN}/vs/loader.js`;
    script.async = true;
    script.onload = () => {
      window.require.config({ paths: { vs: `${MONACO_CDN}/vs` } });
      window.require(
        ['vs/editor/editor.main'],
        () => resolve(window.monaco),
        (err) => reject(err)
      );
    };
    script.onerror = () => reject(new Error('Could not load Monaco Editor from CDN.'));
    document.head.appendChild(script);
  });

  return loaderPromise;
}

const LANG_MAP = {
  javascript: 'javascript',
  python: 'python',
  cpp: 'cpp',
  c: 'c',
  java: 'java',
  typescript: 'typescript',
  go: 'go',
  rust: 'rust'
};

export async function createMonacoEditor(container, {
  value = '',
  language = 'javascript',
  onChange = null
} = {}) {
  const monaco = await loadMonacoAMD();
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';

  const editor = monaco.editor.create(container, {
    value,
    language: LANG_MAP[language] || 'javascript',
    theme: isLight ? 'vs' : 'vs-dark',
    fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
    fontSize: 14,
    lineHeight: 22,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
    formatOnPaste: true,
    suggestOnTriggerCharacters: true,
    quickSuggestions: true,
    wordWrap: 'on',
    padding: { top: 12, bottom: 12 }
  });

  if (typeof onChange === 'function') {
    editor.onDidChangeModelContent(() => onChange(editor.getValue()));
  }

  // Sync editor theme when user toggles dark/light mode
  const themeObserver = new MutationObserver(() => {
    const light = document.documentElement.getAttribute('data-theme') === 'light';
    monaco.editor.setTheme(light ? 'vs' : 'vs-dark');
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  return {
    getValue: () => editor.getValue(),
    setValue: (next) => editor.setValue(next ?? ''),
    setLanguage: (lang) => {
      const model = editor.getModel();
      if (model) monaco.editor.setModelLanguage(model, LANG_MAP[lang] || 'javascript');
    },
    format: async () => {
      const action = editor.getAction('editor.action.formatDocument');
      if (action) await action.run();
    },
    dispose: () => {
      themeObserver.disconnect();
      editor.dispose();
    }
  };
}
