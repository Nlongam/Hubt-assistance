from pathlib import Path
import subprocess,sys,venv
ROOT=Path(__file__).resolve().parents[2]
BASE=Path(__file__).resolve().parent
fronts=[ROOT/n for n in ('hubt-assistant-fontend','hubt-assistant-frontend') if (ROOT/n/'src/pages/VietnamResearch.jsx').exists()]
if len(fronts)!=1: raise SystemExit('V50 panel not installed in one frontend. Apply V50 first.')
env=BASE/'.venv'
py=env/('Scripts/python.exe' if sys.platform=='win32' else 'bin/python')
if not py.exists(): venv.EnvBuilder(with_pip=True).create(env)
def run(args): return subprocess.run([str(py),*map(str,args)],check=False).returncode
if run(['-m','pip','install','-r',BASE/'requirements.txt']): raise SystemExit('Dependency installation failed.')
publish=fronts[0]/'public/research/vnu-metrics.json'
args=[BASE/'train_vnu.py','--publish',publish]
if len(sys.argv)>1: args+=['--input',sys.argv[1]]
status=run(args)
if status and len(sys.argv)==1:
    print('If the original Excel could not download: https://data.mendeley.com/datasets/23ppcdbmhc/1')
    val=input('Path of Database paper.xlsx (Enter to cancel): ').strip().strip('"')
    if val: status=run([*args,'--input',val])
raise SystemExit(status)
