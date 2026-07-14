import { NavLink } from "react-router-dom";
import { NAVIGATION_MENU } from "../../constants/navigation";

import styles from "./Sidebar.module.css";

import Symbol from "../../assets/logo/symbol.png";
import Logo from "../../assets/logo/logo.svg";

import HomeIcon from "../../assets/icons/HomeIcon.png";
import GradeIcon from "../../assets/icons/GradeIcon.png";
import AiAnalysisIcon from "../../assets/icons/AiAnalysisIcon.png";
import MyIcon from "../../assets/icons/MyIcon.png";

const ICONS = {
  home: HomeIcon,
  grade: GradeIcon,
  analysis: AiAnalysisIcon,
  mypage: MyIcon,
};

function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <img src={Symbol} alt="PassPort Symbol" className={styles.symbol} />
        <img src={Logo} alt="PassPort Logo" className={styles.logoImage} />
      </div>

      <nav className={styles.nav}>
        {NAVIGATION_MENU.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              isActive
                ? `${styles.navItem} ${styles.active}`
                : styles.navItem
            }
          >
            <span className={styles.icon}>
              <img src={ICONS[item.icon]} alt={item.label} />
            </span>

            <span className={styles.label}>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;