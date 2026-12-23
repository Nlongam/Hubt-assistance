# Định dạng dữ liệu huấn luyện HUBT
CSV UTF-8: candidate_id,major_code,math,literature,english,physics,chemistry,d,i,s,c,label

- candidate_id là mã ẩn danh được tạo riêng cho nghiên cứu; không dùng tên, email, CCCD, số điện thoại.
- major_code là mã ngành thực tế, viết đúng như cột hubt.majors.code.
- Năm điểm THPT nằm trong khoảng 0–10, nhập đúng điểm thực tế và cùng cách đo ở mọi bản ghi.
- Bốn giá trị DISC là tỷ trọng 0–100 và có tổng xấp xỉ 100 (sai số tối đa 0,05 do làm tròn).
- label là điểm phù hợp 0–100 từ quy trình gắn nhãn độc lập có căn cứ, không phải điểm chuẩn hay xác suất.
- Mỗi hồ sơ phải có một nhãn cho mỗi ngành thuộc tập đánh giá; không lấy dữ liệu thiếu nhãn làm giá trị 0.
- Các trường điểm và DISC của cùng hồ sơ phải giống nhau trên tất cả dòng.
- Tối thiểu 30 hồ sơ và 4 ngành để pipeline có thể chạy; đây không phải cỡ mẫu đủ để chứng minh hiệu quả.
- Chia tập theo hồ sơ 64% train, 16% validation, 20% test; giữ test độc lập đến khi đã chọn thuật toán.
- Chỉ sử dụng dữ liệu người tham gia có sự đồng ý và được phép sử dụng cho nghiên cứu.
- File demo được tạo từ quy tắc tổng hợp; chỉ kiểm thử kỹ thuật, không phải dữ liệu khảo sát thực tế.
