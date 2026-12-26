import React from "react";
import TableScroll from "../TableScroll";
import {
  getPlayerName,
  getPlayerNumber,
  getNationality,
  getShoots,
} from "../../utils/playerHelpers";

function PlayerRow({ player, keyPrefix, index }) {
  const number = getPlayerNumber(player);
  const nationality = getNationality(player);
  const link = player["Player Link"] || player.player_link;

  return (
    <tr key={`${keyPrefix}-${number}-${index}`}>
      <td className="numeric">{number}</td>
      <th scope="row" className="row-header">
        {link ? (
          <a href={link} target="_blank" rel="noopener noreferrer">
            {getPlayerName(player)}
          </a>
        ) : (
          getPlayerName(player)
        )}
      </th>
      <td>
        <img
          src={`/assets/flags/${nationality.toLowerCase()}.svg`}
          alt={nationality}
          className="flag-icon"
          loading="lazy"
          width="24"
          height="16"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      </td>
      <td>{getShoots(player)}</td>
      <td className="numeric">{player.Ht || player.height || "-"}</td>
      <td className="numeric">{player.Wt || player.weight || "-"}</td>
      <td className="numeric">
        {player.Born || player.born || player.birth_year || "-"}
      </td>
      <td>{player.Birthplace || player.birthplace || "-"}</td>
    </tr>
  );
}

function RosterPositionGroup({ title, players, keyPrefix }) {
  if (!players || players.length === 0) return null;

  return (
    <section className="position-group">
      <div className="section-header">
        <h2>{title}</h2>
      </div>
      <TableScroll label={title}>
        <table className="data-table roster-table" aria-label={title}>
          <thead>
            <tr>
              <th scope="col" className="numeric">
                <abbr title="Jersey number">#</abbr>
              </th>
              <th scope="col" className="row-header">
                Player
              </th>
              <th scope="col">Country</th>
              <th scope="col">Shoots</th>
              <th scope="col" className="numeric">
                Height
              </th>
              <th scope="col" className="numeric">
                Weight
              </th>
              <th scope="col" className="numeric">
                Born
              </th>
              <th scope="col">Birthplace</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player, index) => (
              <PlayerRow
                key={`${keyPrefix}-${getPlayerNumber(player)}-${index}`}
                player={player}
                keyPrefix={keyPrefix}
                index={index}
              />
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}

export default RosterPositionGroup;
