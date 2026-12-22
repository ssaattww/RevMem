#!/usr/bin/env bash
# CI only: use the ordinary VS Code downloaded earlier in this Ubuntu job and the packaged VSIX.
# Evidence goes to the CI log; failures are also retained by the job’s existing diagnostic upload.
set -euo pipefail
die(){ echo "normal-restart: $*" >&2; exit 1; }
[[ ${EUID} != 0 && -n ${DISPLAY:-} ]] || die "requires a non-root runner under Xvfb"
out=$(realpath -m "${1:?path for new jsonl evidence}"); [[ ! -e "$out" ]] || die "evidence path already exists"
# @vscode/test-electron 3.0.0: the sibling bin/code is the CLI, not the Electron binary.
desktop_binary() {
  local executable="$1/vscode-linux-x64-1.130.0/code"
  [[ -f "$executable" && -x "$executable" ]] || die "missing or non-executable VS Code desktop binary: $executable"
  realpath "$executable"
}
t=$(mktemp -d); trap 'rm -rf -- "$t"' EXIT
fixture="$t/cache/vscode-linux-x64-1.130.0"
mkdir -p "$fixture/bin"
touch "$fixture/code" "$fixture/bin/code"
chmod +x "$fixture/code" "$fixture/bin/code"
[[ "$(desktop_binary "$t/cache")" == "$(realpath "$fixture/code")" ]] || die "selected the CLI instead of desktop"
code=$(desktop_binary .vscode-test)
shopt -s nullglob; packages=(test-output/user-validation/*.vsix); [[ ${#packages[@]} == 1 ]] || die "expected one VSIX; found ${#packages[@]}"
mkdir -p "$t"/{ext/taiga.review-range-tracker,ext/local.revmem-normal-probe,ws/.vscode,user}
unzip -q "${packages[0]}" 'extension/*' -d "$t/pkg"
cp -a "$t/pkg/extension/." "$t/ext/taiga.review-range-tracker/"
printf '%s\n' '{"editor.fontSize":15}' > "$t/ws/.vscode/settings.json"
cp "$t/ws/.vscode/settings.json" "$t/original"
git -C "$t/ws" init -q
git -C "$t/ws" add .vscode/settings.json
git -C "$t/ws" -c user.name=Fixture -c user.email=fixture@example.invalid commit -qm fixture
echo '{"name":"revmem-normal-probe","publisher":"local","version":"0.0.1","engines":{"vscode":"^1.125.0"},"main":"./probe.cjs","activationEvents":["onStartupFinished"],"extensionDependencies":["taiga.review-range-tracker"]}' > "$t/ext/local.revmem-normal-probe/package.json"
cat > "$t/ext/local.revmem-normal-probe/probe.cjs" <<'JS'
const vscode=require('vscode'), fs=require('node:fs'), path=require('node:path');
exports.activate=async ctx=>{
  const phase=process.env.REVMEM_NORMAL_PHASE, dir=process.env.REVMEM_PROBE_ROOT;
  try{
    if(ctx.extensionMode!==vscode.ExtensionMode.Production) throw Error('not Production');
    if(vscode.version!=='1.130.0') throw Error('unexpected VS Code '+vscode.version);
    if(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath!==path.join(dir,'ws')) throw Error('wrong fixture');
    const product=vscode.extensions.getExtension('taiga.review-range-tracker');
    if(!product || fs.realpathSync(product.extensionPath)!==fs.realpathSync(path.join(dir,'ext','taiga.review-range-tracker'))) throw Error('wrong product');
    const api=await product.activate(); if(api?.getGlobalLayerVisibilityForTest) throw Error('product test API available');
    if(!vscode.workspace.getConfiguration('reviewRange').get('showGlobalReviewed',true)) throw Error('unexpected default');
    await vscode.commands.executeCommand('reviewRange.toggleGlobalLayer');
    fs.writeFileSync(path.join(dir,'phase'+phase+'.json'), JSON.stringify({phase,pid:process.pid,version:vscode.version,production:true}));
  }catch(e){ fs.writeFileSync(path.join(dir,'error'),String(e.stack??e)); }
  setTimeout(()=>{void vscode.commands.executeCommand('workbench.action.quit');},100);
};
JS
for phase in 1 2; do
  echo "normal-restart: launching phase $phase (isolated profile)" >&2
  status=0
  # Use the Electron binary, not bin/code's CLI wrapper. The timeout includes graceful shutdown.
  REVMEM_PROBE_ROOT="$t" REVMEM_NORMAL_PHASE="$phase" timeout -k 5s 120s "$code" --new-window --disable-workspace-trust --skip-welcome --skip-release-notes --disable-updates --user-data-dir "$t/user" --extensions-dir "$t/ext" "$t/ws" || status=$?
  if [[ -f "$t/error" ]]; then cat "$t/error" >&2; exit 1; fi
  [[ $status == 0 ]] || die "phase $phase: VS Code exited $status"
  [[ -s "$t/phase$phase.json" ]] || die "phase $phase: probe never reported completion"
  cmp "$t/original" "$t/ws/.vscode/settings.json"
  node --input-type=module - "$t" "$phase" <<'JS' >> "$out"
import {pathToFileURL} from 'node:url';import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
const [root,phase]=process.argv.slice(2), load=n=>JSON.parse(fs.readFileSync(path.join(root,'phase'+n+'.json'),'utf8'));
const data=load(phase);if(phase==='2') assert.notEqual(load(1).pid,data.pid);
const dir=path.join(root,'user/User/workspaceStorage');
const matches=fs.readdirSync(dir).filter(s=>fs.existsSync(path.join(dir,s,'workspace.json'))&&JSON.parse(fs.readFileSync(path.join(dir,s,'workspace.json'),'utf8')).folder===pathToFileURL(path.join(root,'ws')).href);
assert.equal(matches.length,1);
const db=new DatabaseSync(path.join(dir,matches[0],'state.vscdb'),{readOnly:true});
const r=db.prepare('select value from ItemTable where lower(key)=?').get('taiga.review-range-tracker');assert.ok(r);
const state=JSON.parse(typeof r.value==='string'?r.value:Buffer.from(r.value).toString())['reviewRange.globalLayerVisibility.v1'];
db.close();assert.deepEqual(state,{selected:phase==='2',settingAtSave:true});
console.log(JSON.stringify({...data,settingsBytesUnchanged:true,state}));
JS
done
cat "$out"
