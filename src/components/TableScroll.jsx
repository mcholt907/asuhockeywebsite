import React from "react";

// Lets a wide table scroll sideways inside its card, by touch or keyboard.
function TableScroll({ label, children }) {
  return (
    <div className="table-scroll" role="region" aria-label={label} tabIndex="0">
      {children}
    </div>
  );
}

export default TableScroll;
