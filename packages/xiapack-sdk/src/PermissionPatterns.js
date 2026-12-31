import picomatch from 'picomatch'

// Project path safety is checked by the host. Evaluate the same permission
// globs during packaging, before the package can reach the native installer.
export function permissionPatterns(patterns) {
  const matchers = patterns.map(pattern => picomatch(pattern, { dot: true, nocase: true, noext: true, nonegate: true }))
  return file => matchers.some(matches => matches(file))
}
