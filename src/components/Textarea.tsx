import React from "react";
import inputStyles from "./Input.module.css";
import styles from "./Textarea.module.css";
type Props=React.TextareaHTMLAttributes<HTMLTextAreaElement>&{disableResize?:boolean};
export function Textarea({disableResize=false,className="",...props}:Props){return <textarea {...props} className={[inputStyles.input,styles.textarea,disableResize?styles.noResize:"",className].join(" ")}/>}