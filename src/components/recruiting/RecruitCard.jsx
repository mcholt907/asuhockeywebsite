import React from "react";
import ExternalLink from "../ExternalLink";
import PlayerPhoto from "./PlayerPhoto";

const positionLetter = (position) => {
  const p = (position || "").toUpperCase();
  if (p === "G" || p.includes("GOAL")) return "G";
  if (p === "D" || p.includes("DEF") || p.includes("BACK")) return "D";
  return "F";
};

function RecruitCard({ recruit }) {
  const details = [
    ["Birth year", recruit.birth_year],
    ["Ht / Wt", [recruit.height, recruit.weight].filter(Boolean).join(" / ")],
    ["Hometown", recruit.birthplace],
    ["Current team", recruit.current_team || recruit.last_team],
  ];

  return (
    <article className="card recruit-card span-m-12 span-8 span-l-6">
      <div className="player-identity">
        <PlayerPhoto
          key={recruit.player_photo}
          src={recruit.player_photo}
          name={recruit.name}
          placeholder={positionLetter(recruit.position)}
        />
        <div>
          <h4>{recruit.name}</h4>
          {recruit.position && <span className="tag">{recruit.position}</span>}
        </div>
      </div>

      <dl>
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "N/A"}</dd>
          </div>
        ))}
      </dl>

      {recruit.player_link && (
        <ExternalLink
          href={recruit.player_link}
          className="button"
          aria-label={`Elite Prospects profile, ${recruit.name}`}
        >
          Elite Prospects profile
        </ExternalLink>
      )}
    </article>
  );
}

export default RecruitCard;
