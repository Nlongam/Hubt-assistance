"""Independent published VNU survey benchmark. Never loads HUBT recommendation models."""
import argparse, hashlib, json, sys, time, urllib.request
from pathlib import Path
import numpy as np
import pandas as pd
import sklearn
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score, accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.inspection import permutation_importance
import joblib

ROOT=Path(__file__).resolve().parent
URL='https://data.mendeley.com/public-files/datasets/23ppcdbmhc/files/9c0728d7-e79b-40e1-a3a7-4e1642de1d8d/file_downloaded'
EXPECTED={'GPA':[73,109,1189,692,107],'TrainingCurriculum':[12,45,465,779,869]}
FEATURES={
 'time_friends':['Time_Friends'],
 'time_social_media':['Time_SocicalMedia','Time_SocialMedia'],
 'time_studying':['Time_Studying'],
 'learning_adaptation':['Adapt_Learning_Uni'],
 'study_methods':['Study_Methods'],
 'university_support':['SupportOf_Uni'],
 'lecturer_support':['SupportOf_Lec'],
 'facilities':['Facilitie_Uni'],
 'lecturer_quality':['Quality_Lecturer'],
 'class_competition':['Competitive_Class'],
 'peer_influence':['InfuenceF_Friends','InfluenceOF_Friends','InfluenceF_Friends'],
}
LABELS={'GPA':['Yếu','Trung bình','Khá','Giỏi','Xuất sắc'],'TrainingCurriculum':['Không phù hợp','Ít','Trung bình','Khá','Rất phù hợp']}
ALGS={'LINEAR_REGRESSION':lambda:LinearRegression(),'RANDOM_FOREST':lambda:RandomForestRegressor(n_estimators=250,max_depth=8,min_samples_leaf=5,random_state=42,n_jobs=-1),'GRADIENT_BOOSTING':lambda:GradientBoostingRegressor(n_estimators=120,learning_rate=.035,max_depth=2,min_samples_leaf=8,random_state=42),'BASELINE':lambda:DummyRegressor(strategy='mean')}

def normalize(s):
    return ''.join(c.lower() for c in str(s) if c.isalnum())
def column(df, names):
    matches=[c for c in df.columns if normalize(c) in {normalize(n) for n in names}]
    if len(matches)!=1:
        raise ValueError(f'Expected exactly one column for {names}; found {matches}. Available headers: {list(df.columns)}')
    return matches[0]
def numeric(df,c):
    s=pd.to_numeric(df[c],errors='coerce')
    if s.isna().any() or not s.isin([1,2,3,4,5]).all():
        raise ValueError(f'{c}: expected survey codes 1..5; do not guess missing/invalid values.')
    return s.astype(int)
def prepare(path):
    df=pd.read_excel(path,sheet_name='Sheet1',engine='openpyxl')
    if len(df)!=2170: raise ValueError(f'Expected 2170 survey rows, got {len(df)}')
    clean=pd.DataFrame({k:numeric(df,column(df,v)) for k,v in FEATURES.items()})
    for target,counts in EXPECTED.items():
        clean[target]=numeric(df,column(df,[target]))
        actual=clean[target].value_counts().reindex(range(1,6),fill_value=0).tolist()
        if actual!=counts: raise ValueError(f'{target}: observed {actual}, expected published counts {counts}. Stop, verify original V1 file.')
    return clean
def metrics(y,p):
    p=np.clip(p,1,5)
    rounded=np.floor(p+.5).astype(int)
    return {'mae':float(mean_absolute_error(y,p)),'rmse':float(np.sqrt(mean_squared_error(y,p))),
        'r2':float(r2_score(y,p)),'accuracy':float(accuracy_score(y,rounded)*100),
        'macroF1':float(f1_score(y,rounded,labels=[1,2,3,4,5],average='macro',zero_division=0)*100)}
