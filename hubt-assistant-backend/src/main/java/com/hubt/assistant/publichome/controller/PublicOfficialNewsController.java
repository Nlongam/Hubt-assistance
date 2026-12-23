package com.hubt.assistant.publichome.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/public/official-news")
public class PublicOfficialNewsController {

    @GetMapping
    public ResponseEntity<?> latest() {
        /*
         * Dữ liệu bên dưới được đối chiếu từ các trang chính thức của HUBT
         * tại hubt.edu.vn và tuyensinh.hubt.edu.vn (24/09/2026).
         *
         * Frontend chỉ render dữ liệu backend này và mỗi card dẫn thẳng
         * về nguồn chính thức. Khi muốn cập nhật danh sách, chỉ cần thay
         * dữ liệu tại controller/service này mà không phải sửa layout Home.
         */
        List<Map<String, Object>> items = List.of(
                Map.of(
                        "id", "hubt-admission-2026-08-17",
                        "day", "17",
                        "month", "Th8",
                        "date", "17/08/2026",
                        "category", "Tuyển sinh K31",
                        "tone", "green",
                        "title", "Thông báo xét tuyển đợt 2 hệ Đại học chính quy năm 2026 (Khóa 31)",
                        "summary", "HUBT công bố phương thức xét tuyển, mức điểm nhận hồ sơ và hướng dẫn nộp hồ sơ trực tuyến cho thí sinh K31.",
                        "url", "https://hubt.edu.vn/thong-tin/thong-bao-xet-tuyen-dot-2-he-dai-hoc-chinh-quy-nam-hoc-2026.html",
                        "source", "tuyensinh.hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-admission-2026-08-11",
                        "day", "11",
                        "month", "Th8",
                        "date", "11/08/2026",
                        "category", "Điểm chuẩn 2026",
                        "tone", "gold",
                        "title", "Thông báo điểm trúng tuyển đợt 1 và học phí nhập học Đại học chính quy K31",
                        "summary", "Điểm chuẩn 26 ngành đào tạo theo điểm thi THPT (15–22 điểm), học bạ THPT (15,5–23,5 điểm) và biểu học phí kỳ I.",
                        "url", "https://tuyensinh.hubt.edu.vn/tin-tuc/thong-bao-diem-trung-tuyen-vao-dai-hoc-chinh-quy-nam-2026/",
                        "source", "tuyensinh.hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-admission-2026-09-04",
                        "day", "04",
                        "month", "Th9",
                        "date", "04/09/2026",
                        "category", "Tân sinh viên",
                        "tone", "blue",
                        "title", "Lịch học “Tuần sinh hoạt Công dân – Sinh viên đầu khóa” Khóa 31 năm học 2026 – 2027",
                        "summary", "Hướng dẫn thủ tục nhập học và lịch sinh hoạt đầu khóa dành cho tân sinh viên Khóa 31 trên chuyên trang Tuyển sinh HUBT.",
                        "url", "https://tuyensinh.hubt.edu.vn/thong-bao/tuan-cong-dan-khoa-31-nam-2026/",
                        "source", "tuyensinh.hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-2026-09-05",
                        "day", "05",
                        "month", "Th9",
                        "date", "05/09/2026",
                        "category", "Nhà trường",
                        "tone", "purple",
                        "title", "HUBT khai giảng năm học 2026 – 2027: Khí thế mới trên hành trình 30 năm phát triển",
                        "summary", "Lễ khai giảng năm học 2026 – 2027 đánh dấu cột mốc 30 năm xây dựng và phát triển Trường Đại học Kinh doanh và Công nghệ Hà Nội.",
                        "url", "https://hubt.edu.vn/thong-tin/hubt-khai-giang-nam-hoc-2026-2027-khi-the-moi-tren-hanh-trinh-30-nam-phat-trien-cung-ky-nguyen-vuon-minh.html",
                        "source", "hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-2026-09-10",
                        "day", "10",
                        "month", "Th9",
                        "date", "10/09/2026",
                        "category", "Hợp tác",
                        "tone", "cyan",
                        "title", "HUBT mở rộng hợp tác với Tập đoàn Công nghệ Nhất Cao (Trung Quốc)",
                        "summary", "Mở rộng kết nối doanh nghiệp, cơ hội thực tập và việc làm quốc tế cho sinh viên các khối ngành công nghệ – kinh tế.",
                        "url", "https://hubt.edu.vn/thong-tin/hubt-mo-rong-hop-tac-voi-tap-doan-cong-nghe-nhat-cao-trung-quoc.html",
                        "source", "hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-2026-09-18",
                        "day", "18",
                        "month", "Th9",
                        "date", "18/09/2026",
                        "category", "Sự kiện",
                        "tone", "rose",
                        "title", "Rực rỡ Lễ tốt nghiệp Khóa 27 Khoa Kế toán: Hành trình tri thức và bản lĩnh tân cử nhân",
                        "summary", "Dấu ấn trưởng thành của các tân cử nhân Khoa Kế toán trong không khí tự hào cùng gia đình và giảng viên.",
                        "url", "https://hubt.edu.vn/thong-tin/ruc-ro-le-tot-nghiep-khoa-27-khoa-ke-toan-hanh-trinh-tri-thuc-va-ban-linh-tan-cu-nhan.html",
                        "source", "hubt.edu.vn"
                )
        );

        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", Map.of(
                        "items", items,
                        "officialHome", "https://hubt.edu.vn/",
                        "admissionHome", "https://tuyensinh.hubt.edu.vn/",
                        "verifiedAt", "2026-09-24"
                )
        ));
    }
}
