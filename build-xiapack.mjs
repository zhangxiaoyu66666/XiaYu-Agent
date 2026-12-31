import { readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve, dirname, relative, isAbsolute, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { loadXiapackManifestValidator } from './packages/xiapack-sdk/validateManifest.mjs'
import { packageNotice, verifySdkRelease } from './packages/xiapack-sdk/tools/verify-sdk-release.mjs'

const [directory] = process.argv.slice(2)
if (!directory) throw Error('Usage: node build-xiapack.mjs <plugin-directory>')

const sdk = new URL('./packages/xiapack-sdk/', import.meta.url)
const plugin = resolve(directory)
const packageRoot = resolve(plugin, 'package')
const readJson = async path => JSON.parse(await readFile(path, 'utf8'))
const [manifest, validator, sdkManifest] = await Promise.all([
  readJson(resolve(packageRoot, 'manifest.json')),
  loadXiapackManifestValidator(),
  readJson(new URL('package.json', sdk)),
  verifySdkRelease({ checkInstalled: true, authorKitRoot: fileURLToPath(new URL('.', import.meta.url)) }),
])
validator.assertValid(manifest)

if (manifest.entrypoints.ui) {
  const entryHtml = await realpath(resolve(packageRoot, manifest.entrypoints.ui))
  const packagePath = await realpath(packageRoot)
  const entryRelative = relative(packagePath, entryHtml)
  if (!entryRelative || entryRelative === '..' || entryRelative.startsWith(`..${sep}`) || isAbsolute(entryRelative)) {
    throw Error('The UI entry must be a file inside package/.')
  }
  await readFile(entryHtml)
  // esbuild resolves aliases from absWorkingDir. An author importing a shared
  // dependency or one of its exported subpaths must use the same instance as
  // the SDK, even when the plugin lives outside the kit with its own install.
  const kit = fileURLToPath(new URL('.', import.meta.url))
  const result = await build({
    absWorkingDir: kit,
    entryPoints: [resolve(plugin, 'src/main.js')],
    outfile: resolve(dirname(entryHtml), 'extension.js'),
    bundle: true,
    minifyWhitespace: true,
    legalComments: 'eof',
    metafile: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    alias: {
      ...Object.fromEntries(Object.keys(sdkManifest.dependencies).map(name => [name, name])),
      ...Object.fromEntries(Object.entries(sdkManifest.exports).map(([entry, target]) => [
        sdkManifest.name + (entry === '.' ? '' : entry.slice(1)), fileURLToPath(new URL(target.import, sdk)),
      ])),
    },
  })
  const runtimeRoot = fileURLToPath(new URL('src/', sdk)).replaceAll('\\', '/')
  const inputs = new Set(Object.values(result.metafile.outputs).flatMap(output => Object.entries(output.inputs)
    .filter(([, { bytesInOutput }]) => bytesInOutput > 0)
    .map(([file]) => resolve(kit, file).replaceAll('\\', '/'))))
  if ([...inputs].some(file => file.startsWith(runtimeRoot))) {
    await writeFile(resolve(packageRoot, 'LICENSE.sdk'), await readFile(new URL('LICENSE', sdk)))
  }
  const dependencyPaths = new Set([...inputs].map(file => /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(file)?.[1]).filter(Boolean))
  const sections = new Map()
  for (const dependency of [...dependencyPaths].sort()) {
    const metadata = await readJson(resolve(dependency, 'package.json'))
    const notice = await packageNotice(dependency, metadata, { noticeRoot: fileURLToPath(new URL('licenses/', import.meta.url)) })
    const name = metadata.name
    const target = name === 'prismjs' ? 'LICENSE.prismjs'
      : /^(?:@fluentui\/|@microsoft\/fast-element$|tslib$)/.test(name) ? 'LICENSE.fluent' : 'LICENSE.dependencies'
    const text = name + ' ' + metadata.version + ' (' + metadata.license + ')\n\n' + notice
    sections.set(target, [...(sections.get(target) ?? []), text])
  }
  await Promise.all([...sections].map(([file, entries]) => writeFile(resolve(packageRoot, file + '.txt'), entries.join('\n\n') + '\n')))
}

process.stdout.write(`Validated ${manifest.id} ${manifest.version}\n`)
