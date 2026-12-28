// Hand corrections for the schedule scraped from thesundevils.com.
//
// The schedule comes straight from ASU's website API, so a mistake in ASU's
// own listing shows up here too. Each entry below fixes one such mistake and
// names the source it was checked against. All times are Phoenix-local, like
// the scraped ones.
//
// - `corrections` change fields of a scraped game, matched by its date and
//   opponent. They are safe to leave in once ASU fixes its listing, because
//   they set the same value; remove them at the next cleanup.
// - `season` is the schedule year these apply to (config seasons.current);
//   in any other season the whole file is ignored.
// - `additions` add a game ASU doesn't list, only when the scraped schedule
//   has games with the same opponent and none on that date, so ASU adding it
//   later can't produce a duplicate.

module.exports = {
  season: 2026,
  corrections: [
    {
      // Miami lists 7:05 PM Eastern; ASU's listing has 6:00 PM Phoenix.
      // Source: collegehockeyinc.com ASU 2026-27 schedule, Miami's ticket listing.
      date: "2027-01-22",
      opponent: "Miami",
      set: { time: "5:05 PM" },
    },
    {
      // Miami lists 6:05 PM Eastern; ASU's listing has 5:00 PM Phoenix.
      date: "2027-01-23",
      opponent: "Miami",
      set: { time: "4:05 PM" },
    },
    {
      // St. Thomas plays at Lee & Penny Anderson Arena in St. Paul; ASU's
      // listing gives the city as "St. Thomas, Minn.".
      date: "2027-02-19",
      opponent: "St. Thomas",
      set: { location: "Lee & Penny Anderson Arena, St. Paul, Minn." },
    },
    {
      date: "2027-02-20",
      opponent: "St. Thomas",
      set: { location: "Lee & Penny Anderson Arena, St. Paul, Minn." },
    },
  ],
  additions: [
    {
      // The NCHC First Round is best of three (March 5-7); ASU's listing
      // shows only games one and two.
      date: "2027-03-07",
      time: "TBA",
      opponent: "NCHC First Round",
      location: "TBD",
      status: "TBD",
      notes: "If necessary",
      tv: "",
      radio: "",
      links: [],
    },
  ],
};
