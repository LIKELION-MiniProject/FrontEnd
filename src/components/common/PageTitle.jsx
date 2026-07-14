import styles from "./PageTitle.module.css";

function PageTitle({ title, description }) {
  return (
    <div className={styles.container}>
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}

export default PageTitle;