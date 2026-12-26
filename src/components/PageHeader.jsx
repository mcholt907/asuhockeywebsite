import React from "react";

// One title pattern for every page. Children are the page's single trailing
// control, such as a segmented control or a menu.
function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="page-header-subtitle">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export default PageHeader;
