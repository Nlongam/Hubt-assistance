"""Offline HUBT research trainer. No personal identifiers beyond pseudonymous sample ID.
CSV format: candidate_id,major_code,math,literature,english,physics,chemistry,d,i,s,c,label
5 academic scores 0-10; DISC shares sum ~100; label is independent suitability rating 0-100.
One row for each candidate × each evaluated major, all evaluated majors for every candidate.
"""
import argparse, json, hashlib
from pathlib import Path
from time import perf_counter
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
import sklearn

FEATURES=['math','literature','english','physics','chemistry','d','i','s','c']
FACTORIES={
 'LINEAR_REGRESSION':lambda:LinearRegression(),
 'RANDOM_FOREST':lambda:RandomForestRegressor(n_estimators=80,max_depth=8,min_samples_leaf=3,random_state=42,n_jobs=1),
 'GRADIENT_BOOSTING':lambda:GradientBoostingRegressor(n_estimators=90,max_depth=2,learning_rate=.05,random_state=42)
}
def demo(out,n_profiles=1000):
    rng=np.random.default_rng(42)
    codes=['DEMO_IT','DEMO_DATA','DEMO_ACCOUNTING','DEMO_BUSINESS','DEMO_MARKETING','DEMO_ENGLISH','DEMO_LAW','DEMO_PHARMACY']
    # Synthetic rule, not official HUBT criteria.
    wa=np.array([[.35,.05,.15,.35,.10],[.45,.05,.2,.2,.1],[.45,.10,.2,.10,.15],[.25,.25,.3,.1,.1],[.15,.35,.35,.05,.1],[.1,.3,.5,.05,.05],[.15,.45,.25,.05,.1],[.2,.1,.1,.2,.4]])
    wd=np.array([[.25,.10,.15,.50],[.15,.1,.15,.60],[.10,.10,.30,.50],[.45,.25,.15,.15],[.15,.55,.2,.1],[.10,.45,.3,.15],[.30,.25,.15,.30],[.1,.1,.45,.35]])
    rows=[]
    for n in range(n_profiles):
        marks=np.clip(rng.normal(7.1,1.1)+rng.normal(0,1.05,5),0,10)
        disc=rng.dirichlet([3,3,3,3])*100
        for i,code in enumerate(codes):
            academic=(marks/10)@wa[i]; similarity=1-np.abs(disc/100-wd[i]).sum()/2
            score=np.clip(100*(.6*academic+.4*similarity)+rng.normal(0,2),0,100)
            rows.append([f'DEMO_{n:04d}',code,*marks,*disc,score])
    pd.DataFrame(rows,columns=['candidate_id','major_code',*FEATURES,'label']).to_csv(out,index=False)

HUBT_K31_CUTOFFS={'7380107':20.0,'7720101':22.0,'7720201':20.0,'7720301':18.0,'7720501':22.0}
def hubt_weights(code,group):
    if code=='7480201': aw=[.35,.05,.25,.25,.10]
    elif code in ('7510406','7850101'): aw=[.30,.05,.10,.20,.35]
    elif code in ('7720101','7720201','7720301','7720501'): aw=[.25,.10,.15,.10,.40]
    elif code in ('7340201','7340301','7310101'): aw=[.45,.15,.25,.10,.05]
    elif code in ('7380107','7310205'): aw=[.15,.45,.30,.05,.05]
    elif code in ('7220201','7220202','7220204'): aw=[.10,.35,.45,.05,.05]
    elif code in ('7210403','7580108'): aw=[.20,.35,.25,.15,.05]
    elif code=='7580101': aw=[.35,.15,.15,.30,.05]
    elif group=='Công nghệ & kỹ thuật': aw=[.35,.05,.15,.35,.10]
    else: aw=[.25,.25,.35,.10,.05]
    if code in ('7340201','7340301','7310101','7480201','7510203','7510205','7510301','7580201'): dw=[.25,.10,.20,.45]
    elif code in ('7720101','7720201','7720301','7720501'): dw=[.15,.10,.40,.35]
    elif code in ('7340101','7340120','7810103'): dw=[.35,.35,.15,.15]
    elif code in ('7380107','7310205'): dw=[.30,.15,.20,.35]
    elif group=='Sáng tạo & thiết kế': dw=[.20,.35,.15,.30]
    elif group=='Ngôn ngữ & du lịch': dw=[.15,.40,.30,.15]
    else: dw=[.25,.15,.25,.35]
    return np.array(aw),np.array(dw)

