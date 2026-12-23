"""Reproducible independent public-data benchmarks, NOT a HUBT recommender."""
from pathlib import Path
import argparse, json, hashlib, time
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler, LabelEncoder
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.multioutput import MultiOutputRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
ROOT=Path(__file__).resolve().parent
SEED=42
COURSES={33:'Biofuel Production Technologies',171:'Animation and Multimedia Design',8014:'Social Service (evening)',9003:'Agronomy',9070:'Communication Design',9085:'Veterinary Nursing',9119:'Informatics Engineering',9130:'Equinculture',9147:'Management',9238:'Social Service',9254:'Tourism',9500:'Nursing',9556:'Oral Hygiene',9670:'Advertising and Marketing Management',9773:'Journalism and Communication',9853:'Basic Education',9991:'Management (evening)'}
NAMES=['LINEAR_REGRESSION','RANDOM_FOREST','GRADIENT_BOOSTING']
def regressor(name):
    return {'LINEAR_REGRESSION':lambda:LinearRegression(), 'RANDOM_FOREST':lambda:RandomForestRegressor(n_estimators=100,min_samples_leaf=5,random_state=SEED,n_jobs=2),'GRADIENT_BOOSTING':lambda:GradientBoostingRegressor(n_estimators=100,max_depth=3,learning_rate=.05,random_state=SEED)}[name]()
def preprocess(nums,cats):
    return ColumnTransformer([('numeric',StandardScaler(),nums),('categorical',OneHotEncoder(handle_unknown='ignore',sparse_output=False),cats)],remainder='drop')
def split(d,strat=None):
    dev,test=train_test_split(np.arange(len(d)),test_size=.2,random_state=SEED,stratify=strat)
    train,val=train_test_split(dev,test_size=.2,random_state=SEED,stratify=None if strat is None else strat[dev])
    return train,val,dev,test
def metrics(y,p):
    p=np.clip(p,0,20)
    return {'mae':float(mean_absolute_error(y,p)),'rmse':float(np.sqrt(mean_squared_error(y,p))),'r2':float(r2_score(y,p))}
def countsplit(s): return dict(zip(['train','validation','development','test'],map(len,s)))
def fit(model,x,y,idx):
    t=time.perf_counter(); model.fit(x.iloc[idx],y[idx]); return round(time.perf_counter()-t,4)
def regression(d,nums,cats,target,out_name):
    x=d[nums+cats]; y=d[target].to_numpy(); s=split(d); tr,v,dev,te=s
    val={}; test={}; preds=pd.DataFrame({'record_id':d.record_id.iloc[te].to_numpy(),'actual':y[te]})
    for name in NAMES:
        model=Pipeline([('prep',preprocess(nums,cats)),('reg',regressor(name))])
        sec=fit(model,x,y,tr);val[name]=dict(metrics(y[v],model.predict(x.iloc[v])),trainSeconds=sec)
        sec=fit(model,x,y,dev);p=np.clip(model.predict(x.iloc[te]),0,20);test[name]=dict(metrics(y[te],p),trainSeconds=sec);preds[name]=p
    selected=min(NAMES,key=lambda n:val[n]['rmse'])
    mean=np.mean(y[dev]);baseline=metrics(y[te],np.full(len(te),mean))
    preds.to_csv(OUT/f'{out_name}_test_predictions.csv',index=False)
    return {'n':len(d),'splits':countsplit(s),'features':nums+cats,'target':target,'selected':selected,'validation':val,'test':test,'meanBaseline':baseline,'targetZeroCount':int((y==0).sum())}
