const COMBINING_MARKS_REGEX = /[\u0300-\u036f]/g;
const SEPARATOR_REGEX = /[\s_-]+/;

function isAsciiLetterOrDigit(char: string): boolean {
  return /^[a-z0-9]$/i.test(char);
}

function isCjkCharacter(char: string): boolean {
  return /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/u.test(char);
}

function sanitizeAsciiToken(token: string): string {
  return token
    .normalize("NFKD")
    .replace(COMBINING_MARKS_REGEX, "")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .trim()
    .split(SEPARATOR_REGEX)
    .filter(Boolean)
    .join("-")
    .toLowerCase();
}

function toCjkToken(char: string): string {
  const codePoint = char.codePointAt(0);

  if (!codePoint) {
    return "";
  }

  return `u${codePoint.toString(16)}`;
}

export function generateSlug(name: string): string {
  const trimmedName = name.trim();

  if (!trimmedName) {
    return `canyon-${Date.now()}`;
  }

  const tokens: string[] = [];
  let asciiBuffer = "";

  const flushAsciiBuffer = () => {
    const sanitized = sanitizeAsciiToken(asciiBuffer);
    if (sanitized) {
      tokens.push(sanitized);
    }
    asciiBuffer = "";
  };

  for (const char of trimmedName) {
    if (isAsciiLetterOrDigit(char)) {
      asciiBuffer += char;
      continue;
    }

    if (/[-_\s]/.test(char)) {
      asciiBuffer += " ";
      continue;
    }

    const sanitizedChar = sanitizeAsciiToken(char);
    if (sanitizedChar) {
      asciiBuffer += ` ${sanitizedChar}`;
      continue;
    }

    if (isCjkCharacter(char)) {
      flushAsciiBuffer();
      tokens.push(toCjkToken(char));
      continue;
    }

    flushAsciiBuffer();
  }

  flushAsciiBuffer();

  const slug = tokens.join("-").replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase();

  return slug || `canyon-${Date.now()}`;
}
