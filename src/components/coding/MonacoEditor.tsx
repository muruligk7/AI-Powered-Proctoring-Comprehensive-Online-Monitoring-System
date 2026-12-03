import React, { Suspense, useEffect } from 'react';
import { useTheme } from 'next-themes';
import type { OnMount } from '@monaco-editor/react';

// Monaco lazy-loaded to avoid bundling 2 MB on non-coding pages
const Editor = React.lazy(() => import('@monaco-editor/react'));

const MONACO_LANG: Record<string, string> = {
  python: 'python',
  cpp: 'cpp',
  c: 'c',
  java: 'java',
};

interface MonacoEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  readOnly?: boolean;
}

const EditorFallback = () => (
  <div className="flex h-full items-center justify-center bg-[#1e1e1e]">
    <div className="flex flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <p className="text-sm text-gray-400">Loading editor…</p>
    </div>
  </div>
);

export const MonacoEditor: React.FC<MonacoEditorProps> = ({
  value, onChange, language, readOnly = false,
}) => {
  const { resolvedTheme } = useTheme();
  const monoLang = MONACO_LANG[language] ?? 'python';

  const handleMount: OnMount = (editor, monaco) => {
    // Configure Monaco options after mount
    editor.updateOptions({
      fontFamily: "'Roboto Mono', 'Cascadia Code', Consolas, monospace",
      fontSize: 14,
      lineHeight: 22,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      tabSize: 4,
      insertSpaces: true,
      formatOnPaste: true,
      readOnly,
      renderLineHighlight: 'gutter',
      smoothScrolling: true,
      cursorBlinking: 'smooth',
      bracketPairColorization: { enabled: true },
      padding: { top: 12, bottom: 12 },
    });

    // Extra keybindings: Ctrl+Enter → blur (toolbar handles run)
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      editor.trigger('', 'editor.action.formatDocument', null);
    });
  };

  return (
    <Suspense fallback={<EditorFallback />}>
      <Editor
        height="100%"
        language={monoLang}
        value={value}
        onChange={(v) => onChange(v ?? '')}
        theme={resolvedTheme === 'dark' ? 'vs-dark' : 'vs'}
        onMount={handleMount}
        options={{
          minimap: { enabled: false },
          fontFamily: "'Roboto Mono', Consolas, monospace",
          fontSize: 14,
          readOnly,
        }}
      />
    </Suspense>
  );
};
