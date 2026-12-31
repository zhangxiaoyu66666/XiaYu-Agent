import assert from 'node:assert/strict'
import { readdir, readFile, realpath, stat } from 'node:fs/promises'
import { isBuiltin } from 'node:module'
import { basename, dirname, isAbsolute, join, relative, resolve, sep, win32 } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse, tokenizer } from 'acorn'

const defaultSdkRoot = fileURLToPath(new URL('../', import.meta.url))
const packageName = '@xiadev/extension-sdk'
const entries = {
  ".": "index",
  "./fluent": "fluent",
  "./script": "script",
  "./document-binding": "document-binding",
  "./document-edits": "document-edits",
  "./dropdown": "dropdown",
  "./native-controls": "native-controls",
  "./basic-controls": "basic-controls",
  "./variable-list": "variable-list",
  "./localisation-inline": "localisation-inline",
  "./theme": "theme",
  "./ui-controls": "ui-controls",
  "./command": "command",
  "./automation": "automation",
  "./rpc-policy": "rpc-policy",
  "./inline-template": "inline-template",
  "./image-template": "image-template",
  "./provider": "provider"
}
const readJson = async path => JSON.parse(await readFile(path, 'utf8'))
const portable = path => path.split(sep).join('/')
const listedDependencies = manifest => new Set(Object.keys(manifest.dependencies ?? {}))
const licenseFiles = /^(?:licen[cs]e|copying|copyrightnotice|notice)(?:\..+)?$/i
const embeddedNotices = new Map([
  ['@fluentui/web-components', 'FluentUI.txt'],
  ['@microsoft/fast-element', 'FAST.txt'],
])

function inside(root, path) {
  const link = relative(root, path)
  return link === '' || (!isAbsolute(link) && link !== '..' && !link.startsWith('..' + sep))
}

async function containedFile(root, path, label = path) {
  const resolved = await realpath(path).catch(() => null)
  assert.ok(resolved && inside(root, resolved) && (await stat(resolved)).isFile(), 'File must be in the release: ' + label)
  return resolved
}

async function filesUnder(root) {
  const entries = await readdir(root, { withFileTypes: true })
  return (await Promise.all(entries.map(entry => {
    const file = join(root, entry.name)
    assert.ok(entry.isDirectory() || entry.isFile(), 'Release must not contain links or special files: ' + file)
    return entry.isDirectory() ? filesUnder(file) : [file]
  }))).flat()
}

