import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { InfoSection } from "@/components/layout/InfoPage";
import { SITE } from "@/config/site";
import { ROUTES } from "@/config/routes";

export const metadata: Metadata = {
  title: `Cam kết dịch vụ thiết kế riêng | ${SITE.name}`,
  description: "Thời hạn thực hiện, lượt chỉnh sửa, thanh toán và quyền lợi khi trễ hạn của dịch vụ thiết kế riêng.",
};

/**
 * Các mốc thời gian phải khớp quy tắc ở BE: CommissionDeadlinePolicy, CommissionRevisionEstimatePolicy,
 * ApproveCommissionRequestUseCase, ConfirmRevisionCardUseCase, PostDeliverableCardUseCase.
 */
export default function CommissionSlaPage() {
  return (
    <InfoPage title="Cam kết dịch vụ thiết kế riêng (SLA)" currentHref={ROUTES.commissionSla} updatedAt="25/12/2026"
      intro="Thời hạn, quyền lợi và trách nhiệm của hai bên từ lúc bạn gửi yêu cầu thiết kế đến khi nhận tác phẩm.">
      <InfoSection id="quote" title="1. Duyệt yêu cầu và báo giá">
        <ul>
          <li>Nhân viên kiểm tra từng yêu cầu, sau đó duyệt kèm báo giá hoặc từ chối kèm lý do. Gửi yêu cầu và kiểm duyệt không mất phí.</li>
          <li>Giá trên trang tạo yêu cầu là giá dự kiến; giá trong báo giá được duyệt mới là giá thanh toán.</li>
          <li>Báo giá có hiệu lực 72 giờ kể từ khi được duyệt. Quá hạn mà chưa thanh toán, yêu cầu hết hiệu lực và bạn cần gửi yêu cầu mới.</li>
        </ul>
      </InfoSection>
      <InfoSection id="payment" title="2. Thanh toán">
        <ul>
          <li>Việc thiết kế chỉ bắt đầu sau khi bạn thanh toán đủ 100% báo giá.</li>
          <li>Khoản đã thanh toán cho thiết kế riêng, gồm cả phí chỉnh sửa thêm, không được hoàn lại.</li>
        </ul>
      </InfoSection>
      <InfoSection id="timeline" title="3. Thời hạn bản vẽ đầu tiên">
        <ul>
          <li>Bản xem trước đầu tiên dự kiến được gửi trong 3 ngày (72 giờ) kể từ khi yêu cầu được giao cho họa sĩ: 2 ngày để vẽ và 1 ngày để nhân viên kiểm tra.</li>
          <li>Nhân viên giao họa sĩ sau khi thanh toán được xác nhận. Thời gian chờ giao họa sĩ không tính vào 3 ngày trên.</li>
          <li>Lỗi do nhân viên phát hiện khi kiểm tra nội bộ được sửa miễn phí và không trừ lượt chỉnh sửa của bạn.</li>
          <li>Nếu phải đổi họa sĩ, thời hạn có thể được tính lại.</li>
        </ul>
      </InfoSection>
      <InfoSection id="late" title="4. Khi họa sĩ trễ hạn">
        <p>Nếu họa sĩ nộp bản vẽ trễ hạn, bạn được tặng thêm 1 lượt chỉnh sửa miễn phí cho yêu cầu đó. Nhân viên có thể giao yêu cầu cho họa sĩ khác để tiếp tục.</p>
      </InfoSection>
      <InfoSection id="revisions" title="5. Chỉnh sửa">
        <ul>
          <li>Số lượt miễn phí là số lượt của gói bạn chọn cộng với lượt từ gói hội viên (nếu có).</li>
          <li>Khi hết lượt miễn phí, mỗi lần chỉnh sửa thêm có phí bằng 10% giá ban đầu và cần thanh toán trong 24 giờ. Nếu bạn hủy hoặc quá hạn thanh toán, lần chỉnh sửa đó không được thực hiện và bạn quay lại bước xem bản vẽ.</li>
          <li>Nhân viên ghi lại nội dung cần sửa; việc chỉnh sửa chỉ bắt đầu sau khi bạn xác nhận nội dung này.</li>
          <li>Họa sĩ có 24 giờ để dự kiến thời gian sửa, tối đa 72 giờ. Nếu họa sĩ không phản hồi, hệ thống áp dụng mức 24 giờ.</li>
          <li>Hạn giao báo cho bạn gồm thời gian họa sĩ dự kiến cộng 24 giờ để kiểm tra.</li>
        </ul>
      </InfoSection>
      <InfoSection id="acceptance" title="6. Duyệt và hoàn tất">
        <ul>
          <li>Bạn có 7 ngày kể từ khi nhận bản xem trước để duyệt hoặc yêu cầu chỉnh sửa. Quá 7 ngày không phản hồi, hệ thống tự hoàn tất với bản xem trước mới nhất.</li>
          <li>Sau khi hoàn tất, tác phẩm nằm trong <Link href={ROUTES.profile.gallery}>Thư viện nhân vật</Link> của bạn, không thể yêu cầu sửa thêm và phòng trao đổi chỉ còn xem lại.</li>
          <li>Tác phẩm được làm riêng cho bạn và không được đăng bán trên cửa hàng.</li>
        </ul>
      </InfoSection>
      <InfoSection id="responsibilities" title="7. Trao đổi và trách nhiệm của bạn">
        <ul>
          <li>Mọi trao đổi diễn ra trong <Link href={ROUTES.messages}>Tin nhắn</Link> trên website và thông qua nhân viên. Phòng trao đổi mở sau khi thanh toán.</li>
          <li>Hãy mô tả rõ ý tưởng và chỉ gửi nội dung, hình ảnh bạn có quyền sử dụng. Xem thêm <Link href={ROUTES.terms}>Điều khoản dịch vụ</Link>.</li>
        </ul>
      </InfoSection>
    </InfoPage>
  );
}
