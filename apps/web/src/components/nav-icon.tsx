const NAV_ICON_PATHS = {
  directory: "M3 17V6l6-3v14M9 8l8 2v7M2 17h16M6 7v.01M6 10v.01M6 13v.01M13 12.5v.01",
  steps: "M8 5h9M8 10h9M8 15h9M3 5l1 1 2-2M3 10l1 1 2-2M3 15l1 1 2-2",
  info: "M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M10 9.5V14M10 6.5v.01",
  tasks: "M7 4H4v13h12V4h-3M7 2.5h6v3H7zM7 11l2 2 4-4",
  ruler: "M2 7h16v6H2zM5 7v3M8 7v2M11 7v3M14 7v2",
  activity: "M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M10 6v4l3 2",
  area: "M3 3h5v6H3zM12 3h5v3h-5zM12 10h5v7h-5zM3 13h5v4H3z",
};

export type NavIconName = keyof typeof NAV_ICON_PATHS;

export function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      className="site-nav-icon"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={NAV_ICON_PATHS[name]} />
    </svg>
  );
}
