/**
 * Runtime environment validation.
 * Call this once at app startup to catch misconfigured environments early.
 */
export function validateEnv(): void {
  const required = [
    'VITE_SUPABASE_URL',
    'VITE_SUPABASE_PUBLISHABLE_KEY',
  ] as const;

  const missing: string[] = [];

  for (const key of required) {
    const value = import.meta.env[key];
    if (!value || value.trim() === '') {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    const msg = [
      '[APPCOM] ❌ Missing required environment variables:',
      ...missing.map((k) => `  • ${k}`),
      '',
      'Copy .env.example to .env and fill in the values.',
      'Do NOT prefix GROQ_API_KEY with VITE_ — it must stay server-side.',
    ].join('\n');

    console.error(msg);

    // In development, show a visible banner in the page
    if (import.meta.env.DEV) {
      const banner = document.createElement('div');
      banner.style.cssText = [
        'position:fixed', 'top:0', 'left:0', 'right:0', 'z-index:99999',
        'background:#ef4444', 'color:#fff', 'padding:12px 24px',
        'font-family:monospace', 'font-size:13px', 'white-space:pre',
      ].join(';');
      banner.textContent = msg;
      document.body.prepend(banner);
    }
  }
}
