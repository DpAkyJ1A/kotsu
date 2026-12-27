import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { solveTurnstile, type Turnstile } from './turnstile';

const LOOK = { siteKey: 'site-key', language: 'ru', theme: 'dark' } as const;

type Options = Parameters<Turnstile['render']>[1];

let container: HTMLElement;

function turnstileThat(answer: (options: Options) => void) {
  const turnstile = {
    render: vi.fn<Turnstile['render']>((_, options) => {
      answer(options);
      return 'widget-1';
    }),
    remove: vi.fn<Turnstile['remove']>(),
  };
  window.turnstile = turnstile;
  return turnstile;
}

function lastScript() {
  const script = document.head.querySelector<HTMLScriptElement>(
    'script[src^="https://challenges.cloudflare.com/"]',
  );
  if (!script) throw new Error('The Turnstile script was not added');
  return script;
}

beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete window.turnstile;
  container.remove();
});

describe('solveTurnstile', () => {
  test('gives the token and takes the widget away', async () => {
    const turnstile = turnstileThat(({ callback }) => {
      callback('token');
    });

    await expect(solveTurnstile(container, LOOK)).resolves.toBe('token');

    expect(turnstile.render.mock.lastCall?.[1]).toMatchObject({
      sitekey: 'site-key',
      language: 'ru',
      theme: 'dark',
      appearance: 'interaction-only',
    });
    expect(turnstile.remove).toHaveBeenCalledWith('widget-1');
    expect(container).toBeEmptyDOMElement();
  });

  test.for([
    {
      name: 'refuses',
      answer: (options: Options) => options['error-callback']('300010'),
    },
    {
      name: 'asked and got no click',
      answer: (options: Options) => {
        options['timeout-callback']();
      },
    },
    {
      name: 'does not know this browser',
      answer: (options: Options) => {
        options['unsupported-callback']();
      },
    },
  ])('fails when Turnstile $name', async ({ answer }) => {
    const turnstile = turnstileThat(answer);

    await expect(solveTurnstile(container, LOOK)).rejects.toThrow('Turnstile');

    expect(turnstile.remove).toHaveBeenCalledWith('widget-1');
  });

  test('gives up after 15 seconds of silence', async () => {
    vi.useFakeTimers();
    turnstileThat(() => undefined);
    const solving = expect(solveTurnstile(container, LOOK)).rejects.toThrow(
      'no answer',
    );

    await vi.advanceTimersByTimeAsync(15_000);

    await solving;
  });

  test('waits for a person who has to click, and marks the slot until then', async () => {
    vi.useFakeTimers();
    let options: Options | undefined;
    turnstileThat((given) => {
      options = given;
    });
    const solving = solveTurnstile(container, LOOK);
    options?.['before-interactive-callback']();
    expect(container).toHaveAttribute('data-interactive');

    await vi.advanceTimersByTimeAsync(60_000);
    options?.callback('token');

    await expect(solving).resolves.toBe('token');
    expect(container).not.toHaveAttribute('data-interactive');
  });
});

test('gives up on a click that never comes', async () => {
  vi.useFakeTimers();
  turnstileThat((options) => {
    options['before-interactive-callback']();
  });
  const solving = expect(solveTurnstile(container, LOOK)).rejects.toThrow(
    'no click',
  );

  await vi.advanceTimersByTimeAsync(5 * 60_000);

  await solving;
});

describe('the Turnstile script', () => {
  beforeEach(() => {
    const append = document.head.append.bind(document.head);
    vi.spyOn(document.head, 'append').mockImplementation((script) => {
      if (script instanceof HTMLScriptElement) script.type = 'text/plain';
      append(script);
    });
  });

  test('loads with the first captcha', async () => {
    const solving = solveTurnstile(container, LOOK);
    const script = lastScript();
    turnstileThat(({ callback }) => {
      callback('token');
    });

    script.dispatchEvent(new Event('load'));

    await expect(solving).resolves.toBe('token');
    script.remove();
  });

  test('blocked, fails and leaves the way clear for the next try', async () => {
    const solving = solveTurnstile(container, LOOK);

    lastScript().dispatchEvent(new Event('error'));

    await expect(solving).rejects.toThrow('did not load');
    expect(lastScript).toThrow('was not added');
  });
});
