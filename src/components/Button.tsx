import React from "react";
import styles from "./Button.module.css";
type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {variant?:"primary"|"outline"|"ghost"|"secondary"|"destructive";size?:"sm"|"md"|"lg"};
export function Button({children,variant="primary",size="md",className="",type="button",...props}:Props){
 return <button type={type} className={[styles.button,styles[variant],styles[size],className].filter(Boolean).join(" ")} {...props}>{children}</button>;
}