import React, { useState } from "react";

// Shows the player's photo, or their position letter when there isn't one or
// it fails to load.
function PlayerPhoto({ src, name, placeholder }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="player-photo-frame">
      {src && !failed ? (
        <img
          src={src}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="player-photo-placeholder" aria-hidden="true">
          {placeholder}
        </span>
      )}
    </div>
  );
}

export default PlayerPhoto;
