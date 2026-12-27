const SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const ANSWER_TIMEOUT_MS = 15_000;
const CLICK_TIMEOUT_MS = 5 * 60_000;

type WidgetOptions = {
  sitekey: string;
  language: string;
  theme: 'light' | 'dark';
  size: 'flexible';
  appearance: 'interaction-only';
  retry: 'never';
  'refresh-timeout': 'never';
  callback: (token: string) => void;
  'before-interactive-callback': () => void;
  'error-callback': (code: string) => boolean;
  'timeout-callback': () => void;
  'unsupported-callback': () => void;
};

export type Turnstile = {
  render: (container: HTMLElement, options: WidgetOptions) => string;
  remove: (widgetId: string) => void;
};

type CaptchaLook = {
  siteKey: string;
  language: string;
  theme: 'light' | 'dark';
};

export async function solveTurnstile(
  container: HTMLElement,
  look: CaptchaLook,
) {
  const turnstile = window.turnstile ?? (await loadTurnstile());
  const widget = document.createElement('div');
  container.append(widget);
  let widgetId = '';
  let deadline: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = (reason: string) => {
        reject(new Error(`Turnstile: ${reason}`));
      };
      deadline = setTimeout(fail, ANSWER_TIMEOUT_MS, 'no answer');
      widgetId = turnstile.render(widget, {
        sitekey: look.siteKey,
        language: look.language,
        theme: look.theme,
        size: 'flexible',
        appearance: 'interaction-only',
        retry: 'never',
        'refresh-timeout': 'never',
        callback: resolve,
        'before-interactive-callback': () => {
          clearTimeout(deadline);
          deadline = setTimeout(fail, CLICK_TIMEOUT_MS, 'no click');
          container.dataset.interactive = '';
        },
        'error-callback': (code) => {
          fail(code);
          return true;
        },
        'timeout-callback': () => {
          fail('left unanswered');
        },
        'unsupported-callback': () => {
          fail('unsupported browser');
        },
      });
    });
  } finally {
    clearTimeout(deadline);
    turnstile.remove(widgetId);
    widget.remove();
    delete container.dataset.interactive;
  }
}

function loadTurnstile() {
  return new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      clearTimeout(deadline);
      script.remove();
      reject(new Error('Turnstile: the script did not load'));
    };
    const deadline = setTimeout(fail, ANSWER_TIMEOUT_MS);
    script.src = SCRIPT_URL;
    script.onerror = fail;
    script.onload = () => {
      clearTimeout(deadline);
      if (window.turnstile) resolve(window.turnstile);
      else fail();
    };
    document.head.append(script);
  });
}