def task(clean,target,out):
    X=clean[list(FEATURES)]; y=clean[target]
    development,test=train_test_split(np.arange(len(y)),test_size=.2,random_state=42,stratify=y)
    train,val=train_test_split(development,test_size=.2,random_state=42,stratify=y.iloc[development])
    validation={}; tests={}; predictions=pd.DataFrame({'source_row':test+2,'observed_label':y.iloc[test].to_numpy()})
    fitted={}
    for name, factory in ALGS.items():
        m=factory(); m.fit(X.iloc[train],y.iloc[train]); validation[name]=metrics(y.iloc[val],m.predict(X.iloc[val]))
    winner=min((k for k in ALGS if k!='BASELINE'),key=lambda k:validation[k]['rmse'])
    for name,factory in ALGS.items():
        m=factory(); start=time.perf_counter(); m.fit(X.iloc[development],y.iloc[development]); elapsed=time.perf_counter()-start
        p=np.clip(m.predict(X.iloc[test]),1,5); tests[name]=metrics(y.iloc[test],p); tests[name]['trainSeconds']=elapsed
        predictions[name]=p; fitted[name]=m
    model=fitted[winner]
    importance=permutation_importance(model,X.iloc[test],y.iloc[test],scoring='neg_root_mean_squared_error',n_repeats=8,random_state=42)
    predictions.to_csv(out/f'{target}_test_predictions.csv',index=False)
    joblib.dump({'model':model,'features':list(FEATURES),'target':target,'notice':'Vietnam reference survey, not HUBT recommendation.'},out/f'{target}_model.joblib')
    return {'target':target,'selected':winner,'splits':{'train':len(train),'validation':len(val),'test':len(test),'refit':len(development)},
        'validation':validation,'test':tests,'featureImportance':dict(zip(FEATURES,map(float,importance.importances_mean)))}

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--input',type=Path); ap.add_argument('--output',type=Path,default=ROOT/'results'); ap.add_argument('--publish',type=Path); a=ap.parse_args()
    path=a.input or ROOT/'raw'/'Database paper.xlsx'
    if not path.exists():
        if a.input: raise FileNotFoundError(path)
        path.parent.mkdir(parents=True,exist_ok=True)
        tmp=path.with_suffix('.partial')
        try:
            print('Downloading original V1 Excel from Mendeley Data...',flush=True)
            with urllib.request.urlopen(URL,timeout=45) as response:
                b=response.read(5_000_001)
            if len(b)>5_000_000 or b[:2]!=b'PK': raise ValueError('The response is not the expected XLSX archive.')
            tmp.write_bytes(b); tmp.replace(path)
        except Exception as e:
            tmp.unlink(missing_ok=True)
            raise RuntimeError('Download unavailable. Open https://data.mendeley.com/datasets/23ppcdbmhc/1 and download Database paper.xlsx; rerun with --input "full path".') from e
    clean=prepare(path); out=a.output; out.mkdir(parents=True,exist_ok=True)
    clean.to_csv(out/'vnu_clean_labels.csv',index=False,encoding='utf-8-sig')
    result={'kind':'VNU_REFERENCE_REAL_LABELS','institution':'Trường Đại học Giáo dục, ĐHQG Hà Nội','sourceDoi':'10.17632/23ppcdbmhc.1','articleDoi':'10.1016/j.dib.2025.111438','license':'CC BY 4.0','rows':len(clean),'rawSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'sklearnVersion':sklearn.__version__,'seed':42,
        'features':list(FEATURES),'distribution':EXPECTED,'tasks':{target:task(clean,target,out) for target in EXPECTED},
        'limitations':'Survey GPA band and self-reported curriculum appropriateness, not prior THPT/DISC, not institution HUBT, not actual major compatibility; retrospective association only.'}
    target_file=out/'vnu-metrics.json'; target_file.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    lines=['# Thực nghiệm dữ liệu thật tham chiếu – ĐH Giáo dục, ĐHQGHN','',f'Số bản ghi đã kiểm tra: {len(clean)}; 11 đặc trưng; seed 42; scikit-learn {sklearn.__version__}.','Nguồn: DOI 10.17632/23ppcdbmhc.1 (CC BY 4.0), bài báo DOI 10.1016/j.dib.2025.111438.','Tập kiểm tra độc lập 20%; validation 20% phần phát triển; chọn theo RMSE validation rồi huấn luyện lại trên toàn bộ 80% phát triển.','Không có điểm THPT, DISC hoặc nhãn ngành phù hợp HUBT trong nguồn. Đây là phân tích dữ liệu khảo sát sau nhập học; không phải đánh giá dự báo tuyển sinh.','']
    for t,info in result['tasks'].items():
        lines.extend([f'## {t} (mã thứ bậc 1–5)',f'Mô hình tốt nhất trong 3 mô hình trên validation: {info["selected"]}.','|Mô hình|MAE|RMSE|R²|Accuracy (%)|Macro F1 (%)|Thời gian (s)|','|---|---:|---:|---:|---:|---:|---:|'])
        for k,m in info['test'].items(): lines.append(f'|{k}|{m["mae"]:.3f}|{m["rmse"]:.3f}|{m["r2"]:.3f}|{m["accuracy"]:.2f}|{m["macroF1"]:.2f}|{m["trainSeconds"]:.3f}|')
        lines.extend(['','MAE/RMSE đo sai số mã thứ bậc, không phải điểm GPA chính xác. Accuracy tính bằng làm tròn mã dự đoán; không dùng Top-3 ngành cho bài toán này.',''])
    (out/'KET_QUA_VNU.md').write_text('\n'.join(lines),encoding='utf-8')
    if a.publish:
        a.publish.parent.mkdir(parents=True,exist_ok=True)
        tmp=a.publish.with_suffix('.tmp'); tmp.write_bytes(target_file.read_bytes()); tmp.replace(a.publish)
    print('DONE:',target_file)
    print('GPA and curriculum survey targets trained and evaluated. No HUBT production model changed.')

if __name__=='__main__':
    try: main()
    except Exception as e:
        print('ERROR:',e,file=sys.stderr); sys.exit(1)