def demo_hubt_catalog(out,catalog_path,n_profiles=1000):
    rng=np.random.default_rng(42)
    catalog=[]
    for line in Path(catalog_path).read_text(encoding='utf-8').splitlines():
        if not line.strip(): continue
        parts=line.split('\t')
        catalog.append((parts[0],parts[3].split(' '),parts[7]))
    rows=[]
    for n in range(n_profiles):
        marks=np.clip(rng.normal(7.0,1.15)+rng.normal(0,1.0,5),0,10)
        disc=rng.dirichlet([3,3,3,3])*100
        combos={'A00':marks[0]+marks[3]+marks[4],'A01':marks[0]+marks[3]+marks[2],'D01':marks[0]+marks[1]+marks[2],'D07':marks[0]+marks[4]+marks[2],'C01':marks[1]+marks[0]+marks[3],'C02':marks[1]+marks[0]+marks[4]}
        for code,allowed,group in catalog:
            aw,dw=hubt_weights(code,group)
            academic=(marks/10)@aw
            similarity=1-np.abs(disc/100-dw).sum()/2
            best_combo=max([combos[c] for c in allowed if c in combos] or [combos['D01']])
            cutoff=HUBT_K31_CUTOFFS.get(code,15.0)
            margin=best_combo-cutoff
            admission=np.clip(0.75+margin*0.06,0.2,1.0)
            score=np.clip(100*(.40*academic+.32*admission+.28*similarity)+rng.normal(0,2),0,100)
            rows.append([f'HUBT_SYN_{n:04d}',code,*marks,*disc,score])
    pd.DataFrame(rows,columns=['candidate_id','major_code',*FEATURES,'label']).to_csv(out,index=False)

def data(path):
    df=pd.read_csv(path,dtype={'candidate_id':str,'major_code':str})
    required={'candidate_id','major_code',*FEATURES,'label'}
    if not required.issubset(df.columns):raise ValueError('Missing columns: '+str(required-set(df.columns)))
    df=df[['candidate_id','major_code',*FEATURES,'label']].copy()
    if df.isna().any().any():raise ValueError('Missing data; do not impute labels.')
    if df.duplicated(['candidate_id','major_code']).any():raise ValueError('Duplicate candidate/major labels.')
    for k in FEATURES+['label']:df[k]=pd.to_numeric(df[k],errors='raise')
    a=df[FEATURES].to_numpy(float);y=df.label.to_numpy(float)
    if not np.isfinite(a).all() or not np.isfinite(y).all() or np.any(a[:,:5]<0) or np.any(a[:,:5]>10) or np.any(a[:,5:]<0) or np.any(a[:,5:]>100) or np.any(abs(a[:,5:].sum(1)-100)>.05) or np.any(y<0) or np.any(y>100):raise ValueError('Scores out of range or DISC shares do not sum to 100.')
    if (df.groupby('candidate_id')[FEATURES].nunique()>1).any().any():raise ValueError('Features inconsistent within candidate.')
    table=df.pivot(index='candidate_id',columns='major_code',values='label').sort_index()
    if table.isna().any().any():raise ValueError('All candidates must have independent labels for the same set of majors.')
    if len(table)<30 or table.shape[1]<4:raise ValueError('At least 30 candidate profiles and 4 majors for this evaluation (larger recommended).')
    x=df.drop_duplicates('candidate_id').set_index('candidate_id').loc[table.index,FEATURES].to_numpy(float)
    x[:,:5]/=10;x[:,5:]/=x[:,5:].sum(axis=1,keepdims=True)
    return x,table.to_numpy(float),list(table.columns)
def fit(name,x,y):
    start=perf_counter(); models=[FACTORIES[name]().fit(x,y[:,j]) for j in range(y.shape[1])]
    return models,perf_counter()-start
def pred(models,x):return np.clip(np.column_stack([m.predict(x) for m in models]),0,100)
def metrics(y,p):
    # Stable ranking for ties; equal labels at top are eligible targets.
    order=np.argsort(-p,axis=1,kind='stable');best=(y==y.max(axis=1,keepdims=True))
    correct=np.take_along_axis(best,order,axis=1)
    return {'mae':float(mean_absolute_error(y,p)), 'rmse':float(np.sqrt(mean_squared_error(y,p))),
        'r2':float(r2_score(y,p,multioutput='uniform_average')), 'top1':float(correct[:,:1].any(1).mean()*100),
        'top3':float(correct[:,:3].any(1).mean()*100)}
def tree(t):
    t=t.tree_
    return dict(left=t.children_left.tolist(),right=t.children_right.tolist(),feature=t.feature.tolist(),threshold=t.threshold.tolist(),value=t.value[:,0,0].tolist())
def export(m,name):
    if name=='LINEAR_REGRESSION':return {'coefficients':m.coef_.tolist(),'intercept':float(m.intercept_)}
    if name=='RANDOM_FOREST':return {'trees':[tree(t) for t in m.estimators_]}
    return {'initial':float(m.init_.constant_.ravel()[0]),'learningRate':float(m.learning_rate),'trees':[tree(t) for t in m.estimators_[:,0]]}
