# ==============================================================================
# Dynamic Workflow: Review code đa góc nhìn (Fan-out -> Aggregate)
# Chạy qua tool `run_workflow` với ScriptPath trỏ tới file này.
#
# Tham số tùy chọn qua Args (JSON):
#   - files: list đường dẫn file cụ thể cần review (nếu bỏ trống sẽ tự tìm qua git diff)
#   - focus: yêu cầu review bổ sung từ người dùng (ví dụ: "soi kỹ race condition và IDOR")
# ==============================================================================

# Lấy tham số đầu vào (nếu người dùng truyền qua Args)
input_files = args.get("files") if "args" in globals() and isinstance(args, dict) else None
extra_focus = args.get("focus", "") if "args" in globals() and isinstance(args, dict) else ""

# ---------- PHA 1: XÁC ĐỊNH DANH SÁCH FILE CẦN REVIEW ----------
phase("1. Discover target files")

if input_files and isinstance(input_files, list) and len(input_files) > 0:
    target_files = input_files
    log(f"Sử dụng danh sách {len(target_files)} file do người dùng chỉ định.")
else:
    target_files = await agent(
        prompt=(
            "Chạy `git status --short` và `git diff --name-only` để lấy danh sách các file "
            ".ts, .tsx, .prisma đang thay đổi. Nếu không có thay đổi nào trong git, hãy lấy "
            "danh sách các file API chính trong `src/app/api/admin/` và `src/lib/auth.ts`. "
            "Chỉ trả về mảng đường dẫn file."
        ),
        schema={"type": "array", "items": {"type": "string"}},
        role="File Discoverer",
        model="flash",
    )
    log(f"Phát hiện {len(target_files)} file cần review: {target_files}")

if not target_files:
    print("Không tìm thấy file nào cần review.")
else:
    # ---------- PHA 2: REVIEW SONG SONG THEO 3 GÓC NHÌN ĐỘC LẬP ----------
    phase("2. Parallel multi-angle review")

    extra_block = f"\nYêu cầu soi kỹ bổ sung từ người dùng: {extra_focus}\n" if extra_focus else ""

    review_angles = [
        {
            "name": "Security Auditor",
            "focus": (
                "Bảo mật & Phân quyền: JWT_SECRET fallback, kiểm tra getAdminFromToken ở /api/admin/**, "
                "getUserFromToken + kiểm tra userId (chống IDOR) ở /api/user/** và /api/training/**, "
                "cấm lộ cột password từ Prisma, chống Path Traversal ở upload/download, validate zod."
            ),
        },
        {
            "name": "Prisma & Performance Reviewer",
            "focus": (
                "DB & Hiệu năng MySQL: N+1 query trong vòng lặp, phân trang thiếu giới hạn page/limit, "
                "thiếu db.$transaction cho ghi nhiều bảng/bulk update, race condition, select thừa cột."
            ),
        },
        {
            "name": "Next.js & Maintainability Reviewer",
            "focus": (
                "Chuẩn Next.js 14 & Bảo trì: thiếu export const dynamic = 'force-dynamic', "
                "không dùng createApiResponse, lạm dụng any, double-submit ở UI, React hook dependencies, "
                "file rác *~ hoặc console.log nhạy cảm."
            ),
        },
    ]

    finding_schema = {
        "type": "array",
        "items": {
            "type": "object",
            "properties": {
                "severity": {"type": "string", "enum": ["CRITICAL", "WARNING", "SUGGESTION"]},
                "file": {"type": "string"},
                "line": {"type": "string"},
                "issue": {"type": "string"},
                "fix": {"type": "string"},
            },
            "required": ["severity", "file", "issue", "fix"],
        },
    }

    # Chạy cả 3 chuyên gia song song bằng model flash (nhanh, fresh context độc lập)
    results_by_angle = await parallel(
        review_angles,
        lambda angle: agent(
            prompt=(
                f"Bạn là {angle['name']} cho dự án ai-training-management-system.\n"
                f"Hãy đọc kỹ các file sau: {target_files}\n"
                f"Trọng tâm kiểm tra: {angle['focus']}\n"
                f"{extra_block}"
                "Trả về danh sách lỗi theo đúng JSON schema. Nếu sạch lỗi, trả mảng rỗng []."
            ),
            schema=finding_schema,
            role=angle["name"],
            model="flash",
        ),
    )

    # ---------- PHA 3: TỔNG HỢP, LỌC TRÙNG & XẾP HẠNG ----------
    phase("3. Aggregate & Prioritize")

    all_findings = []
    for angle, findings in zip(review_angles, results_by_angle):
        for item in findings:
            item["reviewer"] = angle["name"]
            all_findings.append(item)

    critical_count = sum(1 for f in all_findings if f["severity"] == "CRITICAL")
    warning_count = sum(1 for f in all_findings if f["severity"] == "WARNING")
    log(f"Tổng hợp được {len(all_findings)} phát hiện ({critical_count} CRITICAL, {warning_count} WARNING).")

    final_report = await agent(
        prompt=(
            "Tổng hợp danh sách phát hiện review dưới đây thành báo cáo Markdown tiếng Việt "
            "rõ ràng, loại bỏ các mục trùng lặp, nhóm theo CRITICAL -> WARNING -> SUGGESTION "
            "(ghi rõ file, số dòng, nguyên nhân, cách sửa cụ thể) và kết luận APPROVE / "
            "APPROVE WITH COMMENTS / REQUEST CHANGES:\n\n"
            f"{all_findings}"
        ),
        schema={"type": "string"},
        role="Lead Reviewer Summary",
    )

    print(final_report)
