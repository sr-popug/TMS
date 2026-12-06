/**
 * Минимальный allow-list санитайзер HTML.
 * Нужен для контента из rich-text редактора (tiptap), который рендерится
 * через dangerouslySetInnerHTML. Без внешних зависимостей.
 */

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'del',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'code',
  'pre',
  'span',
  'a',
  'hr',
]);

// Теги, которые удаляются вместе с содержимым.
const DANGEROUS_CONTAINERS =
  'script|style|iframe|object|template|noscript|svg|math|form|textarea|select|button';
// Void-теги: закрывающего тега у них нет, удаляем одиночный тег.
const DANGEROUS_VOID = 'embed|link|meta|base|input';

const SAFE_COLOR =
  /^(?:#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([0-9.,%\s/deg-]+\)|var\(--[a-zA-Z0-9-]+\))$/;

const ATTR_RE =
  /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

function escapeText(text: string): string {
  return text
    .replace(/&(?![a-zA-Z]+;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeAttributes(tag: string, rawAttrs: string): string {
  const result: string[] = [];
  let match: RegExpExecArray | null;

  ATTR_RE.lastIndex = 0;
  while ((match = ATTR_RE.exec(rawAttrs))) {
    const name = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? '';

    if (name === 'style') {
      // Из стилей разрешаем только безопасный цвет.
      const color = value.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i)?.[1]?.trim();
      if (color && SAFE_COLOR.test(color)) {
        result.push(`style="color:${escapeAttr(color)}"`);
      }
      continue;
    }

    if (tag === 'a' && name === 'href') {
      if (/^(https?:\/\/|mailto:)/i.test(value)) {
        result.push(`href="${escapeAttr(value)}"`);
      }
      continue;
    }

    if (tag === 'a' && name === 'target' && value === '_blank') {
      result.push('target="_blank"');
    }
  }

  if (tag === 'a' && result.some(attr => attr.startsWith('href='))) {
    result.push('rel="noopener noreferrer"');
  }

  return result.length ? ' ' + result.join(' ') : '';
}

export function sanitizeHtml(input: string | null | undefined): string {
  if (!input) return '';

  let html = input.replace(/<!--[\s\S]*?-->/g, '');

  html = html.replace(
    new RegExp(`<(?:${DANGEROUS_VOID})\\b[^>]*>`, 'gi'),
    '',
  );

  html = html.replace(
    new RegExp(
      `<(?:${DANGEROUS_CONTAINERS})\\b[\\s\\S]*?(?:</(?:${DANGEROUS_CONTAINERS})\\s*>|$)`,
      'gi',
    ),
    '',
  );

  const tagRe =
    /<\/?([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)\/?>/g;

  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRe.exec(html))) {
    out += escapeText(html.slice(lastIndex, match.index));
    lastIndex = tagRe.lastIndex;

    const [full, rawName, rawAttrs] = match;
    const name = rawName.toLowerCase();

    if (!ALLOWED_TAGS.has(name)) continue;

    if (full.startsWith('</')) {
      out += `</${name}>`;
    } else {
      out += `<${name}${sanitizeAttributes(name, rawAttrs)}>`;
    }
  }

  out += escapeText(html.slice(lastIndex));
  return out;
}