def ranking(d,nums,cats):
    x=d[nums+cats]; encoder=LabelEncoder(); y=encoder.fit_transform(d.course_code); classes=encoder.classes_; onehot=np.eye(len(classes))[y]
    s=split(d,y); tr,v,dev,te=s
    val={}; test={}; pred=pd.DataFrame({'record_id':d.record_id.iloc[te].to_numpy(),'actual_course_code':classes[y[te]]})
    def rankmetrics(idx,score):
        order=np.argsort(-score,axis=1,kind='stable')
        return {'top1':float(100*np.mean(order[:,0]==y[idx])),'top3':float(100*np.mean((order[:,:3]==y[idx,None]).any(axis=1)))},order
    for name in NAMES:
        # All three learn the observed category via binary indicator regression. Outputs are ranking scores, not calibrated probabilities.
        model=Pipeline([('prep',preprocess(nums,cats)),('reg',MultiOutputRegressor(regressor(name),n_jobs=1) if name=='GRADIENT_BOOSTING' else regressor(name))])
        sec=fit(model,x,onehot,tr); m,_=rankmetrics(v,model.predict(x.iloc[v]));val[name]=dict(m,trainSeconds=sec)
        sec=fit(model,x,onehot,dev);m,order=rankmetrics(te,model.predict(x.iloc[te]));test[name]=dict(m,trainSeconds=sec)
        for j in range(3):pred[f'{name}_rank{j+1}']=classes[order[:,j]]
    selected=max(NAMES,key=lambda n:(val[n]['top3'],val[n]['top1']))
    prior=np.bincount(y[dev],minlength=len(classes))/len(dev)
    baseline,_=rankmetrics(te,np.tile(prior,(len(te),1)))
    pred.to_csv(OUT/'course_observed_test_predictions.csv',index=False)
    return {'n':len(d),'splits':countsplit(s),'features':nums+cats,'target':'observed course code (not suitability)','courseCount':len(classes),'courseCounts':{str(c):int((d.course_code==c).sum()) for c in classes},'courseNames':{str(c):COURSES[int(c)] for c in classes},'selected':selected,'validation':val,'test':test,'frequencyBaseline':baseline}
def grade_ablation(d,full):
    s=split(d);tr,v,dev,te=s; y=d.semester1_grade.to_numpy(); result={}
    for label,nums,cats in [('ACADEMIC_GRADES',['qualification_grade','admission_grade'],[]),('ENROLLMENT_CONTEXT',['application_order'],['qualification_code','application_mode','daytime','course_code']),('COMBINED',['qualification_grade','admission_grade','application_order'],['qualification_code','application_mode','daytime','course_code'])]:
        x=d[nums+cats]
        model=Pipeline([('prep',preprocess(nums,cats)),('reg',regressor(full['selected']))])
        fit(model,x,y,dev); result[label]=metrics(y[te],model.predict(x.iloc[te]))
    return {'algorithm':full['selected'],'test':result,'nTest':len(te)}

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--out',type=Path,default=ROOT/'results');args=ap.parse_args();OUT=args.out;OUT.mkdir(parents=True,exist_ok=True)
    manifest=json.loads((ROOT/'data/manifest.json').read_text())
    for entry in manifest['datasets']:
        path=ROOT/'data'/entry['file']
        if hashlib.sha256(path.read_bytes()).hexdigest()!=entry['sha256']:raise ValueError(f'Data hash mismatch: {path}')
    d=pd.read_csv(ROOT/'data/uci_higher_education.csv')
    nums=['qualification_grade','admission_grade','application_order'];cats=['qualification_code','application_mode','daytime']
    result={'kind':'PUBLIC_RESEARCH_REFERENCE','sklearnVersion':sklearn.__version__,'seed':SEED,'sources':manifest['sources'],'datasets':manifest['datasets'],'grade':regression(d,nums,cats+['course_code'],'semester1_grade','semester1_grade'),'ranking':ranking(d,nums,cats),'school':{}}
    result['gradeAblation']=grade_ablation(d,result['grade'])
    sample=pd.read_csv(OUT/'semester1_grade_test_predictions.csv').iloc[0]
    row=d.loc[d.record_id==sample.record_id].iloc[0]
    result['gradeExample']={'recordId':row.record_id,'courseCode':int(row.course_code),'qualificationGrade':float(row.qualification_grade),'admissionGrade':float(row.admission_grade),'actual':float(sample.actual),'prediction':float(sample[result['grade']['selected']])}
    for subject in ['math','portuguese']:
        d=pd.read_csv(ROOT/f'data/uci_school_{subject}.csv')
        result['school'][subject]=regression(d,['G1','G2','studytime','failures'],[],'G3',f'school_{subject}')
    (OUT/'public-metrics.json').write_text(json.dumps(result,indent=2,ensure_ascii=False,allow_nan=False),encoding='utf-8')
    print(json.dumps(result,indent=2,ensure_ascii=False))
