// "npm run app": builds the Mac app and puts it in Applications
import { execFileSync as run } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const NAME = 'Situation Room', ID = 'local.situation-room', out = join('.compare', NAME + '.app'), c = join(out, 'Contents'), dest = join('/Applications', NAME + '.app');
if (existsSync(dest) && !readFileSync(join(dest, 'Contents/Info.plist'), 'utf8').includes(ID)) throw new Error(`${dest} is a different app; not replacing it`);
rmSync(out, { recursive: true, force: true });
for (const d of ['MacOS', 'Resources/app']) mkdirSync(join(c, d), { recursive: true });
run('npx', ['vite', 'build'], { stdio: 'ignore' });
for (const d of ['dist', 'server']) cpSync(d, join(c, 'Resources/app', d), { recursive: true });
mkdirSync(join(c, 'Resources/app/src'), { recursive: true });
copyFileSync('src/places.js', join(c, 'Resources/app/src/places.js')); // the server uses it too
copyFileSync('mac/server.mjs', join(c, 'Resources/app/server.mjs'));
writeFileSync(join(c, 'Resources/app/package.json'), '{"type":"module"}');
writeFileSync(join(c, 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>${NAME}</string><key>CFBundleIdentifier</key><string>${ID}</string>
<key>CFBundleExecutable</key><string>app</string><key>CFBundleIconFile</key><string>icon</string>
<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.0</string>
<key>LSMinimumSystemVersion</key><string>13.0</string><key>NSHighResolutionCapable</key><true/>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>`);
// Icon: the map with one story dot
const set = join('.compare', 'icon.iconset');
mkdirSync(set, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' }), map = readFileSync('public/assets/world.svg').toString('base64');
for (const [px, names] of [[16, ['16x16']], [32, ['16x16@2x', '32x32']], [64, ['32x32@2x']], [128, ['128x128']], [256, ['128x128@2x', '256x256']], [512, ['256x256@2x', '512x512']], [1024, ['512x512@2x']]]) {
  const p = await b.newPage({ viewport: { width: px, height: px } }), v = n => n * px / 1024 + 'px';
  await p.setContent(`<body style="margin:0;background:transparent"><div style="position:absolute;inset:${v(100)};border-radius:${v(185)};background:#0D0D0D;overflow:hidden"><img src="data:image/svg+xml;base64,${map}" style="position:absolute;left:${v(-660)};top:${v(-20)};width:${v(2000)};height:${v(1232)};transform:scaleY(.8);transform-origin:top;filter:brightness(1.8)"><div style="position:absolute;left:${v(310)};top:${v(300)};width:${v(200)};height:${v(200)};border-radius:50%;background:#FFD23F"></div></div>`);
  await p.waitForTimeout(150);
  for (const n of names) await p.screenshot({ path: join(set, `icon_${n}.png`), omitBackground: true });
}
await b.close();
run('iconutil', ['-c', 'icns', set, '-o', join(c, 'Resources/icon.icns')]);
run('swiftc', ['-O', 'mac/main.swift', '-o', join(c, 'MacOS/app')], { stdio: 'inherit' });
run('codesign', ['--force', '--sign', '-', out], { stdio: 'ignore' });
// The key and watchlist live outside the app, so rebuilding never touches them
const home = join(homedir(), 'Library/Application Support', NAME);
mkdirSync(home, { recursive: true });
for (const [from, to] of [['.env', '.env'], ['.data/watchlist.json', 'watchlist.json']]) if (existsSync(from) && !existsSync(join(home, to))) { copyFileSync(from, join(home, to)); chmodSync(join(home, to), 0o600); }
rmSync(dest, { recursive: true, force: true });
run('ditto', [out, dest]);
rmSync(out, { recursive: true });
console.log('built', dest);
