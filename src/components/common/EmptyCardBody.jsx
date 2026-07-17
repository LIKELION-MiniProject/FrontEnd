import NullFillFileIcon from "../../assets/icons/NullFillFileIcon.png";
import "./EmptyCardBody.css";

/**
 * 카드 빈/오류 공용 본문 (회색 원 파일 아이콘 + 2줄 안내문)
 *  - lines: [첫째 줄, 둘째 줄]
 */
export default function EmptyCardBody({ lines }) {
  return (
    <div className="empty-card-body">
      <img src={NullFillFileIcon} alt="" className="empty-card-icon" />
      <p className="empty-card-text">
        {lines[0]}
        <br />
        {lines[1]}
      </p>
    </div>
  );
}