def tree_pred(t,x):
    i=0
    while t['left'][i]!=-1:
        i=t['left'][i] if x[t['feature'][i]]<=t['threshold'][i] else t['right'][i]
    return t['value'][i]
def portable(name,m,x):
    if name=='LINEAR_REGRESSION':return float(np.clip(np.dot(m['coefficients'],x)+m['intercept'],0,100))
    vals=[tree_pred(t,x) for t in m['trees']]
    raw=np.mean(vals) if name=='RANDOM_FOREST' else m['initial']+m['learningRate']*sum(vals)
    return float(np.clip(raw,0,100))
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--input',type=Path)
    ap.add_argument('--output',type=Path,default=Path('runs/demo'))
    ap.add_argument('--demo-profiles',type=int,default=1000,help='Synthetic candidate count, 30–20000')
    ap.add_argument('--demo',action='store_true',help='Generate synthetic labels strictly for pipeline testing')
    ap.add_argument('--hubt-catalog',type=Path,help='Generate HUBT 26-major personalized synthetic benchmark from hubt-2026.tsv (still marked SYNTHETIC_DEMO)')
    ap.add_argument('--provenance',help='Describe real independent labels, source/scope/consent; required for real model')
    args=ap.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    if args.demo or args.hubt_catalog:
        if args.input:ap.error('Use either --demo/--hubt-catalog or --input')
        if not 30<=args.demo_profiles<=20000:ap.error('Demo candidate count must be between 30 and 20000')
        if args.hubt_catalog:
            path=args.output/'synthetic_hubt26.csv';demo_hubt_catalog(path,args.hubt_catalog,args.demo_profiles);kind='SYNTHETIC_DEMO';source='HUBT-5P 26-major rule benchmark (synthetic, not survey labels)'
        else:
            path=args.output/'synthetic_demo.csv';demo(path,args.demo_profiles);kind='SYNTHETIC_DEMO';source='Synthetic rule, not actual survey or admissions data'
    else:
        if not args.input or not args.provenance or len(args.provenance.strip())<20:ap.error('Provide --input and meaningful --provenance for independently labelled real data')
        path=args.input;kind='REAL_LABELED';source=args.provenance
    X,Y,codes=data(path)
    if not args.demo and any(c.startswith('DEMO_') for c in codes):raise ValueError('Demo codes cannot be trained as real data.')
    dev,test=train_test_split(np.arange(len(X)),test_size=.2,random_state=42)
    train,val=train_test_split(dev,test_size=.2,random_state=42)
    validation={}
    for name in FACTORIES:
        models,seconds=fit(name,X[train],Y[train]);validation[name]={**metrics(Y[val],pred(models,X[val])), 'trainSeconds':seconds}
    selected=sorted(validation,key=lambda k:(-validation[k]['top3'],-validation[k]['top1'],validation[k]['mae'],k))[0]
    result={};artifact=None;importance={}
    for name in FACTORIES:
        models,seconds=fit(name,X[dev],Y[dev]);start=perf_counter();p=pred(models,X[test]);duration=perf_counter()-start
        result[name]={**metrics(Y[test],p),'trainSeconds':seconds,'predictionSeconds':duration}
        if name!='LINEAR_REGRESSION':
            vals=np.mean([m.feature_importances_ for m in models],axis=0)
            importance[name]={k:float(v) for k,v in zip(FEATURES,vals)}
        encoded={c:export(m,name) for c,m in zip(codes,models)}
        # Compare each portable model with sklearn over test rows.
        pv=np.array([[portable(name,encoded[c],x) for c in codes] for x in X[test]])
        delta=float(abs(pv-p).max());result[name]['portableMaxError']=delta
        if delta>1e-6:raise RuntimeError('Portable inference does not match sklearn: '+str(delta))
        if name==selected:artifact=encoded
    ablation={}
    for lab,cols in [('THPT',[0,1,2,3,4]),('DISC',[5,6,7,8]),('THPT_DISC',list(range(9)))]:
        models,_=fit(selected,X[dev][:,cols],Y[dev]);ablation[lab]=metrics(Y[test],pred(models,X[test][:,cols]))
    sha=hashlib.sha256(path.read_bytes()).hexdigest()
    out={'schemaVersion':1,'datasetKind':kind,'provenance':source,'featureOrder':FEATURES,'modelName':selected,'version':sha[:12],'majors':artifact}
    report={'datasetKind':kind,'provenance':source,'datasetSHA256':sha,'sklearnVersion':sklearn.__version__,'candidateCount':len(X),'majorCodes':codes,'splits':{'train':len(train),'validation':len(val),'test':len(test)},'validation':validation,'test':result,'selected':selected,'ablation':ablation,'featureImportance':importance}
    (args.output/'model.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    (args.output/'metrics.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
