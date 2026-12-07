'use client'

import styles from './ShinyButton.module.css'

/**
 * ShinyButton — ported from the 21st.dev / shadcn example to this project's
 * JavaScript + CSS module setup, with the highlight tuned to the TrustDrop
 * palette (dark purple body, light-blue shine).
 */
export function ShinyButton({
  children,
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  style,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={[styles.shine, className].filter(Boolean).join(' ')}
      style={style}
    >
      <span>{children}</span>
    </button>
  )
}

export default ShinyButton
