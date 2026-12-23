# Thực nghiệm dữ liệu thật tham chiếu – ĐH Giáo dục, ĐHQGHN

Số bản ghi đã kiểm tra: 2170; 11 đặc trưng; seed 42; scikit-learn 1.10.0.
Nguồn: DOI 10.17632/23ppcdbmhc.1 (CC BY 4.0), bài báo DOI 10.1016/j.dib.2025.111438.
Tập kiểm tra độc lập 20%; validation 20% phần phát triển; chọn theo RMSE validation rồi huấn luyện lại trên toàn bộ 80% phát triển.
Không có điểm THPT, DISC hoặc nhãn ngành phù hợp HUBT trong nguồn. Đây là phân tích dữ liệu khảo sát sau nhập học; không phải đánh giá dự báo tuyển sinh.

## GPA (mã thứ bậc 1–5)
Mô hình tốt nhất trong 3 mô hình trên validation: RANDOM_FOREST.
|Mô hình|MAE|RMSE|R²|Accuracy (%)|Macro F1 (%)|Thời gian (s)|
|---|---:|---:|---:|---:|---:|---:|
|LINEAR_REGRESSION|0.595|0.772|0.029|52.53|16.56|0.005|
|RANDOM_FOREST|0.600|0.772|0.029|53.23|18.88|0.578|
|GRADIENT_BOOSTING|0.603|0.771|0.031|52.30|14.52|0.218|
|BASELINE|0.615|0.783|-0.000|54.84|14.17|0.002|

MAE/RMSE đo sai số mã thứ bậc, không phải điểm GPA chính xác. Accuracy tính bằng làm tròn mã dự đoán; không dùng Top-3 ngành cho bài toán này.

## TrainingCurriculum (mã thứ bậc 1–5)
Mô hình tốt nhất trong 3 mô hình trên validation: RANDOM_FOREST.
|Mô hình|MAE|RMSE|R²|Accuracy (%)|Macro F1 (%)|Thời gian (s)|
|---|---:|---:|---:|---:|---:|---:|
|LINEAR_REGRESSION|0.412|0.565|0.558|70.05|68.07|0.005|
|RANDOM_FOREST|0.373|0.569|0.553|68.89|54.69|0.578|
|GRADIENT_BOOSTING|0.408|0.568|0.553|67.74|58.07|0.225|
|BASELINE|0.696|0.850|-0.000|35.94|10.58|0.001|

MAE/RMSE đo sai số mã thứ bậc, không phải điểm GPA chính xác. Accuracy tính bằng làm tròn mã dự đoán; không dùng Top-3 ngành cho bài toán này.
