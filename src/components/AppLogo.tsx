/** Saveur wordmark for navigation and sign-in. */

import styles from "./styles/app-logo.module.css";

/** Use the larger wordmark on welcome screens. */
export function AppLogo({ className = "" }: { className?: string }) {
  return <span className={`${styles.wordmark} ${className}`}>Saveur</span>;
}
