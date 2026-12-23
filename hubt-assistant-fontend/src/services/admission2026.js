// August K31 admission notice and published tuition. Only enrich verified HUBT V49 records.
// Tuition per semester from the May plan remains unchanged; actual first payment is separate.
export const FEE_SOURCE='https://tuyensinh.hubt.edu.vn/wp-content/uploads/2026/08/HocPhi_K31.pdf'
export const CUT_SOURCE='https://tuyensinh.hubt.edu.vn/tin-tuc/thong-bao-diem-trung-tuyen-vao-dai-hoc-chinh-quy-nam-2026/'
export const CUT_TRANSCRIPTION='https://dulieutuyensinh.vn/nguon/4407ef34-c099-48e2-9d03-9fc0e23215fe'
export const CUT_CROSSCHECK='https://diemthi.tuyensinh247.com/diem-chuan-truong-dai-hoc-kinh-doanh-va-cong-nghe-ha-noi-dqk.html'
// [Học phí kỳ I, Tổng khoản nộp khi nhập học (có BHYT), điểm thi THPT, điểm học bạ].
// Mã ngành tài chính-ngân hàng gộp hai mã xét tuyển có cùng mức điểm.
const values={
 '7210403':[7700000,10045000,15,15.5],
 '7340101':[7300000,9645000,15,15.5],
 '7340120':[7300000,9645000,15,15.5],
 '7340201':[7300000,9645000,15,15.5],
 '7340301':[7300000,9645000,15,15.5],
 '7380107':[7300000,9645000,20,21.9],
 '7480201':[9840000,12185000,15,15.5],
 '7510203':[9900000,12245000,15,15.5],
 '7510205':[9840000,12185000,15,15.5],
 '7510301':[9840000,12185000,15,15.5],
 '7510406':[9840000,12185000,15,15.5],
 '7580101':[9840000,12185000,15,15.5],
 '7580106':[7300000,9645000,15,15.5],
 '7580108':[7700000,10045000,15,15.5],
 '7580201':[9840000,12185000,15,15.5],
 '7720101':[39730000,42150000,22,23.5],
 '7720201':[15880000,18260000,20,21.9],
 '7720301':[15800000,18145000,18,19.5],
 '7720501':[49920000,52340000,22,23.5],
 '7220201':[7700000,10045000,15,15.5],
 '7220202':[7700000,10045000,15,15.5],
 '7220204':[7700000,10045000,15,15.5],
 '7310101':[7300000,9645000,15,15.5],
 '7310205':[7300000,9645000,15,15.5],
 '7810103':[7300000,9645000,15,15.5],
 '7850101':[9840000,12185000,15,15.5]
}
export const OFFICIAL_MAJOR_COUNT=Object.keys(values).length
export const money2026=v=>v==null?'Chưa xác minh':Number(v).toLocaleString('vi-VN')+' đ'
export const points2026=v=>v==null?'Chưa xác minh':Number(v).toLocaleString('vi-VN',{maximumFractionDigits:2})
export function enrich2026(row){
 if(!row?.official||Number(row.official.year)!==2026)return row
 const o=row.official,code=String(row.majorCode??row.code??o.code)
 if(String(o.code)!==code||!Object.hasOwn(values,code))return row
 if(row.universityCode&&String(row.universityCode).toUpperCase()!=='HUBT')return row
 const [firstSemesterFee,initialPayment,cutoffExam,cutoffTranscript]=values[code]
 return {...row,official:{...o,firstSemesterFee,initialPayment,cutoffExam,cutoffTranscript,feeNoticeDate:'2026-08-11',cutoffNoticeDate:'2026-08-11',feeSource:FEE_SOURCE,cutoffSource:CUT_SOURCE,cutoffTranscription:CUT_TRANSCRIPTION,cutoffCrosscheck:CUT_CROSSCHECK,cutoffBasis:'REFERENCE_TRANSCRIPTION'}}
}
export function recommendedItems(data){
 return Array.isArray(data?.recommendations)?data.recommendations:Array.isArray(data?.items)?data.items:[]
}
export function enrichRecommendations(data){
 if(!data)return data
 return {...data,...(Array.isArray(data.recommendations)?{recommendations:data.recommendations.map(enrich2026)}:{}),...(Array.isArray(data.items)?{items:data.items.map(enrich2026)}:{})}
}
