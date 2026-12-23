"""Extract only research columns from verified public source archives; no synthetic rows."""
from pathlib import Path
import io, zipfile, hashlib, json
import pandas as pd
ROOT=Path(__file__).resolve().parent
RAW=ROOT/'raw'
DATA=ROOT/'data'
DATA.mkdir(exist_ok=True)
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def write(df,name,prefix):
    assert not df.isna().any().any()
    df.insert(0,'record_id',[f'{prefix}-{i+1:04d}' for i in range(len(df))])
    p=DATA/name
    df.to_csv(p,index=False)
    return dict(file=name,rows=len(df),columns=list(df.columns),sha256=sha(p))
with zipfile.ZipFile(RAW/'uci_dropout.zip') as z:
    df=pd.read_csv(z.open('data.csv'),sep=';')
columns={'Application mode':'application_mode','Application order':'application_order','Course':'course_code','Daytime/evening attendance\t':'daytime','Previous qualification':'qualification_code','Previous qualification (grade)':'qualification_grade','Admission grade':'admission_grade','Curricular units 1st sem (grade)':'semester1_grade','Curricular units 1st sem (approved)':'semester1_approved','Target':'observed_status'}
d=df[list(columns)].rename(columns=columns)
assert len(d)==4424 and d.course_code.nunique()==17
assert d.semester1_grade.between(0,20).all()
assert d.admission_grade.between(0,200).all()
outputs=[write(d,'uci_higher_education.csv','UCI697')]
with zipfile.ZipFile(RAW/'student_performance.zip') as z:
    inner=z.read('student.zip')
with zipfile.ZipFile(io.BytesIO(inner)) as z:
    for tag,language,n in [('mat','math',395),('por','portuguese',649)]:
        d=pd.read_csv(z.open(f'student-{tag}.csv'),sep=';')[['studytime','failures','G1','G2','G3']]
        assert len(d)==n and d[['G1','G2','G3']].stack().between(0,20).all()
        outputs.append(write(d,f'uci_school_{language}.csv',f'UCI320-{tag.upper()}'))
manifest={'kind':'PUBLIC_RESEARCH_REFERENCE','sources':[{'doi':'10.24432/C5MC89','license':'CC BY 4.0','rawFile':'uci_dropout.zip','rawSHA256':sha(RAW/'uci_dropout.zip'),'url':'https://archive.ics.uci.edu/dataset/697/predict+students+dropout+and+academic+success','download':'https://archive.ics.uci.edu/static/public/697/predict+students+dropout+and+academic+success.zip'},{'doi':'10.24432/C5TG7T','license':'CC BY 4.0','rawFile':'student_performance.zip','rawSHA256':sha(RAW/'student_performance.zip'),'url':'https://archive.ics.uci.edu/dataset/320/student+performance','download':'https://archive.ics.uci.edu/static/public/320/student+performance.zip'}],'datasets':outputs}
(DATA/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
print(json.dumps(manifest,indent=2))
