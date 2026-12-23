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
                        "id", "hubt-2026-09-19",
                        "day", "19",
                        "month", "Th9",
                        "date", "19/09/2026",
                        "category", "Thông báo",
                        "tone", "green",
                        "title", "Thông báo v/v Học ghép, Học lại cho sinh viên các khoá đợt 9 tuần sau Học kỳ I năm học 2026 – 2027",
                        "summary", "Thông tin học vụ mới nhất được Nhà trường công bố cho sinh viên trong năm học 2026 – 2027.",
                        "url", "https://hubt.edu.vn/",
                        "source", "hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-2026-09-18",
                        "day", "18",
                        "month", "Th9",
                        "date", "18/09/2026",
                        "category", "Sự kiện",
                        "tone", "gold",
                        "title", "Rực rỡ Lễ tốt nghiệp Khóa 27 Khoa Kế toán: Hành trình tri thức và bản lĩnh tân cử nhân",
                        "summary", "Lễ tốt nghiệp Khóa 27 Khoa Kế toán diễn ra trong không khí tự hào, đánh dấu cột mốc trưởng thành của các tân cử nhân.",
                        "url", "https://hubt.edu.vn/thong-tin/ruc-ro-le-tot-nghiep-khoa-27-khoa-ke-toan-hanh-trinh-tri-thuc-va-ban-linh-tan-cu-nhan.html",
                        "source", "hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-2026-09-10",
                        "day", "10",
                        "month", "Th9",
                        "date", "10/09/2026",
                        "category", "Hợp tác",
                        "tone", "blue",
                        "title", "HUBT mở rộng hợp tác với Tập đoàn Công nghệ Nhất Cao (Trung Quốc)",
                        "summary", "Nhà trường tiếp đón và làm việc với lãnh đạo Tập đoàn Công nghệ Nhất Cao, mở rộng kết nối hợp tác quốc tế.",
                        "url", "https://hubt.edu.vn/thong-tin/hubt-mo-rong-hop-tac-voi-tap-doan-cong-nghe-nhat-cao-trung-quoc.html",
                        "source", "hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-2026-09-05",
                        "day", "05",
                        "month", "Th9",
                        "date", "05/09/2026",
                        "category", "Nhà trường",
                        "tone", "purple",
                        "title", "HUBT khai giảng năm học 2026 – 2027: Khí thế mới trên hành trình 30 năm phát triển",
                        "summary", "Lễ khai giảng năm học 2026 – 2027 đánh dấu năm học đặc biệt trong hành trình 30 năm xây dựng và phát triển HUBT.",
                        "url", "https://hubt.edu.vn/thong-tin/hubt-khai-giang-nam-hoc-2026-2027-khi-the-moi-tren-hanh-trinh-30-nam-phat-trien-cung-ky-nguyen-vuon-minh.html",
                        "source", "hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-admission-2026-09-04",
                        "day", "04",
                        "month", "Th9",
                        "date", "04/09/2026",
                        "category", "Tuyển sinh",
                        "tone", "rose",
                        "title", "Lịch học “Tuần sinh hoạt Công dân – Sinh viên đầu khóa” Khóa 31, năm học 2026 – 2027",
                        "summary", "Thông báo dành cho tân sinh viên Khóa 31 được đăng trên Chuyên trang Tuyển sinh chính thức của HUBT.",
                        "url", "https://tuyensinh.hubt.edu.vn/thong-bao/tuan-cong-dan-khoa-31-nam-2026/",
                        "source", "tuyensinh.hubt.edu.vn"
                ),
                Map.of(
                        "id", "hubt-admission-2026-08-17",
                        "day", "17",
                        "month", "Th8",
                        "date", "17/08/2026",
                        "category", "Tuyển sinh",
                        "tone", "cyan",
                        "title", "Thông báo xét tuyển đợt 2 hệ Đại học chính quy năm học 2026",
                        "summary", "HUBT công bố thông tin xét tuyển bổ sung đợt 2, phương thức xét tuyển và thời gian tiếp nhận hồ sơ.",
                        "url", "https://hubt.edu.vn/thong-tin/thong-bao-xet-tuyen-dot-2-he-dai-hoc-chinh-quy-nam-hoc-2026.html",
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
