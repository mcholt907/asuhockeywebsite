import React from "react";

// Switches between two to five closely related views. `options` is a list of
// [value, label] pairs; `label` names the group for assistive technology.
function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button
          key={text}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export default SegmentedControl;
