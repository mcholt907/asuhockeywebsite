import React from "react";

function ExternalLink({ children, ...props }) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...props}>
      {children} <span aria-hidden="true">↗</span>
    </a>
  );
}

export default ExternalLink;
