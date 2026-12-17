function escapeRegex(value = '') {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSearchRegex(rawValue) {
  if (!rawValue || typeof rawValue !== 'string') {
    return null;
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return null;
  }

  const escaped = escapeRegex(trimmed);
  if (!escaped) {
    return null;
  }

  return {
    regex: escaped,
    options: 'i',
  };
}

module.exports = { escapeRegex, buildSearchRegex };
