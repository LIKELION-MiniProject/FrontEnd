import styles from "./Header.module.css";

// 현재는 비어있는 공통 헤더 영역입니다.
// 프로젝트 전체에서 재사용할 수 있도록 구조만 잡아두었으며,
// 추후 페이지별 알림/검색 등의 콘텐츠가 이 안에 채워질 예정입니다.
function Header() {
    return <header className={styles.header}></header>;
}

export default Header;