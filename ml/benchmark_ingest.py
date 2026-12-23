"""Synthetic single-node batch-ingestion experiment. No real student data."""
import argparse,json,tempfile
from pathlib import Path
from time import perf_counter
import numpy as np
import pandas as pd
def run(rows,chunk):
    rng=np.random.default_rng(42)
    columns=['math','literature','english','physics','chemistry','d','i','s','c']
    with tempfile.TemporaryDirectory() as temp:
        path=Path(temp)/'benchmark.csv'
        t=perf_counter()
        for start in range(0,rows,chunk):
            n=min(chunk,rows-start)
            score=rng.uniform(0,10,(n,5))
            disc=rng.dirichlet([3,3,3,3],size=n)*100
            df=pd.DataFrame(np.hstack((score,disc)),columns=columns)
            df.to_csv(path,mode='w' if start==0 else 'a',header=start==0,index=False)
        write=perf_counter()-t
        t=perf_counter(); valid=0; batches=0; invalid=0; total=0.
        for df in pd.read_csv(path,chunksize=chunk):
            a=df.to_numpy()
            ok=np.isfinite(a).all(axis=1)&(a[:,:5]>=0).all(axis=1)&(a[:,:5]<=10).all(axis=1)&(a[:,5:]>=0).all(axis=1)&(abs(a[:,5:].sum(axis=1)-100)<.05)
            valid+=int(ok.sum());invalid+=int((~ok).sum());batches+=1;total+=float(a[ok,0].sum())
        read=perf_counter()-t
        assert valid+invalid==rows
        return dict(datasetKind='SYNTHETIC_BENCHMARK',rows=rows,chunkSize=chunk,batches=batches,validRows=valid,invalidRows=invalid,bytes=path.stat().st_size,writeSeconds=write,readSeconds=read,rowsPerSecond=rows/read,meanMath=total/valid,scope='Single-node CSV ingestion; not distributed big data or model training')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--rows',type=int,default=100000);p.add_argument('--chunk',type=int,default=10000);p.add_argument('--output',type=Path,default=Path('runs/demo/ingestion.json'));a=p.parse_args()
    if a.rows<1 or a.chunk<1:p.error('Positive row and chunk counts required')
    result=run(a.rows,a.chunk);a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result,indent=2))
