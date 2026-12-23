# Nguồn dữ liệu và cách sử dụng
Ngày kiểm tra: 22/12/2026. 
## Đã tải file và thực nghiệm
1. Realinho, V., Vieira Martins, M., Machado, J. & Baptista, L. (2021). Predict Students' Dropout and Academic Success [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5MC89. CC BY 4.0. [Trang dữ liệu](https://archive.ics.uci.edu/dataset/697/predict+students+dropout+and+academic+success).
   - 4.424 bản ghi, 17 mã chương trình, dữ liệu từ một cơ sở đào tạo đại học Bồ Đào Nha. Trích lọc biến học tập, tuyển sinh và mã khóa học. Giữ nguyên số đo nguồn, không tạo dữ liệu hoặc ghép thêm DISC.
2. Cortez, P. (2008). Student Performance [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5TG7T. CC BY 4.0. [Trang dữ liệu](https://archive.ics.uci.edu/dataset/320/student+performance).
   - Tách riêng Toán (395), Tiếng Bồ Đào Nha (649) ở hai trường trung học. Có thể trùng học sinh giữa hai môn; không coi số bản ghi cộng lại là số người duy nhất.
Cả hai tệp gốc được đính kèm trong raw/ theo giấy phép của nguồn. SHA256 của từng tệp gốc và CSV đã xử lý nằm trong data/manifest.json. Các tệp được giữ nguyên giấy phép gốc; bản CSV trích lọc là bản chuyển đổi của nguồn.
## Nguồn đã xác minh metadata, chưa tải được dữ liệu gốc
3. Vu, Luong; Nguyen, Huong; Chu, Tho. Dataset khảo sát nhu cầu hướng nghiệp học sinh THCS Việt Nam, v3, 4.910 người ở 7 tỉnh. https://doi.org/10.17632/kh5c4m3gpk.3. CC BY 4.0. Dữ liệu sử dụng RIASEC, khác DISC. File Data Student_Full.xlsx được xác nhận từ metadata API Mendeley; tải file thực tế bị 403. [Trang bộ dữ liệu](https://data.mendeley.com/datasets/kh5c4m3gpk/3).
4. Dataset về mức độ sẵn sàng nghề nghiệp sinh viên kỹ thuật, Việt Nam, v2, 439 mẫu. https://doi.org/10.17632/fy8yfb8myz.2. Metadata được lưu; tải dữ liệu gốc bị 403. Không có nhãn DISC + phù hợp ngành HUBT được xác nhận. [Trang bộ dữ liệu](https://data.mendeley.com/datasets/fy8yfb8myz/2).
5. Amirhosseini, M. H. DISC dataset. https://doi.org/10.5281/zenodo.15226178. Metadata DataCite ghi 1.001 bản ghi, 47 biến, các nhóm AS/SC/AD/DO; không đồng nhất bốn điểm D/I/S/C của hệ thống. Tệp CSV chưa tải được (403). Không ghép với người khác trong UCI. [Trang bộ dữ liệu](https://zenodo.org/records/15226178).
## Từ điển CSV
- record_id: mã dòng trích lọc do script tạo; không phải mã thí sinh thực và không dùng làm đặc trưng.
- application_mode: mã phương thức đăng ký của nguồn; application_order: thứ tự đăng ký gốc.
- course_code: mã chương trình đã nhập học (đặc trưng khi dự báo điểm học kỳ; nhãn khi dự báo chương trình đã nhập học).
- daytime: 1 ban ngày, 0 buổi tối; qualification_code: mã bằng cấp trước đó.
- qualification_grade, admission_grade: điểm 0–200 theo nguồn; không tự đổi sang từng điểm môn Việt Nam.
- semester1_grade: điểm học kỳ I theo nguồn, thang 0–20; điểm 0 giữ nguyên, có thể liên quan đến không có tín chỉ được thông qua.
- semester1_approved: số học phần đã đạt ở kỳ 1; chỉ lưu để kiểm tra, không dùng để dự báo điểm kỳ 1.
- observed_status: Dropout/Enrolled/Graduate; không dùng làm đầu vào cho hai thực nghiệm.
- studytime: thời gian học theo nhóm thứ bậc 1–4; failures: số lần thất bại trước đó theo mã nguồn.
- G1/G2/G3: điểm từng kỳ đánh giá, thang 0–20; G3 là nhãn kết quả cuối năm.
- Toàn bộ biến nhạy cảm/nhân khẩu học không cần thiết đã loại khỏi CSV trích lọc.
## Giới hạn
Đây là dữ liệu thứ cấp công khai có quan sát thật, không phải khảo sát HUBT. Điểm học kỳ, mã ngành đã học và điểm cuối năm là các mục tiêu đo được; không đồng nhất với mức phù hợp ngành hoặc xác suất trúng tuyển. Không gán nhãn hoặc nối khóa giữa các bộ dữ liệu không có cùng định danh. Không tự đưa vào mô hình chính thức của HUBT.
