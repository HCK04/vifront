import * as React from "react";

export const Badge = ({ className = "", variant = "default", ...props }) => {
  const base = "inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold";
  const variants = {
    default: "bg-blue-600 text-white",
    secondary: "bg-gray-300 text-gray-700",
  };
  return (
    <span className={`${base} ${variants[variant] || ""} ${className}`} {...props} />
  );
};