function moduleReferences(source, file) {
  const references = []
  function add(literal) {
    assert.ok(typeof literal?.value === 'string', file + ' requires a literal module specifier')
    assert.ok(!source.slice(literal.start, literal.end).includes('\\'), file + ' uses an escaped module specifier')
    references.push(literal.value)
  }
  const options = { ecmaVersion: 'latest', sourceType: 'module' }
  if (file.endsWith('.d.ts')) {
    // Acorn's tokenizer supports the lexical syntax shared by JS and .d.ts.
    // Declaration files have static import/export clauses and import types.
    const tokens = [...tokenizer(source, options)]
    const label = index => tokens[index]?.type.label
    const identifier = (index, name) => label(index) === 'name' && tokens[index].value === name
    for (let index = 0; index < tokens.length; index += 1) {
      const type = label(index)
      if (type === 'import' && label(index + 1) === 'string') {
        add(tokens[index + 1])
        continue
      }
      if ((type === 'import' || identifier(index, 'require')) && label(index + 1) === '(') {
        assert.ok([')', ','].includes(label(index + 3)), file + ' requires a literal module specifier')
        add(tokens[index + 2])
        continue
      }
      if (type !== 'import' && (type !== 'export' || !['name', '{', '*'].includes(label(index + 1)))) continue
      for (let next = index + 1; next < tokens.length; next += 1) {
        if (identifier(next, 'from') && label(next + 1) === 'string') {
          add(tokens[next + 1])
          break
        }
        if ([';', '=', 'import', 'export'].includes(label(next))) break
      }
    }
    return references
  }

  const pending = [parse(source, options)]
  while (pending.length) {
    const node = pending.pop()
    if (node.source && ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration', 'ImportExpression'].includes(node.type)) add(node.source)
    if (node.type === 'CallExpression') {
      const { callee } = node
      if (callee.type === 'Identifier' && callee.name === 'require') add(node.arguments[0])
      if (callee.type === 'MemberExpression' && (callee.property.name ?? callee.property.value) === 'resolve'
        && (callee.object.name === 'require' || callee.object.meta?.name === 'import')) add(node.arguments[0])
    }
    for (const child of Object.values(node).flat()) {
      if (child && typeof child === 'object' && child.type) pending.push(child)
    }
  }
  return references
}

function dependenciesForSpecifier(specifier) {
  const parts = specifier.split('/')
  return parts.slice(0, specifier.startsWith('@') ? 2 : 1).join('/')
}

async function verifyModules(files, root, dependencies, { browserRoot, packageImports = new Set() } = {}) {
  const used = new Set()
  for (const file of files) {
    const path = portable(relative(root, file))
    const code = await readFile(file, 'utf8')
    for (const [, reference] of code.matchAll(/<reference\s+(?:path|types)=["']([^"']+)["']/g)) {
      assert.fail(path + ' uses a triple-slash reference: ' + reference)
    }
    for (const specifier of moduleReferences(code, path)) {
      assert.ok(!specifier.includes('\\') && !specifier.includes('%') && !specifier.includes('\0'),
        path + ' imports a nonportable specifier: ' + specifier)
      if (specifier.startsWith('.')) {
        const target = resolve(dirname(file), specifier)
        assert.ok(inside(root, target), path + ' imports outside the release: ' + specifier)
        const resolved = file.endsWith('.d.ts') && specifier.endsWith('.js') ? target.replace(/\.js$/, '.d.ts') : target
        await containedFile(root, resolved, path + ' imports ' + specifier)
      } else if (isBuiltin(specifier)) {
        assert.ok(!file.endsWith('.d.ts') && (!browserRoot || !inside(browserRoot, file)),
          path + ' uses a Node built-in: ' + specifier)
      } else if (!packageImports.has(specifier)) {
        assert.ok(!win32.isAbsolute(specifier) && !specifier.includes(':') && !specifier.startsWith('#'),
          path + ' imports a private or absolute specifier: ' + specifier)
        const name = dependenciesForSpecifier(specifier)
        assert.ok(dependencies.has(name), path + ' imports an undeclared dependency: ' + specifier)
        used.add(name)
      }
    }
  }
  return used
}

export async function packageNotice(packageDirectory, manifest, { noticeRoot } = {}) {
  assert.ok(['MIT', 'ISC', '0BSD', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause'].includes(manifest.license),
    'Unsupported dependency license for ' + manifest.name + ': ' + manifest.license)
  const notices = (await readdir(packageDirectory)).filter(file => licenseFiles.test(file)).sort()
  if (!notices.length && embeddedNotices.has(manifest.name) && noticeRoot) {
    const fallback = await readFile(join(noticeRoot, embeddedNotices.get(manifest.name)), 'utf8')
    assert.match(fallback, /MIT License[\s\S]+Copyright \(c\) Microsoft Corporation/, 'Incorrect fallback notice: ' + manifest.name)
    return fallback.trim()
  }
  assert.ok(notices.length, 'Missing installed license notice for ' + manifest.name)
  return (await Promise.all(notices.map(file => readFile(join(packageDirectory, file), 'utf8')))).map(notice => notice.trim()).join('\n\n')
}

async function installedNotices(root, manifest) {
  const requirements = Object.entries(manifest.dependencies)
  return await Promise.all(requirements.map(async ([name, version]) => {
    let cursor = root
    for (;;) {
      const location = join(cursor, 'node_modules', ...name.split('/'))
      const metadata = await readJson(join(location, 'package.json')).catch(error => {
        if (error.code !== 'ENOENT') throw error
      })
      if (metadata) {
        assert.equal(metadata.name, name)
        assert.equal(metadata.version, version, 'Installed version differs from the release declaration for ' + name)
        const notice = await packageNotice(location, metadata, { noticeRoot: join(root, 'author-kit', 'licenses') })
        assert.ok(notice.includes('Copyright') || notice.includes('copyright'), 'Missing copyright notice for ' + name)
        return { name, license: metadata.license }
      }
      const parent = dirname(cursor)
      assert.notEqual(parent, cursor, 'Install the declared dependency before verification: ' + name)
      cursor = parent
    }
  }))
}

async function verifyImageStyleTool(root) {
  const requirements = await readFile(join(root, 'tools', 'requirements-image-style.txt'), 'utf8')
  const distributions = new Map([['PIL', 'Pillow'], ['psd_tools', 'psd-tools']])
  const tool = await readFile(join(root, 'tools', 'compile-image-style.py'), 'utf8')
  const stdlib = new Set(['argparse', 'json', 're', 'tempfile', 'pathlib'])
  for (const [, name] of tool.matchAll(/^(?:from|import)\s+([A-Za-z_]\w*)/gm)) {
    if (stdlib.has(name)) continue
    const distribution = distributions.get(name)
    assert.ok(distribution && requirements.split(/\r?\n/).includes(distribution),
      'Undeclared dependency in compile-image-style.py: ' + name)
  }
}

export async function verifySdkRelease({ sdkRoot = defaultSdkRoot, authorKitRoot, checkInstalled = false } = {}) {
  const root = await realpath(sdkRoot)
  const manifest = await readJson(join(root, 'package.json'))
  assert.equal(manifest.name, packageName)
  assert.match(manifest.version, /^2\.0\.\d+$/u)
  assert.equal(manifest.license, 'MIT')
  const license = await readFile(await containedFile(root, join(root, 'LICENSE')), 'utf8')
  assert.match(license, /^MIT License\r?\n[\s\S]*Copyright \(c\) \d{4} XiaYu Agent contributors/)
  assert.match(license, /The above copyright notice and this permission notice/)
  assert.equal(manifest.types, './types/index.d.ts')
  assert.deepEqual(Object.keys(manifest.exports), Object.keys(entries))
  for (const [subpath, declaration] of Object.entries(entries)) {
    const entry = manifest.exports[subpath]
    assert.deepEqual(Object.keys(entry), ['types', 'import', 'default'])
    assert.equal(entry.types, './types/' + declaration + '.d.ts')
    assert.equal(entry.import, entry.default)
    assert.match(entry.import, /^\.\/src\/[\w-]+\.js$/)
    await Promise.all([entry.types, entry.import].map(file => containedFile(root, resolve(root, file))))
  }

  const shipped = ['src', 'types', 'schemas', 'tools', 'docs', 'author-kit/licenses', 'validateManifest.mjs', 'LICENSE', 'README.md']
  for (const name of ['saved-worlds', 'inline-tools']) {
    await containedFile(root, join(root, 'docs', name + '.md'))
  }
  assert.deepEqual([...manifest.files].sort(), shipped.sort(), 'npm must publish only SDK authoring material')
  for (const notice of embeddedNotices.values()) {
    await containedFile(root, join(root, 'author-kit', 'licenses', notice))
  }
  const [sources, declarations, tools] = await Promise.all(['src', 'types', 'tools'].map(path => filesUnder(join(root, path))))
  assert.ok(sources.every(file => file.endsWith('.js')) && declarations.every(file => file.endsWith('.d.ts')))
  const dependencies = listedDependencies(manifest)
  const used = await verifyModules([...sources, ...declarations, ...tools.filter(file => file.endsWith('.mjs')),
    join(root, 'validateManifest.mjs')], root, dependencies, { browserRoot: join(root, 'src') })
  assert.deepEqual([...used].sort(), [...dependencies].sort(), 'The SDK must declare exactly its own JavaScript dependencies')
  await verifyImageStyleTool(root)

  if (authorKitRoot) {
    const kitRoot = await realpath(authorKitRoot)
    const kitManifest = await readJson(join(kitRoot, 'package.json'))
    const kitDependencies = new Set([...Object.keys(kitManifest.devDependencies ?? {}), ...listedDependencies(kitManifest)])
    const expected = new Set([...dependencies, 'esbuild'])
    assert.deepEqual([...kitDependencies].sort(), [...expected].sort(), 'Author Kit dependencies diverged from the SDK and builder')
    for (const name of dependencies) {
      assert.equal(kitManifest.devDependencies?.[name] ?? kitManifest.dependencies?.[name], manifest.dependencies[name])
    }
    for (const notice of embeddedNotices.values()) {
      await containedFile(kitRoot, join(kitRoot, 'licenses', notice))
    }
    await verifyModules([join(kitRoot, 'build-xiapack.mjs')], kitRoot, kitDependencies)
    const examples = await filesUnder(join(kitRoot, 'examples'))
    await verifyModules(examples.filter(file => /[\\/]src[\\/].+\.[cm]?js$/i.test(file)), kitRoot, kitDependencies,
      { packageImports: new Set(Object.keys(entries).map(subpath => packageName + (subpath === '.' ? '' : subpath.slice(1)))) })
    for (const directory of ['apps', 'src-tauri']) {
      const hostFiles = await filesUnder(join(kitRoot, directory)).catch(error => {
        if (error.code !== 'ENOENT') throw error
        return []
      })
      const allowedPublicSchema = 'apps/xia-agent-ui/src/pet/pet-behavior.schema.json'
      assert.ok(hostFiles.every(file => portable(relative(kitRoot, file)) === allowedPublicSchema),
        'Author Kit contains application files under ' + directory)
    }
  }
  const notices = checkInstalled ? await installedNotices(root, manifest) : []
  return { version: manifest.version, sourceFiles: sources.length, declarationFiles: declarations.length, notices }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const args = process.argv.slice(2)
  const options = {}
  while (args.length) {
    const arg = args.shift()
    if (arg === '--installed') options.checkInstalled = true
    else if (arg === '--author-kit') {
      options.authorKitRoot = args.shift()
      assert.ok(options.authorKitRoot, '--author-kit requires the exported kit directory')
      options.sdkRoot = join(options.authorKitRoot, 'packages', 'xiapack-sdk')
    } else assert.fail('Unknown SDK release option: ' + arg)
  }
  const { version, sourceFiles, declarationFiles, notices } = await verifySdkRelease(options)
  console.log('Verified SDK ' + version + ' MIT, ' + sourceFiles + ' runtime modules, ' + declarationFiles + ' declarations'
    + (notices.length ? ', ' + notices.map(({ name, license }) => name + ' ' + license).join(', ') : '')
    + (options.authorKitRoot ? ', and Author Kit' : ''))
}
